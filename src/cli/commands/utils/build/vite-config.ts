import fs from 'node:fs';
import { isBuiltin as isNodeBuiltin } from 'node:module';
import path from 'node:path';
import semver from 'semver';

import { resolveDefaultExport } from '../esm-interop';

import { loadReactPlugins } from './react-plugin-loader';

import type { Logger } from '../logger';
import type { BundleConfig } from './index';
import type { InlineConfig, Plugin } from 'vite';
import type dtsPlugin from 'vite-plugin-dts';

export interface ViteConfigOptions {
  cwd: string;
  bundle: BundleConfig;
  minify?: boolean;
  sourcemap?: boolean;
  silent?: boolean;
  /** Build target. Defaults to 'es2020' for admin, 'node20' for server */
  target?: string;
  logger?: Logger;
}

interface PluginPackageJson {
  type?: string;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

function readPackageJson(cwd: string): PluginPackageJson {
  return JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf-8'));
}

/**
 * Get externalized dependencies from package.json.
 * Only dependencies and peerDependencies should be external.
 * devDependencies are BUNDLED (matches pack-up behavior).
 */
function getExternals(pkg: PluginPackageJson): string[] {
  const externals = new Set<string>();

  // Only externalize dependencies and peerDependencies
  // devDependencies are intentionally NOT included - they get bundled
  // This matches pack-up's default behavior
  if (pkg.dependencies) {
    Object.keys(pkg.dependencies).forEach((dep) => externals.add(dep));
  }
  if (pkg.peerDependencies) {
    Object.keys(pkg.peerDependencies).forEach((dep) => externals.add(dep));
  }

  return Array.from(externals);
}

/**
 * Plugin to externalize dependencies.
 * This ensures we don't bundle node_modules into the output.
 */
function externalizeDepsPlugin(externals: string[]): Plugin {
  return {
    name: 'externalize-deps',
    resolveId(source) {
      // Check if it's an external dependency (starts with a package name)
      if (externals.some((ext) => source === ext || source.startsWith(`${ext}/`))) {
        return { id: source, external: true };
      }
      // Also externalize node built-ins
      if (isNodeBuiltin(source)) {
        return { id: source, external: true };
      }
      return null;
    },
  };
}

const isStrapiPackage = (id: string) => id.startsWith('@strapi/');

const isDependency = (externals: string[], id: string) =>
  externals.some((ext) => id === ext || id.startsWith(`${ext}/`));

/** Extension of the subpath after `@scope/name`, e.g. `.json` for `@strapi/strapi/package.json`. */
const subpathExtension = (id: string) => path.posix.extname(id.split('/').slice(2).join('/'));

/** Subpaths `require()` loads as CommonJS or JSON. Others (e.g. `.mjs`, `.css`) stay external. */
const REQUIRABLE_EXTENSIONS = new Set(['', '.js', '.cjs', '.json']);

/**
 * `@strapi/*` imports to load with `require()`: packages the plugin installs next to the app
 * (dependencies and peerDependencies), at a subpath `require()` can load. A `@strapi/*` package
 * listed only in devDependencies is bundled, like any other devDependency, because it is not
 * installed with the published plugin.
 */
const isRequiredStrapiImport = (externals: string[], id: string) =>
  isStrapiPackage(id) &&
  isDependency(externals, id) &&
  REQUIRABLE_EXTENSIONS.has(subpathExtension(id));

const STRAPI_MODULE_PREFIX = '\0strapi-require:';
// Keeps extension-based plugins, such as vite:json for `package.json`, off the generated module
const STRAPI_MODULE_SUFFIX = '.strapi-require';
const STRAPI_REQUIRE_ID = '\0strapi-require';

/** The namespace `import()` gives, from a `require()` result; Rollup's `interop: 'auto'` shape. */
const NAMESPACE_INTEROP =
  '(m) => m && m.__esModule ? m : Object.freeze(Object.assign(Object.create(null), m, { default: m }))';

/**
 * Load `@strapi/*` with `require()` in every `./strapi-server` output, ESM included.
 *
 * `@strapi/*` packages map `import` to an ESM build and `require` to a CommonJS build. The ESM
 * build crashes at boot (a named import from CommonJS lodash) and would be a second Strapi
 * instance next to the CommonJS one running the app. Rollup keeps imports of external packages
 * as written, so an ESM output, or a dynamic `import()` in the CommonJS output, would load it.
 *
 * - Static imports resolve to a small bundled module that loads the package with one shared
 *   `createRequire` require function. Its `syntheticNamedExports` turn any named import into a
 *   property of the `require()` result, and its default export follows Rollup's `interop: 'auto'`,
 *   so imports keep the shapes they had.
 * - Dynamic imports stay external and are rendered in place as `require()` (CommonJS) or
 *   `createRequire(import.meta.url)()` (ESM), with the same namespace shape, so they add no chunks.
 * - `export * from '@strapi/...'` fails the build: synthetic named exports can't be re-exported
 *   with `export *`, so those names would silently go missing.
 *
 * This is what an ESM plugin otherwise does by hand with `createRequire(import.meta.url)`.
 */
function strapiRequirePlugin(externals: string[]): Plugin {
  return {
    name: 'strapi-require',
    enforce: 'pre',
    resolveId(source) {
      if (source === STRAPI_REQUIRE_ID) {
        return source;
      }

      if (isRequiredStrapiImport(externals, source)) {
        return {
          id: `${STRAPI_MODULE_PREFIX}${source}${STRAPI_MODULE_SUFFIX}`,
          syntheticNamedExports: '__module',
        };
      }

      return null;
    },
    resolveDynamicImport(specifier) {
      if (typeof specifier === 'string' && isRequiredStrapiImport(externals, specifier)) {
        return { id: specifier, external: true };
      }

      return null;
    },
    load(id) {
      // One require function for the whole bundle
      if (id === STRAPI_REQUIRE_ID) {
        return [
          "import { createRequire } from 'node:module';",
          'export default createRequire(import.meta.url);',
        ].join('\n');
      }

      if (id.startsWith(STRAPI_MODULE_PREFIX)) {
        const source = id.slice(STRAPI_MODULE_PREFIX.length, -STRAPI_MODULE_SUFFIX.length);

        return [
          `import strapiRequire from ${JSON.stringify(STRAPI_REQUIRE_ID)};`,
          `export const __module = strapiRequire(${JSON.stringify(source)});`,
          'export default __module && __module.__esModule ? __module.default : __module;',
        ].join('\n');
      }

      return null;
    },
    moduleParsed(info) {
      for (const [source, names] of Object.entries(info.exportedBindings ?? {})) {
        if (names.includes('*') && isRequiredStrapiImport(externals, source)) {
          this.error(
            `${info.id} re-exports everything from "${source}" with "export *". The server bundle ` +
              `loads ${source} with require(), so the build can't tell which names it has. ` +
              `Re-export the names you need instead: export { name } from '${source}';`
          );
        }
      }
    },
    renderDynamicImport({ format, targetModuleId }) {
      if (!targetModuleId || !isRequiredStrapiImport(externals, targetModuleId)) {
        return null;
      }

      if (format === 'cjs') {
        return {
          left: `Promise.resolve().then(() => (${NAMESPACE_INTEROP})(require(`,
          right: ')))',
        };
      }

      if (format === 'es') {
        return {
          left: `import('node:module').then(({ createRequire }) => (${NAMESPACE_INTEROP})(createRequire(import.meta.url)(`,
          right: ')))',
        };
      }

      return null;
    },
    // CommonJS output has no import.meta: give createRequire the file name instead
    resolveImportMeta(property, { format, moduleId }) {
      if (format === 'cjs' && property === 'url' && moduleId === STRAPI_REQUIRE_ID) {
        return '__filename';
      }

      return null;
    },
  };
}

/**
 * When `import` and `require` point to the same file, build that one file in one format
 * instead of two copies. A single file under both conditions avoids the dual package hazard:
 * a process that loads the plugin through both `import` and `require` still gets one module
 * instance. The format follows the extension, and `package.json#type` for `.js`, the same way
 * Node decides how to load the file. The admin bundle is always ESM, because Strapi's admin build
 * reads its `import` condition.
 */
function resolveBundleOutputs(
  bundle: BundleConfig,
  pkg: PluginPackageJson
): { bundle: BundleConfig; shared: boolean } {
  const { esm, cjs } = bundle.output;

  // Exact match only: paths that differ only by case fail in resolveOutputFiles
  if (!esm || !cjs || path.normalize(esm) !== path.normalize(cjs)) {
    return { bundle, shared: false };
  }

  const extension = path.extname(esm).toLowerCase();

  // Node never loads the admin bundle: Strapi's admin build reads `import` and bundles it as ESM,
  // whatever package.json#type says. A `.cjs` file is CommonJS to bundlers too, so it can't be shared.
  if (bundle.type === 'admin' && extension === '.cjs') {
    throw new Error(
      `Bundle ${bundle.type}: "import" and "require" both point to "${esm}". Strapi's admin build ` +
        'reads "import" as an ES module, and a ".cjs" file is CommonJS. Use a ".js" or ".mjs" file.'
    );
  }

  const isEsm =
    bundle.type === 'admin' ||
    extension === '.mjs' ||
    (extension !== '.cjs' && pkg.type === 'module');

  return {
    bundle: {
      ...bundle,
      output: { ...bundle.output, esm: isEsm ? esm : undefined, cjs: isEsm ? undefined : cjs },
    },
    shared: true,
  };
}

/**
 * Resolve where Rollup writes each format. The file names come from the package.json
 * exports map, so the built files are exactly the ones `import` / `require` point at.
 *
 * Both outputs must share one directory: it is Vite's `outDir`, which `emptyOutDir` clears,
 * so a nested or sibling directory would need a separate build per format.
 */
function resolveOutputFiles(bundle: BundleConfig): {
  outDir: string;
  esmFileName?: string;
  cjsFileName?: string;
} {
  const { esm, cjs } = bundle.output;
  const outputPath = cjs ?? esm;

  if (!outputPath) {
    throw new Error(`Bundle ${bundle.type} has no output paths specified`);
  }

  const outDir = path.dirname(outputPath);

  if (esm && cjs) {
    // Paths that differ only by case are two files on Linux, where a published package is usually
    // installed, but one file on macOS and Windows, where Rollup would write one over the other
    if (
      path.normalize(esm) !== path.normalize(cjs) &&
      path.normalize(esm).toLowerCase() === path.normalize(cjs).toLowerCase()
    ) {
      throw new Error(
        `Bundle ${bundle.type}: "import" ("${esm}") and "require" ("${cjs}") differ only by case. ` +
          'Case-sensitive file systems treat them as two files and others as one, so use distinct names.'
      );
    }

    if (path.normalize(path.dirname(esm)) !== path.normalize(outDir)) {
      throw new Error(
        `Bundle ${bundle.type}: the "import" and "require" outputs must be in the same directory ` +
          `(got "${esm}" and "${cjs}")`
      );
    }
  }

  return {
    outDir,
    esmFileName: esm && path.basename(esm),
    cjsFileName: cjs && path.basename(cjs),
  };
}

/** Lowercased extension, so `index.MJS` is checked like `index.mjs`. */
const extensionOf = (file: string) => path.extname(file).toLowerCase();

/**
 * Fail when an output extension pins the wrong module format whatever package.json#type says:
 * Node always loads `.mjs` as ESM and `.cjs` as CommonJS.
 */
function assertExtensionMatchesFormat(bundle: BundleConfig): void {
  const { cjs, esm } = bundle.output;

  if (cjs && extensionOf(cjs) === '.mjs') {
    throw new Error(
      `Bundle ${bundle.type}: "require" points to "${cjs}", but Node always loads ".mjs" as ESM ` +
        'and this output is CommonJS. Use a ".cjs" or ".js" extension.'
    );
  }

  if (esm && extensionOf(esm) === '.cjs') {
    throw new Error(
      `Bundle ${bundle.type}: "import" points to "${esm}", but Node always loads ".cjs" as CommonJS ` +
        'and this output is ESM. Use a ".mjs" or ".js" extension.'
    );
  }
}

/**
 * First Strapi release whose plugin loader evaluates a `.cjs` or `.mjs` `strapi-server` entry
 * (strapi/strapi#28280). Older releases only load `.js` and `.json`, and register any other
 * entry as an empty plugin, without an error.
 */
const MIN_STRAPI_VERSION_FOR_CJS_SERVER_ENTRY = '5.67.0';

/**
 * Warn when an output extension makes Node load the file in the wrong module format,
 * e.g. CommonJS written to a `.js` file in a `"type": "module"` package.
 * The admin bundle is skipped: Strapi's admin build bundles it, Node never loads it.
 */
function warnOnModuleTypeMismatch(
  bundle: BundleConfig,
  pkg: PluginPackageJson,
  logger: Logger
): void {
  if (bundle.type === 'admin') {
    return;
  }

  const isModulePackage = pkg.type === 'module';
  const { cjs, esm } = bundle.output;

  if (isModulePackage && cjs && extensionOf(cjs) === '.js') {
    const strapiNote = bundle.isStrapiServer
      ? ` Strapi loads a ".cjs" server entry from v${MIN_STRAPI_VERSION_FOR_CJS_SERVER_ENTRY}; older versions register the plugin as empty.`
      : '';

    logger.warn(
      `Bundle ${bundle.type}: "require" points to "${cjs}" but package.json has "type": "module", ` +
        `so Node will load this CommonJS output as ESM. Use a ".cjs" extension instead.${strapiNote}`
    );
  }

  if (!isModulePackage && esm && extensionOf(esm) === '.js') {
    logger.warn(
      `Bundle ${bundle.type}: "import" points to "${esm}" but package.json is not "type": "module", ` +
        'so Node will load this ESM output as CommonJS. Use a ".mjs" extension instead.'
    );
  }
}

/**
 * Warn when the `strapi-server` entry Strapi loads is a `.cjs` or `.mjs` file, and the plugin's
 * `@strapi/strapi` peer range allows a Strapi release older than 5.67.0, which would register the
 * plugin as empty. A plugin is published once and installed on many Strapi versions, so its author
 * can't see this in their own app.
 */
function warnOnStrapiVersionForServerEntry(
  bundle: BundleConfig,
  pkg: PluginPackageJson,
  logger: Logger
): void {
  // Strapi resolves the server entry with the `require` condition. Read it from the requested
  // outputs: a shared `.mjs` file is built as ESM only, but Strapi still loads it.
  const entry = bundle.output.cjs;

  if (!bundle.isStrapiServer || !entry || !['.cjs', '.mjs'].includes(extensionOf(entry))) {
    return;
  }

  const range = pkg.peerDependencies?.['@strapi/strapi'];
  const minRange = `>=${MIN_STRAPI_VERSION_FOR_CJS_SERVER_ENTRY}`;

  // An unparseable range can't be checked, so warn rather than stay silent
  const allowsOlderStrapi = !range || !semver.validRange(range) || !semver.subset(range, minRange);

  if (allowsOlderStrapi) {
    const declared = range
      ? `peerDependencies["@strapi/strapi"] is "${range}"`
      : 'peerDependencies has no "@strapi/strapi"';

    logger.warn(
      `Bundle ${bundle.type}: Strapi loads "${entry}" only from v${MIN_STRAPI_VERSION_FOR_CJS_SERVER_ENTRY}; ` +
        `older versions register the plugin as empty. ${declared}, which allows older versions. ` +
        `Set it to "^${MIN_STRAPI_VERSION_FOR_CJS_SERVER_ENTRY}".`
    );
  }
}

/**
 * Warn when `import` and `require` of `./strapi-server` share one ES module file. Strapi loads it
 * with `require()`, which needs Node's `require(esm)`: Node before 22.12 (or 20.19 on Node 20)
 * can't load it, and top-level `await` fails on every Node version.
 */
function warnOnSharedEsmServerEntry(bundle: BundleConfig, shared: boolean, logger: Logger): void {
  if (!bundle.isStrapiServer || !shared || !bundle.output.esm) {
    return;
  }

  logger.warn(
    `Bundle ${bundle.type}: "import" and "require" both point to the ES module "${bundle.output.esm}". ` +
      "Strapi loads the server entry with require(), which needs Node's require(esm): Node before 22.12 " +
      "can't load it, and top-level await fails on every Node version. " +
      'Point both to a ".cjs" file to load on every Node version.'
  );
}

/**
 * Create Vite configuration for building a plugin bundle.
 */
export async function createViteConfig(options: ViteConfigOptions): Promise<InlineConfig> {
  const {
    cwd,
    bundle: requestedBundle,
    minify = false,
    sourcemap = false,
    silent = false,
    target,
    logger,
  } = options;

  const pkg = readPackageJson(cwd);
  const { bundle, shared } = resolveBundleOutputs(requestedBundle, pkg);
  const externals = getExternals(pkg);
  const isAdmin = bundle.type === 'admin';

  assertExtensionMatchesFormat(bundle);
  const { outDir, esmFileName, cjsFileName } = resolveOutputFiles(bundle);

  if (!silent && logger) {
    warnOnModuleTypeMismatch(bundle, pkg, logger);
    warnOnStrapiVersionForServerEntry(requestedBundle, pkg, logger);
    warnOnSharedEsmServerEntry(bundle, shared, logger);
  }

  // Entry file absolute path
  const entry = path.resolve(cwd, bundle.source);

  const isStrapiServer = Boolean(bundle.isStrapiServer);
  // strapiRequirePlugin handles @strapi/* before externalize-deps sees them
  const plugins: Plugin[] = [
    ...(isStrapiServer ? [strapiRequirePlugin(externals)] : []),
    externalizeDepsPlugin(externals),
  ];

  // Add React plugin for admin builds
  if (isAdmin) {
    const reactPlugins = await loadReactPlugins();

    for (const plugin of reactPlugins) {
      plugins.unshift(plugin);
    }
  }

  // Add TypeScript declarations plugin if types are expected
  if (bundle.output.types) {
    // Find an appropriate tsconfig: try per-bundle first, then fall back to root-level configs
    let tsconfigPath: string | undefined;

    if (bundle.tsconfig) {
      const candidate = path.resolve(cwd, bundle.tsconfig);
      if (fs.existsSync(candidate)) {
        tsconfigPath = candidate;
      }
    }

    if (!tsconfigPath) {
      const sourceDir = path.resolve(cwd, path.dirname(bundle.source));
      let searchDir = sourceDir;

      while (searchDir.startsWith(cwd)) {
        for (const name of ['tsconfig.build.json', 'tsconfig.json']) {
          const candidate = path.join(searchDir, name);
          if (fs.existsSync(candidate)) {
            tsconfigPath = candidate;
            break;
          }
        }
        if (tsconfigPath) {
          break;
        }

        const parent = path.dirname(searchDir);

        if (parent === searchDir) {
          break;
        }

        searchDir = parent;
      }
    }

    if (tsconfigPath) {
      const dtsMod = await import('vite-plugin-dts');
      const dts = resolveDefaultExport<typeof dtsPlugin>(dtsMod);

      // Output types to the correct location
      // Expected: dist/admin/src/index.d.ts or dist/server/src/index.d.ts
      const typesDir = path.dirname(bundle.output.types); // e.g., ./dist/admin/src

      plugins.push(
        dts({
          tsconfigPath,
          outDir: typesDir,
          // Only emit declarations for the entry file
          include: [path.join(path.dirname(bundle.source), '**/*')],
          // Don't bundle types into a single file
          rollupTypes: false,
          // Clean output to ensure consistent structure
          copyDtsFiles: false,
          // Set entryRoot to match source directory structure
          entryRoot: path.dirname(bundle.source),
        })
      );
    }
  }

  return {
    root: cwd,
    configFile: false,
    logLevel: silent ? 'silent' : 'info',
    plugins,
    build: {
      outDir,
      emptyOutDir: true,
      sourcemap,
      minify: minify ? 'esbuild' : false,
      lib: {
        entry,
        formats: [
          ...(bundle.output.esm ? (['es'] as const) : []),
          ...(bundle.output.cjs ? (['cjs'] as const) : []),
        ],
        // File names come from the exports map so they match package.json#type
        fileName: (format) => (format === 'es' ? esmFileName : cjsFileName) as string,
      },
      rollupOptions: {
        external(id) {
          // ./strapi-server: strapiRequirePlugin loads these @strapi/* imports with require()
          if (isStrapiServer && isRequiredStrapiImport(externals, id)) {
            return false;
          }
          // Externalize dependencies
          if (externals.some((ext) => id === ext || id.startsWith(`${ext}/`))) {
            return true;
          }
          // Externalize node built-ins
          if (isNodeBuiltin(id)) {
            return true;
          }
          return false;
        },
        output: {
          // Ensure proper interop with CommonJS
          interop: 'auto',
          // Preserve export names
          exports: 'named',
        },
      },
      // Target appropriate platform
      target: target ?? (isAdmin ? 'es2020' : 'node20'),
      // CommonJS options for proper interop
      commonjsOptions: {
        include: [/node_modules/],
        extensions: ['.js', '.jsx', '.cjs'],
      },
    },
  };
}

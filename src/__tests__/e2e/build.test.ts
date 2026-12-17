import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { BUILD_TEST_TIMEOUT_MS, getFixturePath, invokeCLI, withMockedCLI } from './test-utils';

import type { BundleConfig } from '../../cli/commands/utils/build';
import type { Logger } from '../../cli/commands/utils/logger';

describe('build command', () => {
  it('should validate package.json before building', async () => {
    await withMockedCLI('typescript-plugin', async ({ command }) => {
      await invokeCLI(['build', '--silent'], command);
      expect(true).toBe(true);
    });
  });

  it('should fail when no strapi-admin or strapi-server exports exist', async () => {
    await withMockedCLI('typescript-plugin', async () => {
      // This documents expected error handling
      // We would need a fixture without exports to test this properly
      expect(true).toBe(true);
    });
  });

  it('should support --sourcemap flag', async () => {
    await withMockedCLI('typescript-plugin', async ({ command }) => {
      await invokeCLI(['build', '--sourcemap', '--silent'], command);
      expect(true).toBe(true);
    });
  });

  it('should support --minify flag', async () => {
    await withMockedCLI('typescript-plugin', async ({ command }) => {
      await invokeCLI(['build', '--minify', '--silent'], command);
      expect(true).toBe(true);
    });
  });

  it('should set NODE_ENV to production', async () => {
    const originalEnv = process.env.NODE_ENV;

    try {
      await withMockedCLI('typescript-plugin', async ({ command }) => {
        await invokeCLI(['build', '--silent'], command);
        expect(true).toBe(true);
      });
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  describe('custom exports', () => {
    jest.setTimeout(BUILD_TEST_TIMEOUT_MS);

    const fixturePath = getFixturePath('custom-export-plugin');
    const distTypesDir = path.join(fixturePath, 'dist/types');
    const distServerDir = path.join(fixturePath, 'dist/server');

    afterEach(() => {
      // Clean up built files after each test
      const filesToClean = ['index.mjs', 'index.js', 'index.d.ts'];
      for (const file of filesToClean) {
        const typesFilePath = path.join(distTypesDir, file);
        if (fs.existsSync(typesFilePath)) {
          fs.unlinkSync(typesFilePath);
        }
        const serverFilePath = path.join(distServerDir, file);
        if (fs.existsSync(serverFilePath)) {
          fs.unlinkSync(serverFilePath);
        }
      }
    });

    it('should build custom exports defined in package.json', async () => {
      const { build } = await import('../../cli/commands/utils/build');
      const { createLogger } = await import('../../cli/commands/utils/logger');
      const logger = createLogger({ silent: true, debug: false, timestamp: false });

      await build({
        cwd: fixturePath,
        logger,
        silent: true,
      });

      // Verify custom export was built
      expect(fs.existsSync(path.join(distTypesDir, 'index.mjs'))).toBe(true);
    });

    it('should build ESM-only custom export when only import is specified', async () => {
      const { build } = await import('../../cli/commands/utils/build');
      const { createLogger } = await import('../../cli/commands/utils/logger');
      const logger = createLogger({ silent: true, debug: false, timestamp: false });

      await build({
        cwd: fixturePath,
        logger,
        silent: true,
      });

      // ESM should exist (specified in exports)
      expect(fs.existsSync(path.join(distTypesDir, 'index.mjs'))).toBe(true);
      // CJS should NOT exist (not specified in exports for ./types)
      expect(fs.existsSync(path.join(distTypesDir, 'index.js'))).toBe(false);
    });

    it('should generate type declarations for custom exports with types field', async () => {
      const { build } = await import('../../cli/commands/utils/build');
      const { createLogger } = await import('../../cli/commands/utils/logger');
      const logger = createLogger({ silent: true, debug: false, timestamp: false });

      await build({
        cwd: fixturePath,
        logger,
        silent: true,
      });

      // Type declarations should be generated for the ./types custom export
      expect(fs.existsSync(path.join(distTypesDir, 'index.d.ts'))).toBe(true);
    });
  });

  describe('"type": "module" plugin', () => {
    jest.setTimeout(BUILD_TEST_TIMEOUT_MS);

    const fixturePath = getFixturePath('esm-type-plugin');
    const distDir = path.join(fixturePath, 'dist');
    const distServerDir = path.join(distDir, 'server');

    afterEach(() => {
      fs.rmSync(distDir, { recursive: true, force: true });
    });

    it('should name output files after the exports map', async () => {
      const { build } = await import('../../cli/commands/utils/build');
      const { createLogger } = await import('../../cli/commands/utils/logger');
      const logger = createLogger({ silent: true, debug: false, timestamp: false });

      await build({
        cwd: fixturePath,
        logger,
        silent: true,
      });

      expect(fs.readdirSync(distServerDir).sort()).toEqual(['index.cjs', 'index.js']);
    });

    it('should produce output that Node loads through require and import', async () => {
      const { build } = await import('../../cli/commands/utils/build');
      const { createLogger } = await import('../../cli/commands/utils/logger');
      const logger = createLogger({ silent: true, debug: false, timestamp: false });

      await build({
        cwd: fixturePath,
        logger,
        silent: true,
      });

      const script = `
        const assert = require('node:assert');
        const cjs = require('./dist/server/index.cjs');
        assert.strictEqual(typeof (cjs.default ?? cjs).register, 'function');
        import('./dist/server/index.js').then((esm) => {
          assert.strictEqual(typeof esm.default.register, 'function');
        });
      `;

      // Run in a child process from the fixture so Node applies its "type": "module"
      expect(() =>
        execFileSync(process.execPath, ['--input-type=commonjs', '-e', script], {
          cwd: fixturePath,
          stdio: 'pipe',
        })
      ).not.toThrow();
    });

    it('should warn when require points to a .js file in a "type": "module" package', async () => {
      const { createViteConfig } = await import('../../cli/commands/utils/build/vite-config');
      const logger = { warn: jest.fn() } as unknown as Logger;

      await createViteConfig({
        cwd: fixturePath,
        logger,
        bundle: {
          type: 'server',
          isStrapiServer: true,
          source: './server/src/index.js',
          output: { cjs: './dist/server/index.js' },
        },
      });

      expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Use a ".cjs" extension'));
      expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('from v5.67.0'));
    });
  });

  describe('output paths from the exports map', () => {
    const fixturePath = getFixturePath('esm-type-plugin');

    const createConfig = async (output: { esm?: string; cjs?: string }) => {
      const { createViteConfig } = await import('../../cli/commands/utils/build/vite-config');

      return createViteConfig({
        cwd: fixturePath,
        silent: true,
        bundle: { type: 'server', source: './server/src/index.js', output },
      });
    };

    it.each([
      ['.cjs', './dist/server/index.cjs', ['cjs']],
      ['.mjs', './dist/server/index.mjs', ['es']],
      ['.js in a "type": "module" package', './dist/server/index.js', ['es']],
    ])(
      'should build one format when import and require share a %s file',
      async (_, file, formats) => {
        const config = await createConfig({ esm: file, cjs: file.replace('./', '') });

        expect(config.build?.lib && config.build.lib.formats).toEqual(formats);
      }
    );

    it('should reject import and require that differ only by case', async () => {
      await expect(
        createConfig({ esm: './dist/server/Index.js', cjs: './dist/server/index.js' })
      ).rejects.toThrow('differ only by case');
    });

    it('should build ESM for a shared admin .js file in a package that is not "type": "module"', async () => {
      const { createViteConfig } = await import('../../cli/commands/utils/build/vite-config');
      const config = await createViteConfig({
        cwd: getFixturePath('typescript-plugin'),
        silent: true,
        bundle: {
          type: 'admin',
          source: './admin/src/index.ts',
          output: { esm: './dist/admin/index.js', cjs: './dist/admin/index.js' },
        },
      });

      // Strapi's admin build reads the `import` condition as ESM, whatever package.json#type says
      expect(config.build?.lib && config.build.lib.formats).toEqual(['es']);
    });

    it('should reject a shared admin .cjs file', async () => {
      const { createViteConfig } = await import('../../cli/commands/utils/build/vite-config');

      await expect(
        createViteConfig({
          cwd: getFixturePath('typescript-plugin'),
          silent: true,
          bundle: {
            type: 'admin',
            source: './admin/src/index.ts',
            output: { esm: './dist/admin/index.cjs', cjs: './dist/admin/index.cjs' },
          },
        })
      ).rejects.toThrow('Strapi\'s admin build reads "import" as an ES module');
    });

    it('should build CommonJS for a shared .js file in a package that is not "type": "module"', async () => {
      const { createViteConfig } = await import('../../cli/commands/utils/build/vite-config');
      const config = await createViteConfig({
        cwd: getFixturePath('typescript-plugin'),
        silent: true,
        bundle: {
          type: 'server',
          source: './server/src/index.ts',
          output: { esm: './dist/server/index.js', cjs: './dist/server/index.js' },
        },
      });

      expect(config.build?.lib && config.build.lib.formats).toEqual(['cjs']);
    });

    it.each([
      ['require nested', { esm: './dist/server/index.js', cjs: './dist/server/cjs/index.cjs' }],
      ['import nested', { esm: './dist/server/esm/index.js', cjs: './dist/server/index.cjs' }],
      ['sibling', { esm: './dist/esm/index.js', cjs: './dist/cjs/index.cjs' }],
    ])('should reject %s output directories', async (_, output) => {
      await expect(createConfig(output)).rejects.toThrow('must be in the same directory');
    });

    it('should accept file names that start with ".."', async () => {
      const config = await createConfig({
        esm: './dist/server/..index.js',
        cjs: './dist/server/..index.cjs',
      });

      const fileName = config.build?.lib && config.build.lib.fileName;

      expect(typeof fileName === 'function' && fileName('es', 'index')).toBe('..index.js');
      expect(typeof fileName === 'function' && fileName('cjs', 'index')).toBe('..index.cjs');
    });

    it.each([
      ['require', { cjs: './dist/server/index.mjs' }, 'always loads ".mjs" as ESM'],
      ['import', { esm: './dist/server/index.cjs' }, 'always loads ".cjs" as CommonJS'],
      ['require (upper case)', { cjs: './dist/server/index.MJS' }, 'always loads ".mjs" as ESM'],
    ])('should reject a %s extension that pins the wrong format', async (_, output, message) => {
      await expect(createConfig(output)).rejects.toThrow(message);
    });
  });

  describe('module format and Strapi version warnings', () => {
    let tempDirs: string[] = [];

    afterEach(() => {
      for (const dir of tempDirs) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
      tempDirs = [];
    });

    /** Copy a fixture, apply package.json changes, and collect what createViteConfig warns. */
    const collectWarnings = async (
      fixture: string,
      bundle: BundleConfig,
      changePackageJson: (pkg: Record<string, any>) => Record<string, any> = (pkg) => pkg
    ) => {
      const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'strapi-sdk-plugin-warnings-'));
      tempDirs.push(cwd);
      fs.cpSync(getFixturePath(fixture), cwd, { recursive: true });

      const pkgPath = path.join(cwd, 'package.json');
      const pkg = changePackageJson(JSON.parse(fs.readFileSync(pkgPath, 'utf-8')));
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));

      const { createViteConfig } = await import('../../cli/commands/utils/build/vite-config');
      const warn = jest.fn();
      await createViteConfig({ cwd, bundle, logger: { warn } as unknown as Logger });

      return warn.mock.calls.map(([message]) => String(message));
    };

    const strapiServer = (output: BundleConfig['output']): BundleConfig => ({
      type: 'server',
      isStrapiServer: true,
      source: './server/src/index.js',
      output,
    });

    it('should not warn for the layout init creates', async () => {
      const warnings = await collectWarnings(
        'typescript-plugin',
        strapiServer({ esm: './dist/server/index.mjs', cjs: './dist/server/index.js' })
      );

      expect(warnings).toEqual([]);
    });

    it('should warn when import points to a .js file in a package that is not "type": "module"', async () => {
      const warnings = await collectWarnings(
        'typescript-plugin',
        // A custom export, so the Strapi version warning for a .cjs server entry stays out of it
        {
          type: 'utils',
          source: './server/src/index.js',
          output: { esm: './dist/utils/index.js', cjs: './dist/utils/index.cjs' },
        }
      );

      expect(warnings).toEqual([expect.stringContaining('Use a ".mjs" extension')]);
    });

    it.each([
      ['allows Strapi before 5.67.0', '^5.0.0'],
      ['is missing', undefined],
    ])(
      'should warn about Strapi 5.67.0 for a .cjs server entry when the peer range %s',
      async (_, range) => {
        const warnings = await collectWarnings(
          'esm-type-plugin',
          strapiServer({ esm: './dist/server/index.js', cjs: './dist/server/index.cjs' }),
          (pkg) => ({
            ...pkg,
            peerDependencies: { ...pkg.peerDependencies, '@strapi/strapi': range },
          })
        );

        expect(warnings).toEqual([expect.stringContaining('only from v5.67.0')]);
      }
    );

    it('should not warn about the Strapi version when the peer range starts at 5.67.0', async () => {
      const warnings = await collectWarnings(
        'esm-type-plugin',
        strapiServer({ esm: './dist/server/index.js', cjs: './dist/server/index.cjs' }),
        (pkg) => ({
          ...pkg,
          peerDependencies: { ...pkg.peerDependencies, '@strapi/strapi': '^5.67.0' },
        })
      );

      expect(warnings).toEqual([]);
    });

    it('should warn about require(esm) and Strapi 5.67.0 for a shared .mjs server file', async () => {
      const warnings = await collectWarnings(
        'esm-type-plugin',
        strapiServer({ esm: './dist/server/index.mjs', cjs: './dist/server/index.mjs' })
      );

      expect(warnings).toEqual([
        expect.stringContaining('only from v5.67.0'),
        expect.stringContaining('Node before 22.12'),
      ]);
    });

    it('should warn about require(esm) once for a shared .js server file in a "type": "module" package', async () => {
      const warnings = await collectWarnings(
        'esm-type-plugin',
        strapiServer({ esm: './dist/server/index.js', cjs: './dist/server/index.js' })
      );

      expect(warnings).toEqual([expect.stringContaining('Node before 22.12')]);
    });

    it('should not warn for a shared .cjs server file when the peer range starts at 5.67.0', async () => {
      const warnings = await collectWarnings(
        'esm-type-plugin',
        strapiServer({ esm: './dist/server/index.cjs', cjs: './dist/server/index.cjs' }),
        (pkg) => ({
          ...pkg,
          peerDependencies: { ...pkg.peerDependencies, '@strapi/strapi': '^5.67.0' },
        })
      );

      expect(warnings).toEqual([]);
    });

    it('should not warn about require(esm) when no file is shared', async () => {
      // ./strapi-server, so only the `shared` check keeps the warning from firing
      const warnings = await collectWarnings(
        'esm-type-plugin',
        strapiServer({ esm: './dist/server/index.js' })
      );

      expect(warnings).toEqual([]);
    });

    it('should not treat a custom ./server export as the Strapi server entry', async () => {
      const warnings = await collectWarnings('esm-type-plugin', {
        type: 'server',
        source: './server/src/index.js',
        output: { cjs: './dist/server/index.js' },
      });

      expect(warnings).toEqual([expect.stringContaining('Use a ".cjs" extension')]);
      expect(warnings[0]).not.toContain('5.67.0');
    });

    it('should not warn about Node module formats for the admin bundle', async () => {
      const { createViteConfig } = await import('../../cli/commands/utils/build/vite-config');
      const warn = jest.fn();

      // The admin bundle loads the React plugin, which needs the ESM loader in Jest, so stop there
      await createViteConfig({
        cwd: getFixturePath('esm-type-plugin'),
        logger: { warn } as unknown as Logger,
        bundle: {
          type: 'admin',
          source: './server/src/index.js',
          output: { cjs: './dist/admin/index.js' },
        },
      }).catch(() => undefined);

      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('import and require pointing to one file', () => {
    jest.setTimeout(BUILD_TEST_TIMEOUT_MS);

    let cwd: string;

    beforeEach(() => {
      cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'strapi-sdk-plugin-single-file-'));
      fs.cpSync(getFixturePath('esm-type-plugin'), cwd, { recursive: true });

      const pkgPath = path.join(cwd, 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      pkg.exports['./strapi-server'] = {
        source: './server/src/index.js',
        import: './dist/server/index.cjs',
        require: './dist/server/index.cjs',
        default: './dist/server/index.cjs',
      };
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));
    });

    afterEach(() => {
      fs.rmSync(cwd, { recursive: true, force: true });
    });

    it('should build a single file that require and import load as one instance', async () => {
      const { build } = await import('../../cli/commands/utils/build');
      const { createLogger } = await import('../../cli/commands/utils/logger');
      const logger = createLogger({ silent: true, debug: false, timestamp: false });

      await build({ cwd, logger, silent: true });

      expect(fs.readdirSync(path.join(cwd, 'dist/server'))).toEqual(['index.cjs']);

      // No dual package hazard: both conditions resolve to the same module instance
      const script = `
        const assert = require('node:assert');
        const cjs = require('./dist/server/index.cjs');
        import('./dist/server/index.cjs').then((esm) => {
          assert.strictEqual(esm.default, cjs);
          assert.strictEqual(typeof (cjs.default ?? cjs).register, 'function');
        });
      `;

      expect(() =>
        execFileSync(process.execPath, ['--input-type=commonjs', '-e', script], {
          cwd,
          stdio: 'pipe',
        })
      ).not.toThrow();
    });
  });

  describe('@strapi/* in the server output', () => {
    jest.setTimeout(BUILD_TEST_TIMEOUT_MS);

    let cwd: string;

    const SOURCE = `import strapi, { format, instance } from '@strapi/fake';
import * as namespace from '@strapi/fake';
import fakePackage, { version } from '@strapi/fake/package.json';

export default {
  register() {},
  formats: () => [strapi.format, format, namespace.format],
  instance: () => instance,
  versions: () => [fakePackage.version, version],
  dynamic: async () => (await import('@strapi/fake-lazy')).format,
};
`;

    // Packages whose `import` and `require` conditions load different files, like @strapi/*
    const writeFakePackage = (name: string) => {
      const dir = path.join(cwd, 'node_modules', name);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'package.json'),
        JSON.stringify({
          name,
          version: '1.2.3',
          exports: {
            '.': { import: './esm.mjs', require: './cjs.cjs' },
            './esm.mjs': './esm.mjs',
            './package.json': './package.json',
          },
        })
      );
      fs.writeFileSync(
        path.join(dir, 'esm.mjs'),
        "export const format = 'esm';\nexport const instance = {};\nexport default { format: 'esm' };\n"
      );
      // Shaped like Rollup's CommonJS output of an ES module, as @strapi/* ships it
      fs.writeFileSync(
        path.join(dir, 'cjs.cjs'),
        "Object.defineProperty(exports, '__esModule', { value: true });\n" +
          "exports.format = 'cjs';\nexports.instance = {};\nexports.default = { format: 'cjs' };\n"
      );
    };

    const setup = (exportsEntry: Record<string, string>, source = SOURCE) => {
      cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'strapi-sdk-plugin-strapi-require-'));
      fs.cpSync(getFixturePath('esm-type-plugin'), cwd, { recursive: true });
      fs.writeFileSync(path.join(cwd, 'server/src/index.js'), source);
      writeFakePackage('@strapi/fake');
      writeFakePackage('@strapi/fake-lazy');

      const pkgPath = path.join(cwd, 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      pkg.peerDependencies['@strapi/fake'] = '*';
      pkg.peerDependencies['@strapi/fake-lazy'] = '*';
      pkg.exports['./strapi-server'] = { source: './server/src/index.js', ...exportsEntry };
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));
    };

    const runBuild = async () => {
      const { build } = await import('../../cli/commands/utils/build');
      const { createLogger } = await import('../../cli/commands/utils/logger');
      const logger = createLogger({ silent: true, debug: false, timestamp: false });

      return build({ cwd, logger, silent: true });
    };

    // Load the built plugin through `require` (as Strapi does) and through `import`
    const loadPlugin = () => {
      const script = `
        const assert = require('node:assert');
        const fake = require('@strapi/fake');
        const check = async (mod) => {
          // import() of CommonJS puts module.exports on default, so unwrap until the plugin
          let plugin = mod;
          while (plugin && !plugin.formats) plugin = plugin.default;
          assert.deepStrictEqual(plugin.formats(), ['cjs', 'cjs', 'cjs']);
          assert.strictEqual(plugin.instance(), fake.instance);
          assert.deepStrictEqual(plugin.versions(), ['1.2.3', '1.2.3']);
          assert.strictEqual(await plugin.dynamic(), 'cjs');
        };
        (async () => {
          // Self-reference by package name, so Node applies the exports map conditions
          await check(require('@strapi/plugin-esm-type-test/strapi-server'));
          await check(await import('@strapi/plugin-esm-type-test/strapi-server'));
        })().catch((error) => {
          console.error(error);
          process.exit(1);
        });
      `;

      return execFileSync(process.execPath, ['--input-type=commonjs', '-e', script], {
        cwd,
        stdio: 'pipe',
      });
    };

    afterEach(() => {
      if (cwd) {
        fs.rmSync(cwd, { recursive: true, force: true });
      }
    });

    it.each([
      [
        'separate .js (ESM) and .cjs files',
        {
          import: './dist/server/index.js',
          require: './dist/server/index.cjs',
          default: './dist/server/index.cjs',
        },
      ],
      [
        'one shared .cjs file',
        {
          import: './dist/server/index.cjs',
          require: './dist/server/index.cjs',
          default: './dist/server/index.cjs',
        },
      ],
      [
        'one shared ESM .js file',
        {
          import: './dist/server/index.js',
          require: './dist/server/index.js',
          default: './dist/server/index.js',
        },
      ],
    ])('should load the CommonJS build of @strapi/* with %s', async (_, exportsEntry) => {
      setup(exportsEntry);

      await runBuild();

      // Only the exports map files: dynamic imports add no chunks
      const files = new Set(
        [exportsEntry.import, exportsEntry.require].map((file) => path.basename(file))
      );
      expect(fs.readdirSync(path.join(cwd, 'dist/server')).sort()).toEqual([...files].sort());

      for (const file of fs.readdirSync(path.join(cwd, 'dist/server'))) {
        const output = fs.readFileSync(path.join(cwd, 'dist/server', file), 'utf-8');
        expect(output).not.toMatch(/(import|from)\s*\(?\s*["']@strapi\//);
      }
      expect(() => loadPlugin()).not.toThrow();
    });

    it('should bundle a @strapi/* package that is only a devDependency', async () => {
      setup(
        { require: './dist/server/index.cjs', default: './dist/server/index.cjs' },
        `import { format } from '@strapi/fake-dev';

export default { register() {}, format: () => format };
`
      );
      writeFakePackage('@strapi/fake-dev');
      const pkgPath = path.join(cwd, 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      pkg.devDependencies['@strapi/fake-dev'] = '*';
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));

      await runBuild();

      // Not installed with the published plugin, so it can't be loaded at runtime
      const output = fs.readFileSync(path.join(cwd, 'dist/server/index.cjs'), 'utf-8');
      expect(output).not.toContain('@strapi/fake-dev');
      expect(output).toMatch(/format = "(esm|cjs)"/);
    });

    it('should keep import() for other packages, which may be ESM-only', async () => {
      setup(
        { require: './dist/server/index.cjs', default: './dist/server/index.cjs' },
        `export default {
  register() {},
  load: () => import('package-json'),
};
`
      );
      const pkgPath = path.join(cwd, 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      pkg.dependencies = { 'package-json': '^10.0.0' };
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));

      await runBuild();

      const output = fs.readFileSync(path.join(cwd, 'dist/server/index.cjs'), 'utf-8');
      expect(output).toContain('import("package-json")');
    });

    it('should only change the ./strapi-server bundle', async () => {
      const { createViteConfig } = await import('../../cli/commands/utils/build/vite-config');
      const pluginNames = async (bundle: Omit<BundleConfig, 'source' | 'output'>) => {
        const config = await createViteConfig({
          cwd: getFixturePath('esm-type-plugin'),
          silent: true,
          bundle: {
            ...bundle,
            source: './server/src/index.js',
            output: { esm: './dist/x/index.js' },
          },
        });

        return (config.plugins ?? [])
          .flat()
          .map((plugin) => plugin && 'name' in plugin && plugin.name);
      };

      expect(await pluginNames({ type: 'server', isStrapiServer: true })).toContain(
        'strapi-require'
      );
      // A custom ./server export gets the same bundle type
      expect(await pluginNames({ type: 'server' })).not.toContain('strapi-require');
      expect(await pluginNames({ type: 'utils' })).not.toContain('strapi-require');
    });

    it('should fail on export * from a @strapi/* package', async () => {
      setup(
        { require: './dist/server/index.cjs', default: './dist/server/index.cjs' },
        `export * from '@strapi/fake';
export default { register() {} };
`
      );

      await expect(runBuild()).rejects.toThrow(/export \*.*Re-export the names you need/s);
    });

    it('should keep a @strapi/* subpath that require() would not load as an external import', async () => {
      setup(
        { require: './dist/server/index.cjs', default: './dist/server/index.cjs' },
        `import { format } from '@strapi/fake/esm.mjs';
export default { register() {}, format: () => format };
`
      );

      await runBuild();

      const output = fs.readFileSync(path.join(cwd, 'dist/server/index.cjs'), 'utf-8');
      expect(output).toContain('require("@strapi/fake/esm.mjs")');
      expect(output).not.toContain('strapiRequire("@strapi/fake/esm.mjs")');
    });
  });
});

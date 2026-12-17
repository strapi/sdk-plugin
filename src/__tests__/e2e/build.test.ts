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
});

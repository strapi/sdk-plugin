import { validatePkg } from '../../cli/commands/utils/pkg';

const withExport = (key: string, exp: Record<string, string>) => ({
  name: 'plugin',
  exports: { [key]: { source: './src/index.js', ...exp }, './package.json': './package.json' },
});

describe('validatePkg standard exports', () => {
  it('requires a require path on ./strapi-server, which Strapi loads with require()', async () => {
    const pkg = withExport('./strapi-server', {
      import: './dist/server/index.mjs',
      default: './dist/server/index.mjs',
    });

    await expect(validatePkg({ pkg })).rejects.toThrow(/require/);
  });

  it('accepts a ./strapi-server export with only a require path', async () => {
    const pkg = withExport('./strapi-server', {
      require: './dist/server/index.js',
      default: './dist/server/index.js',
    });

    await expect(validatePkg({ pkg })).resolves.toBeDefined();
  });

  it("requires an import path on ./strapi-admin, which Strapi's admin build reads", async () => {
    const pkg = withExport('./strapi-admin', {
      require: './dist/admin/index.js',
      default: './dist/admin/index.js',
    });

    await expect(validatePkg({ pkg })).rejects.toThrow(/import/);
  });

  it('accepts a ./strapi-admin export with only an import path', async () => {
    const pkg = withExport('./strapi-admin', {
      import: './dist/admin/index.mjs',
      default: './dist/admin/index.mjs',
    });

    await expect(validatePkg({ pkg })).resolves.toBeDefined();
  });

  it('accepts a custom export with only one of import or require', async () => {
    const pkg = withExport('./utils', {
      require: './dist/utils/index.js',
      default: './dist/utils/index.js',
    });

    await expect(validatePkg({ pkg })).resolves.toBeDefined();
  });
});

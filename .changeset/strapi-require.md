---
'@strapi/sdk-plugin': patch
---

Load `@strapi/*` dependencies and peerDependencies with `require()` in every `./strapi-server` output, ESM included, through a `createRequire` require function. Node otherwise resolves an ESM `import` or a dynamic `import()` of `@strapi/*` to Strapi's ESM build, which fails at boot and would be a second Strapi instance. ESM plugins can now use plain `import { factories } from '@strapi/strapi'` without a `createRequire` wrapper. Default, named, namespace and dynamic imports keep their shapes, `@strapi/*/package.json` imports work, and other packages keep a native `import()`. A `@strapi/*` package listed only in devDependencies is still bundled. `export * from '@strapi/...'` now fails the build, because the re-exported names can't be known; re-export the names you need instead.

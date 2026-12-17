---
'@strapi/sdk-plugin': patch
---

When `import` and `require` point to the same file, build that one file in the format Node loads it as (`.cjs` → CommonJS, `.mjs` → ESM, `.js` → package `"type"`) instead of failing. A shared `./strapi-admin` file is always ESM, because Strapi's admin build reads `import`, and a shared `.cjs` admin file fails the build. Both conditions then share one module instance, so the plugin avoids the dual package hazard. A shared ESM `./strapi-server` file gets a warning, because Strapi loads it with `require()`, which Node before 22.12 can't do for an ES module, and a shared `.mjs` server file also gets the Strapi 5.67.0 warning when the `@strapi/strapi` peer range allows older versions.

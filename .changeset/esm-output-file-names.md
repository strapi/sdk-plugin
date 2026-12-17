---
'@strapi/sdk-plugin': patch
---

Name build output files after the `import` / `require` paths in the package.json exports map instead of hardcoding `index.mjs` / `index.js`, so `"type": "module"` plugins can emit `.cjs` CommonJS and `.js` ESM. `./strapi-admin` still needs `import`, which Strapi's admin build reads, and `require` is optional. `./strapi-server` still needs `require`, because Strapi loads it with `require()`, and `import` is optional. Strapi loads a `.cjs` server entry from 5.67.0, so the build warns when the server entry is `.cjs` and the `@strapi/strapi` peer range allows older versions. The build also warns when a `.js` output would load in the wrong module format for the package `"type"`, and fails when `import` and `require` point to the same file or to different directories, or to an extension that always loads in the other format (`require` → `.mjs`, `import` → `.cjs`).

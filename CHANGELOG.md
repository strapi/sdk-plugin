# @strapi/sdk-plugin

## 6.2.0

### Minor Changes

- [#149](https://github.com/strapi/sdk-plugin/pull/149) [`80be995`](https://github.com/strapi/sdk-plugin/commit/80be9950317d8f83d1a4fbd57b2a785bef2117bb) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump @vitejs/plugin-react from 4.7.0 to 5.2.0

  fix: resolve ESM default exports for `@vitejs/plugin-react` and dynamic `import()` usage so admin plugin builds and unit tests load the React Vite plugin correctly

  chore: raise minimum Node.js version to `^20.19.0 || >=22.12.0` to match `@vitejs/plugin-react@5` requirements

### Patch Changes

- [#174](https://github.com/strapi/sdk-plugin/pull/174) [`757a69d`](https://github.com/strapi/sdk-plugin/commit/757a69d3f85f15df0340ad95baa09f9c3af8fe5b) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump commander from 14.0.3 to 15.0.0

  fix: load ESM-only commander 15 via a dynamic `import()` so the CJS CLI bundle and Jest tests work across the Node 22/24/26 matrix

- [#250](https://github.com/strapi/sdk-plugin/pull/250) [`4d1f7af`](https://github.com/strapi/sdk-plugin/commit/4d1f7afc635b8bd7ff67e8da3d1557f69fe42ba8) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump boxen from 8.0.1 to 9.0.0

- [#252](https://github.com/strapi/sdk-plugin/pull/252) [`8a469f1`](https://github.com/strapi/sdk-plugin/commit/8a469f1df7d87bc9972352067eed8d9cb826f848) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump chalk from 5.6.2 to 6.0.1

- [#243](https://github.com/strapi/sdk-plugin/pull/243) [`f0d3a62`](https://github.com/strapi/sdk-plugin/commit/f0d3a620c5c43e33aca046b3206772be14f07fc6) Thanks [@unrevised6419](https://github.com/unrevised6419)! - Name build output files after the `import` / `require` paths in the package.json exports map instead of hardcoding `index.mjs` / `index.js`, so `"type": "module"` plugins can emit `.cjs` CommonJS and `.js` ESM. `./strapi-admin` still needs `import`, which Strapi's admin build reads, and `require` is optional. `./strapi-server` still needs `require`, because Strapi loads it with `require()`, and `import` is optional. Strapi loads a `.cjs` server entry from 5.67.0, so the build warns when the server entry is `.cjs` and the `@strapi/strapi` peer range allows older versions. The build also warns when a `.js` output would load in the wrong module format for the package `"type"`, and fails when `import` and `require` point to the same file or to different directories, or to an extension that always loads in the other format (`require` → `.mjs`, `import` → `.cjs`).

- [#220](https://github.com/strapi/sdk-plugin/pull/220) [`c63e116`](https://github.com/strapi/sdk-plugin/commit/c63e11665dbd3abd5d1345e11ef923267834f836) Thanks [@ben-is-my-name](https://github.com/ben-is-my-name)! - chore(deps): bump execa from ^9.6.1 to ^10.0.0

  Backfill for the major dependency bump in [#205](https://github.com/strapi/sdk-plugin/issues/205) (lockfile-only follow-up [#215](https://github.com/strapi/sdk-plugin/issues/215) stayed within ^10).

- [#220](https://github.com/strapi/sdk-plugin/pull/220) [`c63e116`](https://github.com/strapi/sdk-plugin/commit/c63e11665dbd3abd5d1345e11ef923267834f836) Thanks [@ben-is-my-name](https://github.com/ben-is-my-name)! - chore(deps): bump ora from 9.4.0 to 9.4.1

  Backfill for Dependabot bump [#191](https://github.com/strapi/sdk-plugin/issues/191) that landed without a changeset.

- [#220](https://github.com/strapi/sdk-plugin/pull/220) [`c63e116`](https://github.com/strapi/sdk-plugin/commit/c63e11665dbd3abd5d1345e11ef923267834f836) Thanks [@ben-is-my-name](https://github.com/ben-is-my-name)! - chore(deps): bump prettier from 3.8.3 to 3.9.6

  Backfill for Dependabot bumps that landed without a changeset ([#182](https://github.com/strapi/sdk-plugin/issues/182), [#196](https://github.com/strapi/sdk-plugin/issues/196), [#200](https://github.com/strapi/sdk-plugin/issues/200), [#210](https://github.com/strapi/sdk-plugin/issues/210)).

- [#183](https://github.com/strapi/sdk-plugin/pull/183) [`a61ba36`](https://github.com/strapi/sdk-plugin/commit/a61ba369e485812bfa9ee731c71390d7c5d026bb) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump @swc/core from 1.15.40 to 1.15.41

## 6.1.1

### Patch Changes

- [#148](https://github.com/strapi/sdk-plugin/pull/148) [`9627d89`](https://github.com/strapi/sdk-plugin/commit/9627d89fa11af1244acdbacf4b4183b66339f042) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump boxen from 5.1.2 to 8.0.1

- [#152](https://github.com/strapi/sdk-plugin/pull/152) [`3ad7eb7`](https://github.com/strapi/sdk-plugin/commit/3ad7eb761cf849312d1f4490bd148bfef289eb30) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump yup from 0.32.9 to 1.7.1 and adapt internal package.json validation for yup v1.

- [#168](https://github.com/strapi/sdk-plugin/pull/168) [`938189b`](https://github.com/strapi/sdk-plugin/commit/938189b99d313bc93b131a66c0cc745f7a87944a) Thanks [@innerdvations](https://github.com/innerdvations)! - Bump chalk from 4.1.2 to 5.6.2 and load it via a dynamic-import loader so the CJS `strapi-plugin` CLI entrypoint keeps working with ESM-only chalk 5.

- [#137](https://github.com/strapi/sdk-plugin/pull/137) [`b1bf604`](https://github.com/strapi/sdk-plugin/commit/b1bf604a238fe90c1cc950ba4c272992428c2dfb) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump prettier and @types/prettier

- [#141](https://github.com/strapi/sdk-plugin/pull/141) [`5fddaff`](https://github.com/strapi/sdk-plugin/commit/5fddaffbe9159c788f3c32f4c1ee6c582cb7585d) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump @types/node from 22.19.17 to 25.7.0

- [#169](https://github.com/strapi/sdk-plugin/pull/169) [`113dfb8`](https://github.com/strapi/sdk-plugin/commit/113dfb81d30e1ba22b5c212d551590335fa02f4c) Thanks [@innerdvations](https://github.com/innerdvations)! - chore: remove pkg-up dependency

- [#147](https://github.com/strapi/sdk-plugin/pull/147) [`8ecff34`](https://github.com/strapi/sdk-plugin/commit/8ecff34b883e1559285ddaa3b4e5dee51cd81b9f) Thanks [@innerdvations](https://github.com/innerdvations)! - Repository maintenance: add `.pnpm-store/` to `.gitignore` so local pnpm store directories are not tracked. No change to published package contents.

- [#128](https://github.com/strapi/sdk-plugin/pull/128) [`25b7b53`](https://github.com/strapi/sdk-plugin/commit/25b7b53f693995cd1348d536c395fc6ab2a04852) Thanks [@innerdvations](https://github.com/innerdvations)! - Repository maintenance: add `.vscode/` to `.gitignore` alongside other IDE paths. No change to published package contents.

- [#153](https://github.com/strapi/sdk-plugin/pull/153) [`f13dca6`](https://github.com/strapi/sdk-plugin/commit/f13dca6268b80266d14d3a2362ea9dccff7af47c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump tsx from 4.21.0 to 4.22.1

- [#155](https://github.com/strapi/sdk-plugin/pull/155) [`139cb21`](https://github.com/strapi/sdk-plugin/commit/139cb21d45a8ff0815a33dd09728c65904c4f771) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump get-latest-version from 5.1.0 to 6.0.1

- [#107](https://github.com/strapi/sdk-plugin/pull/107) [`bd4d5a4`](https://github.com/strapi/sdk-plugin/commit/bd4d5a415e456b23148e70abb92532a5bfdbc365) Thanks [@Link2Twenty](https://github.com/Link2Twenty)! - Generated plugin admin templates now use default-export `App`, `Component: () => import('./pages/App')` (matching `addMenuLink` typings), and `permissions: []` on the JS admin entry for parity with TS.

- [#135](https://github.com/strapi/sdk-plugin/pull/135) [`1d3067f`](https://github.com/strapi/sdk-plugin/commit/1d3067f83d9549dc3f4cda3a05c8a09be0773e86) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump commander from 12.1.0 to 14.0.3

- [#139](https://github.com/strapi/sdk-plugin/pull/139) [`379aa6a`](https://github.com/strapi/sdk-plugin/commit/379aa6ad0e0d8ab67acf3c55b9d23537f51899a3) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump typescript from 5.4.4 to 5.9.3

- [#143](https://github.com/strapi/sdk-plugin/pull/143) [`6593c9f`](https://github.com/strapi/sdk-plugin/commit/6593c9fa3f1055c3e84d6fc1bedf2f51ede4a934) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump lint-staged from 15.5.2 to 17.0.4

- [#142](https://github.com/strapi/sdk-plugin/pull/142) [`ed008fd`](https://github.com/strapi/sdk-plugin/commit/ed008fd6ac42df7cd95475a972b8895fe55650b8) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump concurrently from 8.2.2 to 9.2.1

- [#144](https://github.com/strapi/sdk-plugin/pull/144) [`da76c89`](https://github.com/strapi/sdk-plugin/commit/da76c891bad17f484579f7f5fda619539576f844) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump ora from 5.4.1 to 9.4.0

- [#127](https://github.com/strapi/sdk-plugin/pull/127) [`4ffe062`](https://github.com/strapi/sdk-plugin/commit/4ffe0627a86b89730df6ffe8f1a335438e646867) Thanks [@boazpoolman](https://github.com/boazpoolman)! - fix: tsconfig discovery for custom exports

- [#154](https://github.com/strapi/sdk-plugin/pull/154) [`bfc66e0`](https://github.com/strapi/sdk-plugin/commit/bfc66e0c799341c96132e3636988eedfa45bc60f) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps): bump git-url-parse and @types/git-url-parse

- [#170](https://github.com/strapi/sdk-plugin/pull/170) [`22a174b`](https://github.com/strapi/sdk-plugin/commit/22a174bbe03d465e295be4273d38b4dc3891aca6) Thanks [@unrevised6419](https://github.com/unrevised6419)! - chore: use isBuiltin from node:module

## 6.1.0

### Minor Changes

- [#116](https://github.com/strapi/sdk-plugin/pull/116) [`b844cc1`](https://github.com/strapi/sdk-plugin/commit/b844cc1d01944587bc38874ce83bc0d218e5675e) Thanks [@Leptopoda](https://github.com/Leptopoda)! - remove maximum node version from engines to allow node 24

### Patch Changes

- [#124](https://github.com/strapi/sdk-plugin/pull/124) [`eb33a92`](https://github.com/strapi/sdk-plugin/commit/eb33a92f8635fc2672ee48656dfbbe4eaf4cd70b) Thanks [@boazpoolman](https://github.com/boazpoolman)! - chore: update dependencies

- [#121](https://github.com/strapi/sdk-plugin/pull/121) [`b8d289b`](https://github.com/strapi/sdk-plugin/commit/b8d289bfecb58995a75708b070fcce37fff6c5c5) Thanks [@boazpoolman](https://github.com/boazpoolman)! - fix type declarations not being generated for custom exports

  Previously, only `./strapi-admin` and `./strapi-server` exports would produce `.d.ts` files when a `types` field was defined in `package.json`. Custom exports silently skipped type generation because no per-bundle tsconfig existed for them.

  The build now falls back to the project root `tsconfig.build.json` or `tsconfig.json` when no per-bundle tsconfig is found, so any export with a `types` field will correctly emit type declarations.

- [#117](https://github.com/strapi/sdk-plugin/pull/117) [`6a61df0`](https://github.com/strapi/sdk-plugin/commit/6a61df07c743fb27158eac2b7092ac62fba16f5f) Thanks [@jhoward1994](https://github.com/jhoward1994)! - include all source files for type declaration

- [#123](https://github.com/strapi/sdk-plugin/pull/123) [`c8bbba9`](https://github.com/strapi/sdk-plugin/commit/c8bbba9da74f96251af7db5fe26a852d32a2d163) Thanks [@jhoward1994](https://github.com/jhoward1994)! - Pin generated plugin devDependencies `typescript` and `@strapi/typescript-utils` to `^5` so install succeeds with Strapi 5 (avoids resolving TypeScript 6, which conflicts with `react-intl@6` peerOptional range).

## 6.0.1

### Patch Changes

- [#112](https://github.com/strapi/sdk-plugin/pull/112) [`d0b76e3`](https://github.com/strapi/sdk-plugin/commit/d0b76e3dbe0441382b4fa77afbf09e3a6901fffc) Thanks [@jhoward1994](https://github.com/jhoward1994)! - lock version of react-intl to a strapi compatible major

## 6.0.0

### Major Changes

- [#103](https://github.com/strapi/sdk-plugin/pull/103) [`cce52a6`](https://github.com/strapi/sdk-plugin/commit/cce52a69ce121bfd316dfdd8d1a483250e24c304) Thanks [@jhoward1994](https://github.com/jhoward1994)! - ### Breaking Changes
  - Removed `@strapi/pack-up` dependency - build system now uses Vite v6 directly
  - `packup.config.ts` is no longer used (can be safely deleted)
  - Sourcemaps now default to `false` (use `--sourcemap` flag to enable)

  ### Migration
  1. Delete `packup.config.ts` from your plugin (it's no longer read)
  2. If you need sourcemaps, add `--sourcemap` to your build command

  ### Why This Change?
  - Resolves Vite security vulnerability (CVE) that existed in pack-up's dependencies
  - Simplifies the build system with direct Vite configuration
  - Reduces maintenance overhead by removing the pack-up abstraction layer

## 5.4.0

### Minor Changes

- [#97](https://github.com/strapi/sdk-plugin/pull/97) [`bb1d25c`](https://github.com/strapi/sdk-plugin/commit/bb1d25cf5ee6a0fdd0fdfb3cc1a318080d3f8d4b) Thanks [@boazpoolman](https://github.com/boazpoolman)! - refactor: update the routes folder format for the init command

### Patch Changes

- [#104](https://github.com/strapi/sdk-plugin/pull/104) [`d5ccf04`](https://github.com/strapi/sdk-plugin/commit/d5ccf042945c54917385344a1ef6d3a308131759) Thanks [@jhoward1994](https://github.com/jhoward1994)! - update @strapi/pack-up to 5.1.1 - resolving vite vulnerability

## 5.3.2

### Patch Changes

- [#72](https://github.com/strapi/sdk-plugin/pull/72) [`9747836`](https://github.com/strapi/sdk-plugin/commit/9747836c850cdf5b726d172ee3b8b3eb8288dcbe) Thanks [@boazpoolman](https://github.com/boazpoolman)! - Fix the routes config for it to be properly registered

## 5.3.1

### Patch Changes

- [#81](https://github.com/strapi/sdk-plugin/pull/81) [`58bf397`](https://github.com/strapi/sdk-plugin/commit/58bf3977fbfd2b2d22cf4b34fd57c0ae01284559) Thanks [@innerdvations](https://github.com/innerdvations)! - fix: allow any file extension in exports string

## 5.3.0

### Minor Changes

- [#70](https://github.com/strapi/sdk-plugin/pull/70) [`3a01652`](https://github.com/strapi/sdk-plugin/commit/3a01652bf06d0c9f130155e48fdbc32fd6e0f32e) Thanks [@jhoward1994](https://github.com/jhoward1994)! - make react deps compatible with design system

## 5.2.8

### Patch Changes

- [#66](https://github.com/strapi/sdk-plugin/pull/66) [`2aa1e40`](https://github.com/strapi/sdk-plugin/commit/2aa1e407dee6bd44365ca4c4b2cb5b0c88099970) Thanks [@Link2Twenty](https://github.com/Link2Twenty)! - fix: registerTrads function

## 5.2.7

### Patch Changes

- [#54](https://github.com/strapi/sdk-plugin/pull/54) [`fc7192a`](https://github.com/strapi/sdk-plugin/commit/fc7192a31ac363e72aa2fc6658d4d5f16327058d) Thanks [@alexandrebodin](https://github.com/alexandrebodin)! - chore: use esm for server code by default

## 5.2.6

### Patch Changes

- [`38263ff`](https://github.com/strapi/sdk-plugin/commit/38263ffe654c9378b2be364feca715948d1f3d45) Thanks [@alexandrebodin](https://github.com/alexandrebodin)! - Traget 5.0.0

## 5.2.5

### Patch Changes

- [#53](https://github.com/strapi/sdk-plugin/pull/53) [`4c9d898`](https://github.com/strapi/sdk-plugin/commit/4c9d89864faa22d86a8c6b12587770be640ceb60) Thanks [@alexandrebodin](https://github.com/alexandrebodin)! - Remove unecessary commonjs plugin

- [#52](https://github.com/strapi/sdk-plugin/pull/52) [`374fd9a`](https://github.com/strapi/sdk-plugin/commit/374fd9a75386c796a91c717ac8b860535c9ebcfc) Thanks [@alexandrebodin](https://github.com/alexandrebodin)! - chore: update readme and some typescript issues

## 5.2.2

### Patch Changes

- [#50](https://github.com/strapi/sdk-plugin/pull/50) [`08d2f73`](https://github.com/strapi/sdk-plugin/commit/08d2f73162ca0d2041cf3cc2d04b0b4fafd4c464) Thanks [@alexandrebodin](https://github.com/alexandrebodin)! - chore: remove strapi-server file from generate plugin

## 5.2.1

### Patch Changes

- [#48](https://github.com/strapi/sdk-plugin/pull/48) [`43ab894`](https://github.com/strapi/sdk-plugin/commit/43ab894e3d9e24fd78a8024bb34773f9bfb63c29) Thanks [@alexandrebodin](https://github.com/alexandrebodin)! - fix missing commonjs plugin

## 5.2.0

### Minor Changes

- [#46](https://github.com/strapi/sdk-plugin/pull/46) [`4803fe6`](https://github.com/strapi/sdk-plugin/commit/4803fe6c837969284bb53ff76074cb6a548c6a6a) Thanks [@Bassel17](https://github.com/Bassel17)! - automate install and build for generated plugins

### Patch Changes

- [#45](https://github.com/strapi/sdk-plugin/pull/45) [`345fa5a`](https://github.com/strapi/sdk-plugin/commit/345fa5a52f00723e0b73e98d968affbad9252a40) Thanks [@dhoko](https://github.com/dhoko)! - Add support for Node 22

## 5.1.1

### Patch Changes

- [#43](https://github.com/strapi/sdk-plugin/pull/43) [`845a3b0`](https://github.com/strapi/sdk-plugin/commit/845a3b0facdcb47f5fdc2716eb8d1ae45109beaa) Thanks [@jhoward1994](https://github.com/jhoward1994)! - add admin jsconfig when building plugin in javascript

## 5.1.0

### Minor Changes

- [#36](https://github.com/strapi/sdk-plugin/pull/36) [`f5ddf69`](https://github.com/strapi/sdk-plugin/commit/f5ddf691a8be96e008c42dc238650a95ab9ff2cb) Thanks [@innerdvations](https://github.com/innerdvations)! - In Strapi projects, generate plugin in plugins path and log config info

### Patch Changes

- [#38](https://github.com/strapi/sdk-plugin/pull/38) [`52c55bf`](https://github.com/strapi/sdk-plugin/commit/52c55bf080a972724d4cf686db2871bee7cd9bf2) Thanks [@innerdvations](https://github.com/innerdvations)! - Support commonjs plugins

## 5.0.2

### Patch Changes

- [#28](https://github.com/strapi/sdk-plugin/pull/28) [`4711257`](https://github.com/strapi/sdk-plugin/commit/47112572ea317b837ba6a3ca09768f8fa4e97a52) Thanks [@innerdvations](https://github.com/innerdvations)! - Use rc versions instead of beta

## 5.0.1

### Patch Changes

- [#20](https://github.com/strapi/sdk-plugin/pull/20) [`6c829cc`](https://github.com/strapi/sdk-plugin/commit/6c829cc9039a2ec50d38d4f50a2745110c9b78e3) Thanks [@innerdvations](https://github.com/innerdvations)! - Make package manager not strict

- [#25](https://github.com/strapi/sdk-plugin/pull/25) [`6f9c20b`](https://github.com/strapi/sdk-plugin/commit/6f9c20b88071858b580cf3324e8ec12dba4cdda3) Thanks [@innerdvations](https://github.com/innerdvations)! - Use correct extensions for javascript projects

- [#26](https://github.com/strapi/sdk-plugin/pull/26) [`af82a2c`](https://github.com/strapi/sdk-plugin/commit/af82a2c1cadc4e4bda63667cf6683aacc08b32be) Thanks [@innerdvations](https://github.com/innerdvations)! - fix workflow permissions

## 5.0.0

### Patch Changes

- [#16](https://github.com/strapi/sdk-plugin/pull/16) [`80d6ab4`](https://github.com/strapi/sdk-plugin/commit/80d6ab4554177b5e6e0c81e0e8b87539a946393b) Thanks [@innerdvations](https://github.com/innerdvations)! - Fix build for v5 plugins

- [#9](https://github.com/strapi/sdk-plugin/pull/9) [`6e705f0`](https://github.com/strapi/sdk-plugin/commit/6e705f0d1eb472fdf53ded8b805ff80d2fc1fbab) Thanks [@joshuaellis](https://github.com/joshuaellis)! - fix: bin file incorrectly named

- [#19](https://github.com/strapi/sdk-plugin/pull/19) [`01bc634`](https://github.com/strapi/sdk-plugin/commit/01bc634c6535958525fb4299bc90efdbd7160fbd) Thanks [@innerdvations](https://github.com/innerdvations)! - Exit pre mode

- [#18](https://github.com/strapi/sdk-plugin/pull/18) [`7d42be8`](https://github.com/strapi/sdk-plugin/commit/7d42be83b02bea27396554fb29295c970fbb1982) Thanks [@innerdvations](https://github.com/innerdvations)! - Add .tsbuildinfo to gitignore

- [`6fb61d9`](https://github.com/strapi/sdk-plugin/commit/6fb61d900bb3a79c3fdbb283a19ab874b9257f19) Thanks [@joshuaellis](https://github.com/joshuaellis)! - various fixes

## 5.0.0-beta.8

### Patch Changes

- [`6fb61d9`](https://github.com/strapi/sdk-plugin/commit/6fb61d900bb3a79c3fdbb283a19ab874b9257f19) Thanks [@joshuaellis](https://github.com/joshuaellis)! - various fixes

## 5.0.0-beta.7

### Patch Changes

- [#9](https://github.com/strapi/sdk-plugin/pull/9) [`6e705f0`](https://github.com/strapi/sdk-plugin/commit/6e705f0d1eb472fdf53ded8b805ff80d2fc1fbab) Thanks [@joshuaellis](https://github.com/joshuaellis)! - fix: bin file incorrectly named

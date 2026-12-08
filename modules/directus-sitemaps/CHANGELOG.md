# Changelog

## 0.4.3

### Patch Changes

- Updated dependencies [5f12a65]
  - @onderwijsin/nuxt-directus-config@0.12.0

## 0.4.2

### Patch Changes

- Updated dependencies [5368aee]
  - @onderwijsin/nuxt-directus-config@0.11.0

## 0.4.1

### Patch Changes

- eacb416: Support `@nuxtjs/sitemap` `^8.0.0 || ^9.2.0` in both the package peer dependency and the Nuxt module
  version check. This lets applications on Nuxt SEO 6.1 use their installed Sitemap 9.2 version.

  Upgrade Directus Sitemaps and keep your app's compatible Sitemap version. Apps that patched the
  Directus Sitemaps version check or overrode its Sitemap peer can remove those workarounds after
  upgrading. On Node.js 24, Sitemap 9 requires Node.js 24.15.0 or later. With Sitemap 9, use Robots 7
  if the app uses Nuxt Robots and Zod `^4.6.5` if the app supplies Zod as a Sitemap peer.

  Run the app's Nuxt prepare, typecheck, and production build. Check that the sitemap index and named
  sitemaps contain the expected Directus URLs.

## 0.4.0

### Minor Changes

- 7289c63: **Breaking change in 0.4.0:** Directus Sitemaps uses the application's Directus Client and Nuxt
  Sitemap installations as required peers. List both peers in the Nuxt application's own
  `package.json`. The command below upgrades Sitemaps and installs both peers. Omit each peer
  argument that the app already declares within the supported range.

  ```sh
  pnpm add '@onderwijsin/nuxt-directus-sitemaps@^0.4.0' \
    '@onderwijsin/nuxt-directus-client@>=0.4.0 <1.0.0' '@nuxtjs/sitemap@^8.0.0'
  ```

  Sitemaps requires Nuxt `^4.6.2`. Keep Sitemaps in `nuxt.config.ts`. It registers both peers
  automatically. Existing explicit module entries and settings can stay. If you also upgrade
  Directus Client to 0.14, ensure the app supplies its Vue `^3.5.0` peer.

  Install and register `@onderwijsin/nuxt-directus-config` before Sitemaps only if you use shared
  `directus.config.ts`, including executable mappers or fetchers. Apps that configure collections
  through declarative `directusSitemaps` options can skip that package.

  Run `pnpm exec nuxt prepare`, `pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`. Request
  `/sitemap.xml` or your named sitemap and check that it contains the expected Directus URLs.

- 7289c63: **Breaking compatibility change:** these releases require Nuxt 4.1 or later within Nuxt 4.
  Use the highest minimum among the modules you are upgrading. Keep your existing Nuxt version
  if it meets that minimum.

  | Minimum | Modules                                                                                                        | Command if your app is below the minimum |
  | ------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
  | 4.6.3   | Markdown Renderer, covered in its Comark migration note                                                        | `pnpm add 'nuxt@^4.6.3'`                 |
  | 4.6.2   | Directus Client, Directus Sitemaps, Newsletter Signup, Sentry Config, Theme Customizer, Turnstile, Webmanifest | `pnpm add 'nuxt@^4.6.2'`                 |
  | 4.1.0   | All other upgraded modules                                                                                     | `pnpm add 'nuxt@^4.1.0'`                 |

  Use Node.js 24 or newer and check the requirements of your selected Nuxt version. Nuxt 4.6.2
  and 4.6.3 require Node.js 24.15 or newer on the Node 24 line.

  This Nuxt upgrade requires only a compatible Nuxt installation. Other notes for your module
  cover any changed peers and feature-specific steps. Run `pnpm exec nuxt prepare`,
  `pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`, then exercise the module features
  your app uses.

### Patch Changes

- Updated dependencies [7289c63]
  - @onderwijsin/nuxt-directus-config@0.10.0

## 0.3.10

### Patch Changes

- Updated dependencies [1a73f28]
- Updated dependencies [1a73f28]
  - @onderwijsin/nuxt-directus-client@0.13.0

## 0.3.9

### Patch Changes

- Updated dependencies [0910b57]
- Updated dependencies [0910b57]
- Updated dependencies [0910b57]
- Updated dependencies [0910b57]
  - @onderwijsin/nuxt-directus-client@0.12.0
  - @onderwijsin/nuxt-directus-config@0.9.0

## 0.3.8

### Patch Changes

- Updated dependencies [a369c8a]
- Updated dependencies [e09f2ae]
- Updated dependencies [1673d1c]
- Updated dependencies [1f5e6f5]
- Updated dependencies [20ada0c]
- Updated dependencies [1f5e6f5]
- Updated dependencies [1f5e6f5]
- Updated dependencies [a369c8a]
- Updated dependencies [a369c8a]
- Updated dependencies [a369c8a]
- Updated dependencies [a369c8a]
- Updated dependencies [a369c8a]
- Updated dependencies [e09f2ae]
- Updated dependencies [e09f2ae]
- Updated dependencies [a369c8a]
- Updated dependencies [e09f2ae]
  - @onderwijsin/nuxt-directus-client@0.11.0
  - @onderwijsin/nuxt-directus-config@0.8.0

## 0.3.7

### Patch Changes

- Updated dependencies [4a319e4]
  - @onderwijsin/nuxt-directus-client@0.10.0

## 0.3.6

### Patch Changes

- Updated dependencies [693e00e]
  - @onderwijsin/nuxt-directus-config@0.7.0
  - @onderwijsin/nuxt-directus-client@0.9.0

## 0.3.5

### Patch Changes

- Updated dependencies [40b3122]
  - @onderwijsin/nuxt-directus-client@0.8.0

## 0.3.4

### Patch Changes

- Updated dependencies [8927938]
  - @onderwijsin/nuxt-directus-client@0.7.0
  - @onderwijsin/nuxt-directus-config@0.6.0

## 0.3.3

### Patch Changes

- Updated dependencies [6d438f7]
- Updated dependencies [6d438f7]
  - @onderwijsin/nuxt-directus-client@0.6.0
  - @onderwijsin/nuxt-directus-config@0.5.2

## 0.3.2

### Patch Changes

- 451c582: Raise the supported and validated Node.js baseline to Node.js 24.
- Updated dependencies [de57301]
- Updated dependencies [de57301]
- Updated dependencies [de57301]
- Updated dependencies [1e30fbb]
- Updated dependencies [de57301]
- Updated dependencies [451c582]
  - @onderwijsin/nuxt-directus-config@0.5.0
  - @onderwijsin/nuxt-directus-client@0.5.0
  - @onderwijsin/nuxt-module-utils@0.5.1

## 0.3.1

### Patch Changes

- 979e8f3: Initialize shared Directus configuration before dependent modules when the config module is registered.
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
  - @onderwijsin/nuxt-directus-config@0.4.0
  - @onderwijsin/nuxt-module-utils@0.5.0
  - @onderwijsin/nuxt-directus-client@0.4.1

## 0.3.0

### Minor Changes

- d4460bc: Add configurable bounded pagination and failure handling for built-in Directus collection fetches.

### Patch Changes

- Updated dependencies [d4460bc]
- Updated dependencies [300d504]
- Updated dependencies [300d504]
- Updated dependencies [300d504]
- Updated dependencies [c8350e1]
  - @onderwijsin/nuxt-directus-config@0.3.0
  - @onderwijsin/nuxt-directus-client@0.4.0

## 0.2.0

### Minor Changes

- 91ebdd2: Support standalone data-only sitemap collections with declarative field mapping while preserving executable shared mappers and fetchers.
- 44945f6: Add config-driven Directus sitemap sources with optional response caching and prerendering.

### Patch Changes

- f78b723: Co-locate public module option types with their Zod schemas and preserve runtime domain types in published runtime-owned locations.
- Updated dependencies [44945f6]
- Updated dependencies [44945f6]
- Updated dependencies [91ebdd2]
- Updated dependencies [b7a6f6f]
- Updated dependencies [b7a6f6f]
- Updated dependencies [c5b960c]
- Updated dependencies [b1cd828]
- Updated dependencies [f78b723]
- Updated dependencies [6826e72]
- Updated dependencies [b7a6f6f]
- Updated dependencies [44945f6]
- Updated dependencies [1fbac08]
- Updated dependencies [91ebdd2]
  - @onderwijsin/nuxt-directus-config@0.2.0
  - @onderwijsin/nuxt-directus-client@0.3.0
  - @onderwijsin/nuxt-module-utils@0.4.0

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

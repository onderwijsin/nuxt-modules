# Changelog

## 0.4.2

### Patch Changes

- Updated dependencies [5f12a65]
  - @onderwijsin/nuxt-directus-config@0.12.0

## 0.4.1

### Patch Changes

- Updated dependencies [5368aee]
  - @onderwijsin/nuxt-directus-config@0.11.0

## 0.4.0

### Minor Changes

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

## 0.3.1

### Patch Changes

- Updated dependencies [0910b57]
- Updated dependencies [0910b57]
  - @onderwijsin/nuxt-directus-config@0.9.0

## 0.3.0

### Minor Changes

- a369c8a: Rename the shared Directus instance credential from `staticToken` to `proxyToken` and document its delegated public-proxy permissions.

### Patch Changes

- Updated dependencies [a369c8a]
- Updated dependencies [1673d1c]
- Updated dependencies [1f5e6f5]
- Updated dependencies [a369c8a]
- Updated dependencies [e09f2ae]
- Updated dependencies [a369c8a]
  - @onderwijsin/nuxt-directus-config@0.8.0

## 0.2.3

### Patch Changes

- Updated dependencies [693e00e]
  - @onderwijsin/nuxt-directus-config@0.7.0

## 0.2.2

### Patch Changes

- Updated dependencies [8927938]
  - @onderwijsin/nuxt-directus-config@0.6.0

## 0.2.1

### Patch Changes

- 451c582: Raise the supported and validated Node.js baseline to Node.js 24.
- Updated dependencies [de57301]
- Updated dependencies [1e30fbb]
- Updated dependencies [451c582]
  - @onderwijsin/nuxt-directus-config@0.5.0
  - @onderwijsin/nuxt-module-utils@0.5.1

## 0.2.0

### Minor Changes

- 979e8f3: Add Directus-backed Nuxt prerender route discovery with configurable fetchers and mappers.

### Patch Changes

- 979e8f3: Initialize shared Directus configuration before dependent modules when the config module is registered.
- 979e8f3: Share the typed Directus REST client factory across Directus modules and isolate best-effort
  prerender failures to the collection page that failed.
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
  - @onderwijsin/nuxt-directus-config@0.4.0
  - @onderwijsin/nuxt-module-utils@0.5.0

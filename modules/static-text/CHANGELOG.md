# Changelog

## 0.3.0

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

- 7289c63: The packages supply the dependencies introduced by these fixes. Keep existing application peers
  and module registrations.

  - Redirects supplies its fetch client (`ofetch`), Sentry Config supplies `h3` for diagnostics,
    and Tailwind Breakpoint supplies the `@nuxt/schema` types it uses. You can drop a direct
    dependency added solely to cover one of these missing declarations. Keep it if your app imports it.
  - Sentry Config still needs Vue `^3.5.0` and a compatible `@sentry/nuxt` SDK
    (`^10.69.0` or `^11.14.0`). Keep `@nuxt/ui@^4.0.0` if you use the diagnostics page.
    To run without Nuxt UI, set `sentryConfig.testTools.page: false` in your Nuxt config.
  - Static Text and Theme Customizer use the app's Nuxt aliases. Theme Customizer uses its own
    VueUse Core helpers. Install and register `@vueuse/nuxt` only if your app needs VueUse auto-imports.
  - Loops Renderer uses Nuxt UI for icons and no longer installs the Simple Icons JavaScript
    library. The Markdown Renderer package does not install Shiki for the app. Follow its
    Comark migration note if your app imports the highlighting plugin.

  Run `pnpm exec nuxt prepare`, `pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`, then
  exercise the affected feature in your app.

## 0.2.11

### Patch Changes

- 55ad521: Preserve application dictionary key and placeholder type safety in the published `useText` declaration.

## 0.2.10

### Patch Changes

- 451c582: Raise the supported and validated Node.js baseline to Node.js 24.
- Updated dependencies [1e30fbb]
- Updated dependencies [451c582]
  - @onderwijsin/nuxt-module-utils@0.5.1

## 0.2.9

### Patch Changes

- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
  - @onderwijsin/nuxt-module-utils@0.5.0

## 0.2.8

### Patch Changes

- f78b723: Co-locate public module option types with their Zod schemas and preserve runtime domain types in published runtime-owned locations.
- Updated dependencies [91ebdd2]
  - @onderwijsin/nuxt-module-utils@0.4.0

## 0.2.7

### Patch Changes

- 71fa936: Import module setup utilities from the build subpath of module-utils
- Updated dependencies [8613ce0]
- Updated dependencies [71fa936]
  - @onderwijsin/nuxt-module-utils@0.3.0

## 0.2.6

### Patch Changes

- 438e854: Add shared primitive runtime guards, including `isFunction`, and migrate repeated module-local checks to the new API.
- Updated dependencies [438e854]
- Updated dependencies [132746b]
  - @onderwijsin/nuxt-module-utils@0.2.0

## 0.2.5

### Patch Changes

- 33bc382: Update module utility imports to the published `@onderwijsin/nuxt-module-utils` package.
- Updated dependencies [33bc382]
  - @onderwijsin/nuxt-module-utils@0.1.0

## 0.2.4

### Patch Changes

- ae69b48: Document the `$t` incompatibility with Vue I18n and Nuxt I18n.

## 0.2.3

### Patch Changes

- 70ff6f1: Refactor module option validation to parse complete module-owned Zod schemas directly, with uniform validation error logging and typed validated options.
- 1800ad7: adopt shared module setup pattern
- 8bb6cd7: Added shared module utilities for runtime transpilation, typed object entry conversion, and consistent option validation. Updated consuming modules to use the shared helpers, preserve arbitrary option keys, and remove duplicated setup/validation logic. No public consumer API changes.

## 0.2.2

### Patch Changes

- 018ad25: Fix type template location and prevent type write skip in prepare mode

## 0.2.1

### Patch Changes

- c39e4bc: Finetune prepare and packaging scripts

## 0.2.0

### Minor Changes

- 7890028: Rename the package to `@onderwijsin/nuxt-static-text` and add the publishable Nuxt static-text module with typed dotted-key lookup, deep dictionary support, placeholder interpolation, validated `app/`-relative content paths, tests, and a Nuxt playground.

All notable changes to this package will be documented in this file.

## 0.1.0

- Initial publishable release.

# Changelog

## 0.4.0

### Minor Changes

- 5d3477d: Generate square PNG manifest icons from public Directus assets when `image.provider` is set to
  `"directus"`. This includes the regular, maskable, and shortcut icons.

  Upgrade with `pnpm add @onderwijsin/nuxt-webmanifest@^0.4.0`. Set `image.directus.baseURL` to your
  public asset endpoint, such as `https://cms.example.com/assets`, and use publicly readable
  Directus file IDs in `webmanifest.icons`. Allow custom transformations for those files in Directus.
  To keep local icon files with the Directus provider, list them in `webmanifest.manifest.icons`.
  The module installs `ufo` transitively. Existing IPX and Cloudinary configurations require no
  migration.

  Run `pnpm exec nuxt prepare`, your application's typecheck, and `pnpm exec nuxt build`. Check that
  `app.webmanifest` lists the expected asset URLs and that they return PNGs at the declared sizes.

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

## 0.2.9

### Patch Changes

- 451c582: Raise the supported and validated Node.js baseline to Node.js 24.
- Updated dependencies [1e30fbb]
- Updated dependencies [451c582]
  - @onderwijsin/nuxt-module-utils@0.5.1

## 0.2.8

### Patch Changes

- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
  - @onderwijsin/nuxt-module-utils@0.5.0

## 0.2.7

### Patch Changes

- f78b723: Co-locate public module option types with their Zod schemas and preserve runtime domain types in published runtime-owned locations.
- Updated dependencies [91ebdd2]
  - @onderwijsin/nuxt-module-utils@0.4.0

## 0.2.6

### Patch Changes

- 71fa936: Import module setup utilities from the build subpath of module-utils
- Updated dependencies [8613ce0]
- Updated dependencies [71fa936]
  - @onderwijsin/nuxt-module-utils@0.3.0

## 0.2.5

### Patch Changes

- 438e854: Add shared primitive runtime guards, including `isFunction`, and migrate repeated module-local checks to the new API.
- c19384b: Preserve prefixed deployments in health checks and web manifests, make disabled newsletter signup
  inert, and namespace and harden theme customizer routes, components, palettes, and controls.
- 132746b: Centralize conditional module dependency registration and apply the shared enablement contract
  consistently across the affected modules.
- Updated dependencies [438e854]
- Updated dependencies [132746b]
  - @onderwijsin/nuxt-module-utils@0.2.0

## 0.2.4

### Patch Changes

- 33bc382: Update module utility imports to the published `@onderwijsin/nuxt-module-utils` package.
- Updated dependencies [33bc382]
  - @onderwijsin/nuxt-module-utils@0.1.0

## 0.2.3

### Patch Changes

- ae69b48: Respect Nuxt application base URLs in generated manifest links and defaults.

## 0.2.2

### Patch Changes

- 5c1751f: Harden validation and runtime behavior across modules. Turnstile now requires the expected action,
  draft forms support arrays and dates, generated webmanifest icons honor requested formats, and
  health checks have bounded execution with safe public errors. Theme persistence validates stored
  data, and custom color tokens remain unique after mutations. The newsletter endpoint is rate
  limited through nuxt-api-shield, uses bounded provider requests, treats duplicate subscriptions as
  idempotent, and separates its browser and server runtime exports. Device removes the ineffective
  `refreshOnResize` option.

## 0.2.1

### Patch Changes

- 70ff6f1: Refactor module option validation to parse complete module-owned Zod schemas directly, with uniform validation error logging and typed validated options.
- ec29c96: Update module utils import to runtime dependent namespace
- 8bb6cd7: Added shared module utilities for runtime transpilation, typed object entry conversion, and consistent option validation. Updated consuming modules to use the shared helpers, preserve arbitrary option keys, and remove duplicated setup/validation logic. No public consumer API changes.

## 0.2.0

### Minor Changes

- 83be6ae: Add the publishable webmanifest module with zero-config Site Config and Schema.org metadata,
  Cloudinary/IPX icon generation, explicit icon overrides, development-time manifest links, and Nuxt
  e2e tests.

## 0.1.0

- Initial publishable module migration.

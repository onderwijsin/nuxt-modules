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

- 7289c63: Storage Admin can be registered without Nuxt UI while it is disabled or used for the API only.
  Keep Vue `^3.5.0` installed. For API-only use, add `ui: { enabled: false }` to your existing
  `storageAdmin` options. Keep your existing mount and authentication settings.

  If you use the development page, keep `storageAdmin.enabled` and `storageAdmin.ui.enabled` set
  to `true`. This also applies when you enable the module inline in the Nuxt modules list. Add
  `@nuxt/ui` if the app does not already declare a compatible version:

  ```sh
  pnpm add '@nuxt/ui@^4.0.0'
  ```

  Run `pnpm exec nuxt prepare`, `pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`. In
  development, check the storage API or open the browser page at `/_storage` or its configured path.

## 0.2.6

### Patch Changes

- 0381721: Use application-owned @nuxt/ui, vue peer dependencies to preserve shared runtime identity. Keep exact catalog-pinned development installations and automatic Nuxt module registration.

## 0.2.5

### Patch Changes

- 451c582: Preserve existing consumer and layer runtime-config namespace values during module setup.
- 451c582: Raise the supported and validated Node.js baseline to Node.js 24.
- Updated dependencies [1e30fbb]
- Updated dependencies [451c582]
  - @onderwijsin/nuxt-module-utils@0.5.1

## 0.2.4

### Patch Changes

- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
  - @onderwijsin/nuxt-module-utils@0.5.0

## 0.2.3

### Patch Changes

- f78b723: Co-locate public module option types with their Zod schemas and preserve runtime domain types in published runtime-owned locations.
- Updated dependencies [91ebdd2]
  - @onderwijsin/nuxt-module-utils@0.4.0

## 0.2.2

### Patch Changes

- 71fa936: Import module setup utilities from the build subpath of module-utils
- Updated dependencies [8613ce0]
- Updated dependencies [71fa936]
  - @onderwijsin/nuxt-module-utils@0.3.0

## 0.2.1

### Patch Changes

- 7cb45c8: Share administrator authentication between cache invalidation and storage administration.
- 7e46f91: Synchronize module documentation and consumer skills with the current implementation.
- Updated dependencies [7cb45c8]
  - @onderwijsin/nuxt-module-utils@0.2.1

## 0.2.0

### Minor Changes

- 1b30d81: Add admin-protected CRUD endpoints for explicitly configured Nitro storage mounts, with an opt-in
  development storage browser.

### Patch Changes

- Updated dependencies [438e854]
- Updated dependencies [132746b]
  - @onderwijsin/nuxt-module-utils@0.2.0

## 0.1.0

- Initial release.

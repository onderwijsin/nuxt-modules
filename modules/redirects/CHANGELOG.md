# Changelog

## 0.3.1

### Patch Changes

- 2e62a15: Fix Nuxt's `NUXT_B2007` build warning for the client redirect plugin in both store and API lookup modes. Upgrade the module in place and rerun your production build to verify the warning is gone.
- 2e62a15: Remove the routine start log from the redirects refresh task. Run or schedule the task as usual and check the runtime logs for refresh failures.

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

- 7289c63: Redirects can run client route middleware without Pinia. To use the lookup endpoint for
  client navigation, set `redirects: { store: false, routeMiddleware: true }` in `nuxt.config.ts`.
  Keep Vue `^3.5.0` in the app. You can skip the three Pinia packages if your app and its other
  modules have no use for them.

  The client store stays enabled by default. Keep your compatible Pinia packages if you use it.
  If any are missing, install the ones you need:

  ```sh
  pnpm add '@pinia/nuxt@^1.0.1' 'pinia@^4.0.2' 'pinia-plugin-persistedstate@^4.7.1'
  ```

  Run `pnpm exec nuxt prepare`, `pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`. Navigate
  to an active redirect from within the app. With the store disabled, the lookup goes through
  `/api/_redirects/`.

## 0.2.7

### Patch Changes

- 2baaa95: Compile generated server entrypoints and their dependencies through Nitro in development and production so virtual runtime imports resolve correctly.

  Migration: no application code or configuration changes are required. Upgrade the affected modules
  you use, restart the Nuxt development server, and rebuild and redeploy production applications.
  Existing redirect sources, healthcheck components, metadata routes, and Directus user mappers keep
  their current APIs and configuration.

  If you replaced a Directus-backed redirect source with manual REST requests to avoid
  `ERR_PACKAGE_IMPORT_NOT_DEFINED` for `#imports`, you may switch back to the documented
  `@onderwijsin/nuxt-directus-client/runtime/server` entrypoint after upgrading
  `@onderwijsin/nuxt-redirects`. Keeping the REST source is also supported; removing that workaround
  is optional.

## 0.2.6

### Patch Changes

- 0381721: Transpile the application-owned Pinia runtime through Nuxt so Pinia 4’s Vue compile-time flags are resolved during SSR. Keep server-only Redirects configurations independent of Pinia.
- 0381721: Use application-owned @pinia/nuxt, pinia, pinia-plugin-persistedstate, vue peer dependencies to preserve shared runtime identity. Keep exact catalog-pinned development installations and automatic Nuxt module registration.

## 0.2.5

### Patch Changes

- 775c67e: Ignore malformed internal redirects that only differ from the request by a trailing slash.

## 0.2.4

### Patch Changes

- 451c582: Raise the supported and validated Node.js baseline to Node.js 24.
- 1467a18: Rebuild pattern redirects from registered sources during pattern mutations to preserve canonical precedence.
- 1467a18: Enforce activation and expiration windows during existing redirect lookups.
- Updated dependencies [1e30fbb]
- Updated dependencies [451c582]
  - @onderwijsin/nuxt-module-utils@0.5.1

## 0.2.3

### Patch Changes

- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
- Updated dependencies [979e8f3]
  - @onderwijsin/nuxt-module-utils@0.5.0

## 0.2.2

### Patch Changes

- 6a005f8: Persist the client redirect store in browser localStorage instead of cookies.

## 0.2.1

### Patch Changes

- 473480b: Fix discovery of consumer redirect sources when the Nuxt server directory is customized.
- f78b723: Co-locate public module option types with their Zod schemas and preserve runtime domain types in published runtime-owned locations.
- Updated dependencies [91ebdd2]
  - @onderwijsin/nuxt-module-utils@0.4.0

## 0.2.0

### Minor Changes

- 8613ce0: Add provider-agnostic dynamic redirects with source discovery and Nitro storage indexing. Add a
  Node-only source-discovery helper for generated module registries.
- feefad3: Add opt-in `regexparam`-based dynamic redirect pattern matching.

### Patch Changes

- 71fa936: Import module setup utilities from the build subpath of module-utils
- aab3e76: Route redirect endpoint caches through the configured redirects storage mount and document the
  shared storage behavior.
- Updated dependencies [8613ce0]
- Updated dependencies [71fa936]
  - @onderwijsin/nuxt-module-utils@0.3.0

## 0.1.0

- Initial provider-agnostic redirects module.

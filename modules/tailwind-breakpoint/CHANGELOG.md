# Changelog

## 0.2.0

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

## 0.1.1

### Patch Changes

- 0ed629d: Tailwind Breakpoint now accepts the application's `@vueuse/core` at `^14.0.0 || ^15.0.0`.
  If you use VueUse 14, keep your installed version and upgrade the module to 0.1.1.
  To use VueUse 15, install both in the consuming application:

  ```sh
  pnpm add @onderwijsin/nuxt-tailwind-breakpoint@0.1.1 "@vueuse/core@^15.0.0"
  ```

  Run `pnpm exec nuxt prepare`, `pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`. Resize the
  viewport and confirm the badge follows your configured Tailwind breakpoints.

## 0.1.0

### Minor Changes

- 5450da2: Add a client-only TailwindBreakpoint component that displays the active Tailwind CSS breakpoint using Nuxt UI and VueUse.

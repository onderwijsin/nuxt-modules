---
"@onderwijsin/nuxt-loops-renderer": patch
"@onderwijsin/nuxt-markdown-renderer": patch
"@onderwijsin/nuxt-redirects": patch
"@onderwijsin/nuxt-sentry-config": patch
"@onderwijsin/nuxt-static-text": patch
"@onderwijsin/nuxt-tailwind-breakpoint": patch
"@onderwijsin/nuxt-theme-customizer": patch
---

The packages supply the dependencies introduced by these fixes. Keep existing application peers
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

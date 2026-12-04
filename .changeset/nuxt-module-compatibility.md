---
"@onderwijsin/nuxt-cache": minor
"@onderwijsin/nuxt-device": minor
"@onderwijsin/nuxt-directus-client": minor
"@onderwijsin/nuxt-directus-config": minor
"@onderwijsin/nuxt-directus-prerenderer": minor
"@onderwijsin/nuxt-directus-sitemaps": minor
"@onderwijsin/nuxt-healthcheck": minor
"@onderwijsin/nuxt-loops-renderer": minor
"@onderwijsin/nuxt-markdown-documents": minor
"@onderwijsin/nuxt-newsletter-signup": minor
"@onderwijsin/nuxt-redirects": minor
"@onderwijsin/nuxt-sentry-config": minor
"@onderwijsin/nuxt-simple-rate-limiter": minor
"@onderwijsin/nuxt-static-text": minor
"@onderwijsin/nuxt-storage-admin": minor
"@onderwijsin/nuxt-tailwind-breakpoint": minor
"@onderwijsin/nuxt-theme-customizer": minor
"@onderwijsin/nuxt-turnstile": minor
"@onderwijsin/nuxt-ui-form-extensions": minor
"@onderwijsin/nuxt-webmanifest": minor
---

**Breaking compatibility change:** these releases require Nuxt 4.1 or later within Nuxt 4.
Use the highest minimum among the modules you are upgrading. Keep your existing Nuxt version
if it meets that minimum.

| Minimum | Modules | Command if your app is below the minimum |
| --- | --- | --- |
| 4.6.3 | Markdown Renderer, covered in its Comark migration note | `pnpm add 'nuxt@^4.6.3'` |
| 4.6.2 | Directus Client, Directus Sitemaps, Newsletter Signup, Sentry Config, Theme Customizer, Turnstile, Webmanifest | `pnpm add 'nuxt@^4.6.2'` |
| 4.1.0 | All other upgraded modules | `pnpm add 'nuxt@^4.1.0'` |

Use Node.js 24 or newer and check the requirements of your selected Nuxt version. Nuxt 4.6.2
and 4.6.3 require Node.js 24.15 or newer on the Node 24 line.

This Nuxt upgrade requires only a compatible Nuxt installation. Other notes for your module
cover any changed peers and feature-specific steps. Run `pnpm exec nuxt prepare`,
`pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`, then exercise the module features
your app uses.

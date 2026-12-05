---
"@onderwijsin/nuxt-directus-sitemaps": patch
---

Support `@nuxtjs/sitemap` `^8.0.0 || ^9.2.0` in both the package peer dependency and the Nuxt module
version check. This lets applications on Nuxt SEO 6.1 use their installed Sitemap 9.2 version.

Upgrade Directus Sitemaps and keep your app's compatible Sitemap version. Apps that patched the
Directus Sitemaps version check or overrode its Sitemap peer can remove those workarounds after
upgrading. On Node.js 24, Sitemap 9 requires Node.js 24.15.0 or later. With Sitemap 9, use Robots 7
if the app uses Nuxt Robots and Zod `^4.6.5` if the app supplies Zod as a Sitemap peer.

Run the app's Nuxt prepare, typecheck, and production build. Check that the sitemap index and named
sitemaps contain the expected Directus URLs.

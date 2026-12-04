---
"@onderwijsin/nuxt-directus-sitemaps": minor
---

**Breaking change in 0.4.0:** Directus Sitemaps uses the application's Directus Client and Nuxt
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

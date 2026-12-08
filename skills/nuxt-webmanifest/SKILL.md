---
name: nuxt-webmanifest
description:
  Use when integrating or extending @onderwijsin/nuxt-webmanifest in a Nuxt 4 application. It covers
  zero-config manifest generation, Site Config and Schema.org metadata, and icon providers.
---

# Nuxt Webmanifest

Requires Nuxt `^4.6.2` and Node.js 24 or newer.

Use `@onderwijsin/nuxt-webmanifest` to generate and publish `/app.webmanifest` automatically.

```sh
pnpm add @onderwijsin/nuxt-webmanifest
```

```ts
export default defineNuxtConfig({
  modules: ["@onderwijsin/nuxt-webmanifest"]
});
```

The module registers `@nuxt/image`, `nuxt-site-config`, and `nuxt-schema-org` as module dependencies
while enabled. It installs `ufo` transitively for Directus asset URLs. It derives `name`,
`short_name`, and `categories` from `schemaOrg.identity`, and `name`/`description` from the global
`site` configuration. Multi-tenancy is not supported.

Set icon sources and explicit manifest values under `webmanifest`. Supplying `manifest.icons`
bypasses automatic icon generation. Manifest metadata and collection entries are validated against
the supported W3C shapes during setup:

```ts
export default defineNuxtConfig({
  webmanifest: {
    icons: {
      favicon: "/icons/favicon",
      appIcon: "/icons/app",
      maskableAppIcon: "/icons/maskable"
    },
    manifest: {
      theme_color: "#0f766e",
      icons: [{ src: "/brand-icon.png", sizes: "512x512", type: "image/png" }]
    }
  }
});
```

With `image.provider: "ipx"`, the module emits Nuxt Image IPX URLs. For Cloudinary, it uses
`image.cloudinary.baseURL`. The module never reads environment variables directly.

For Directus, configure the public asset endpoint under `image.directus.baseURL` and pass public
Directus file IDs as icon sources. Enable custom image transformations in Directus for those files.
The module requests square PNGs for regular, maskable, and shortcut icons.

```ts
export default defineNuxtConfig({
  image: {
    provider: "directus",
    directus: { baseURL: "https://cms.example.com/assets" }
  },
  webmanifest: {
    icons: {
      appIcon: "38b428c5-dbf6-49b6-9aa4-e877be09d290",
      maskableAppIcon: "264fb4f1-0526-4efb-8709-ccff5c8c0bb8"
    }
  }
});
```

Set `webmanifest.manifest.icons` to use local files with the Directus provider.

The manifest link, default scope, and default start URL respect Nuxt's `app.baseURL`. For example,
an application mounted at `/portal/` exposes `/portal/app.webmanifest`.

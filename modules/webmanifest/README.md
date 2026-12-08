# @onderwijsin/nuxt-webmanifest

Generate a rich `app.webmanifest` with zero configuration for Nuxt 4 applications.

## Purpose

- Provide a stable web manifest output for production deployments.
- Build manifest values from Site Config and Schema.org identity metadata.
- Generate icons through Nuxt Image's IPX, Cloudinary, or Directus provider.

## Behavior

- Generates in development and production so the manifest link is available while developing.
- Generates the manifest into build templates and exposes it as a public asset.
- Adds `<link rel="manifest">` at Nuxt's configured `app.baseURL` (for example,
  `/portal/app.webmanifest`).
- Explicit `manifest.icons` bypasses automatic icon generation.
- Manifest metadata and collection entries are validated against the supported W3C shapes during
  setup.
- Automatically registers `@nuxt/image`, `nuxt-site-config`, and `nuxt-schema-org` as module
  dependencies while enabled.
- Installs `ufo` transitively for Directus asset URLs.

## Configuration

Install and register the module:

```sh
pnpm add @onderwijsin/nuxt-webmanifest
```

```ts
export default defineNuxtConfig({
  modules: ["@onderwijsin/nuxt-webmanifest"]
});
```

The module uses `site.name`, `site.description`, and `schemaOrg.identity` when available. Icon
sources are module options, never environment variables. Set `webmanifest.manifest` fields and icon
sources in `nuxt.config.ts`:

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

When `image.provider` is `"ipx"`, the module generates `/_ipx`-style manifest URLs. For
`cloudinary`, it uses Nuxt Image's `image.cloudinary.baseURL`.

### Directus icons

Set `image.directus.baseURL` to the public Directus asset endpoint, typically ending in `/assets`.
Use the file IDs of publicly readable images in `webmanifest.icons`. Directus must allow custom
image transformations for those files. The module requests square PNGs for regular, maskable, and
shortcut icons.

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

### Icon fallbacks

If `favicon` or `appIcon` is missing, the other is used as a fallback. If both are missing,
`maskableAppIcon` is used for both. A missing maskable icon only omits maskable entries. Unsupported
providers, an invalid provider base URL, or missing icon sources produce a warning and can prevent
automatic icon generation.

### Manifest scope

When manifest `scope` and `start_url` are not configured explicitly, they are derived from the
application's `app.baseURL`, so subpath deployments remain inside the application mount point.

## Notes

- The module does not support multi-tenant Site Config values; it uses the global `site` config.

## Compatibility

Requires Nuxt `^4.6.2` and Node.js 24 or newer.

Continuous validation uses Node.js 24 and the workspace's pinned Nuxt version.

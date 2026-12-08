---
"@onderwijsin/nuxt-webmanifest": minor
---

Generate square PNG manifest icons from public Directus assets when `image.provider` is set to
`"directus"`. This includes the regular, maskable, and shortcut icons.

Upgrade with `pnpm add @onderwijsin/nuxt-webmanifest@^0.4.0`. Set `image.directus.baseURL` to your
public asset endpoint, such as `https://cms.example.com/assets`, and use publicly readable
Directus file IDs in `webmanifest.icons`. Allow custom transformations for those files in Directus.
To keep local icon files with the Directus provider, list them in `webmanifest.manifest.icons`.
The module installs `ufo` transitively. Existing IPX and Cloudinary configurations require no
migration.

Run `pnpm exec nuxt prepare`, your application's typecheck, and `pnpm exec nuxt build`. Check that
`app.webmanifest` lists the expected asset URLs and that they return PNGs at the declared sizes.

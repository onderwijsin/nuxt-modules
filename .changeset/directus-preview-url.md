---
"@onderwijsin/nuxt-directus-client": minor
---

Import `isDirectusPreviewUrl` from `@onderwijsin/nuxt-directus-client/runtime` to detect the preview
flag before route state is available in app code or Nitro. Pass the URL query string and public
Directus client preview options. The check respects custom preview keys and returns `true` when
preview is enabled and at least one flag value is `true`.

Existing applications need no migration. To adopt the helper, typecheck and build the application,
then verify the caller on an ordinary URL and a URL with the configured preview flag.

---
"@onderwijsin/nuxt-markdown-renderer": patch
---

Restore Nuxt app context when running related-item mappers in server-rendered islands. Mappers that use `useImage()` can now render thumbnails in the initial HTML.

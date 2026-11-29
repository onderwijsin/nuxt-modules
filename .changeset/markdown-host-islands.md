---
"@onderwijsin/nuxt-markdown-renderer": minor
---

Add opt-in static server rendering inside host-owned Nuxt islands. Pass Markdown and initialized
Comark plugins to `<MarkdownRenderer server>` inside a `.server.vue` component. Use `hydrate` with
Nuxt's deep selective hydration to enable interaction for selected top-level MDC components.

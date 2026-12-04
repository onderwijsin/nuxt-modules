---
"@onderwijsin/nuxt-markdown-renderer": minor
---

Markdown Renderer now loads the Nuxt module shipped with `@comark/vue`. Existing applications
must upgrade to Nuxt `^4.6.3` and Vue `^3.5.44` and install matching `@comark/vue` and `comark`
versions in the `^0.10.0` range. Nuxt UI remains an application-owned `^4.0.0` peer.
Nuxt 4.6.3 requires at least Node.js 24.15 on the Node 24 line.

```sh
pnpm add @onderwijsin/nuxt-markdown-renderer@^0.7.0 nuxt@^4.6.3 vue@^3.5.44 @comark/vue@0.10.0 comark@0.10.0
```

Remove `@comark/nuxt` from your dependencies and any explicit entry for it in `nuxt.config.ts`.
Keep `@onderwijsin/nuxt-markdown-renderer` registered. If your application imports
`@comark/nuxt/plugins/shiki`, install `@comark/plugin-shiki@0.10.0` and import `shiki` from
`@comark/plugin-shiki`.

Comark now sanitizes Markdown by default, including removing `data:` URLs from video sources.
If you use custom `Prose*` components, register them globally in Nuxt so Comark can resolve them.

Run `pnpm exec nuxt prepare`, `pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`. Check a page
with Markdown and any code highlighting or server-rendered islands your application uses.

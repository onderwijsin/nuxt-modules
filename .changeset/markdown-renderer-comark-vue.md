---
"@onderwijsin/nuxt-markdown-renderer": minor
---

**Breaking change in 0.7.0:** Markdown Renderer replaces `@comark/nuxt` with `@comark/vue`.
The app must supply matching `@comark/vue` and `comark` versions in the `^0.10.0` range.
Keep existing Nuxt `^4.6.3`, Vue `^3.5.44`, and Nuxt UI `^4.0.0` installations if they
already satisfy those ranges. Nuxt 4.6.3 requires at least Node.js 24.15 on the Node 24 line.

```sh
pnpm add '@onderwijsin/nuxt-markdown-renderer@^0.7.0' '@comark/vue@0.10.0' 'comark@0.10.0'
# Run only for the host packages your app is missing or needs to upgrade.
pnpm add 'nuxt@^4.6.3' 'vue@^3.5.44' '@nuxt/ui@^4.0.0'
```

Remove any `@comark/nuxt` entry from `nuxt.config.ts`. If your app declared it, run
`pnpm remove @comark/nuxt`. Keep `@onderwijsin/nuxt-markdown-renderer` registered. It loads
the new Comark module automatically.

If your app used `@comark/nuxt/plugins/shiki`, run `pnpm add @comark/plugin-shiki@0.10.0` and
use `import shiki from "@comark/plugin-shiki"`. The plugin brings its own `shiki` dependency.
Apps without the highlighting plugin can skip this step.

Comark now sanitizes Markdown by default. Replace any video `data:` source with a hosted media
URL. If you use custom `Prose*` components, register them globally in Nuxt so Comark can resolve
them. For example, rename `app/components/ProseH2.vue` to `app/components/ProseH2.global.vue`.

Run `pnpm exec nuxt prepare`, `pnpm exec nuxt typecheck`, and `pnpm exec nuxt build`. Check a page
with Markdown and any code highlighting or server-rendered islands your application uses.

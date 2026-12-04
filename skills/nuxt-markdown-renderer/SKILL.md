---
name: nuxt-markdown-renderer
description:
  Integrate, configure, extend, or troubleshoot @onderwijsin/nuxt-markdown-renderer in Nuxt 4
  applications. Use for Markdown/MDC rendering, custom renderer components, Directus editor
  metadata, component sets, reference links, and video-source transformations.
---

# Nuxt Markdown Renderer

Use `@onderwijsin/nuxt-markdown-renderer` to render Markdown and MDC with Comark, Nuxt UI Prose,
lazy application components, and metadata for the Directus Markdown editor.

## Start here

1. Inspect the application's Nuxt configuration, main CSS, renderer components, and stored MDC
   before changing integration. Preserve persisted component names, especially `Reference`.
2. Use the setup below, then read the reference that matches the task:
   - [Configuration and rendering](references/configuration-and-rendering.md): every module option,
     renderer prop, server islands, built-in component props, MDC syntax, component sets, plugins,
     and video URLs.
   - [Custom components and editor metadata](references/editor-components.md): component discovery,
     overrides, the complete editor macro API, nested fields, and the Directus endpoint.
   - [Reference links and troubleshooting](references/references-and-troubleshooting.md): the public
     resolver type, persisted reference syntax, disabled behavior, and diagnostic checks.
3. Use public package imports and Nuxt auto-imports in application code. The runtime entrypoint
   `@onderwijsin/nuxt-markdown-renderer/runtime` exports the `ResolveReferencePath`, `RelatedItem`,
   `ItemListItem`, `MapRelatedItem`, and `ResolveRelatedItemPath` types. Keep editor schema calls
   static in renderer SFCs so the compiler can extract them.
4. Check the application's rendered content and, for editor changes, the actual metadata response.
   An editor label does not rename a Markdown node; a component set controls runtime resolution as
   well as editor choices. The CMS-owned `Reference` and `RelatedItemList` nodes always resolve
   regardless of the set and remain excluded from metadata.

All references are bundled with this skill and remain usable when installed outside this repository.

## Install and register

Requires Nuxt `^4.6.3` and Node.js 24.15 or newer on the Node 24 line, or Node.js 26 or newer. Vue
`^3.5.44`, Nuxt UI `^4.0.0`, and `@comark/vue` and `comark` `^0.10.0` are peer dependencies. The
renderer loads the Nuxt module included in `@comark/vue` automatically.

Use the application's Vue runtime and keep `@comark/vue` and `comark` on the same version. Separate
Vue copies can cause missing Prose styles and SSR hydration mismatches.

Comark resolves custom `Prose*` components registered globally in Nuxt. Its default sanitizer
removes `data:` URLs from video sources.

```sh
pnpm add @onderwijsin/nuxt-markdown-renderer @nuxt/ui @comark/vue@0.10.0 comark@0.10.0
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ["@onderwijsin/nuxt-markdown-renderer"],
  css: ["~/assets/css/main.css"]
});
```

```css
/* app/assets/css/main.css */
@import "tailwindcss";
@import "@nuxt/ui";
@import "@onderwijsin/nuxt-markdown-renderer";
```

The module stylesheet makes YouTube and Vimeo player iframes in Markdown fill the content width at
16:9, with corners that follow the Nuxt UI radius. This includes YouTube's privacy-enhanced player.

```vue
<script setup lang="ts">
const content = "# Welcome\n\nRead **Markdown** and MDC in your Nuxt application.";
</script>

<template>
  <MarkdownRenderer :value="content" />
</template>
```

## Render in a server component

Enable `experimental.componentIslands: true` in `nuxt.config.ts`. Use `server` inside a host
`.server.vue` component with one root element.

```vue
<!-- app/components/ArticleIntro.server.vue -->
<template>
  <article>
    <MarkdownRenderer server value="# Welcome" />
  </article>
</template>
```

Render `<ArticleIntro />` from the page. For CMS documents, pass a short document key into the
island and load the Markdown and Comark plugins there. See the full document loader and selective
hydration examples.
[Configuration and rendering](references/configuration-and-rendering.md#static-server-rendering)

## Integration constraints

- Put custom components directly in `app/components/renderer/`, or the configured directory below
  `app/components/`. Nested files are not discovered.
- Use registered Markdown node names in MDC and `componentSets`. `MarkdownItemList` uses its
  component filename. `MarkdownReference` and `MarkdownRelatedItemList` use the CMS-owned node names
  `Reference` and `RelatedItemList`.
- Import `defineEditorComponentSchema` from `#imports` in custom renderer SFCs. Its top-level field
  map is `properties`. Set `properties.<name>.label` to give a prop an editor display label. The
  metadata HTTP response uses `props` keyed by Vue prop names.
- Configure callback file paths inside `referenceConfig` and `relatedItemListConfig`. Both accept
  `linkResolver`; the related-list object also accepts `mapItem`. Each file default-exports a
  function that may return a value or a promise. The removed flat `resolveReferencePath` and
  `relatedItemList` options are rejected. Migrate existing references to
  `referenceConfig.linkResolver`; this breaking change is intentionally a minor release.
- Special editor inputs (`image`, `video`, `url`, `icon`) require inferred string props, including
  nested fields. Icon inputs require a non-empty `collections` array.
- The metadata endpoint is public. `corsOrigin` controls browser access and provides no
  authentication.
- `scopeComponentMeta: true` scopes the application's global metadata parser. Set it to `false` when
  unrelated application components also need extraction.

Component metadata endpoints resolve server metadata in both development and production.

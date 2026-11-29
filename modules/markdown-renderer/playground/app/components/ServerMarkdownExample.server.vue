<script setup lang="ts">
import shiki from "@comark/nuxt/plugins/shiki";
import githubLight from "@shikijs/themes/github-light";
import githubDark from "@shikijs/themes/github-dark";

const plugins = [shiki({ themes: { light: githubLight, dark: githubDark } })];
const markdown = `# Server-rendered Markdown

This document renders inside \`ServerMarkdownExample.server.vue\`.

::MarkdownCallout{title="Static MDC"}
#description
This callout and its **Markdown slot** render on the server.
::

::MarkdownCounter
Click **Increment** to try the hydrated MDC block.
::

## Island configuration

\`\`\`ts
export default defineNuxtConfig({
  experimental: { componentIslands: { selectiveClient: "deep" } }
});
\`\`\`

[See the related item list example](/related-items)
`;
</script>

<template>
  <article>
    <MarkdownRenderer
      server
      :value="markdown"
      component-set="serverDemo"
      :plugins="plugins"
      :hydrate="['MarkdownCounter']"
    />
  </article>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { ComarkPlugin } from "comark";
import { useAppConfig, useNuxtApp, useResponseHeader } from "#app";

import { resolveRendererComponent } from "#markdown-renderer/manifest";

const props = defineProps<{
  /** Markdown or MDC source rendered by Comark. */
  value?: string;
  /** Optional configured component set that constrains custom components. */
  componentSet?: string;
  /** Optional array of plugins to enhance the Markdown rendering. */
  plugins?: ComarkPlugin[];
  /** Render Markdown statically inside a host-owned Nuxt server component. */
  server?: boolean;
  /** Registered block MDC components to hydrate in server mode. */
  hydrate?: string[];
}>();

const config = useAppConfig().markdownRenderer;
if (props.server) {
  if (!import.meta.server || !useNuxtApp().ssrContext?.islandContext) {
    throw new Error(
      "MarkdownRenderer with server enabled must be used inside a Nuxt server component."
    );
  }
  if (props.hydrate?.length && !config.selectiveHydration) {
    throw new Error(
      "MarkdownRenderer hydration requires componentIslands.selectiveClient: 'deep'."
    );
  }
  useResponseHeader("Cache-Control").value = "private, no-store";
}

const islandBody =
  import.meta.server && props.server
    ? (await import("./islands/MarkdownIslandBody.vue")).default
    : undefined;

const componentsManifest = computed(
  () => (name: string) => resolveRendererComponent(name, props.componentSet)
);

const extendedPlugins: ComarkPlugin[] = [];

if (config.videoBaseUrl) {
  const { videoSourcePlugin } = await import("../comark-plugins/video-source");
  extendedPlugins.push(videoSourcePlugin());
}

const lazilyExtendedPlugins = computed<ComarkPlugin[]>(() => [
  ...(props.plugins ?? []),
  ...extendedPlugins
]);
</script>

<template>
  <component
    :is="islandBody"
    v-if="islandBody"
    :value="value"
    :component-set="componentSet"
    :plugins="lazilyExtendedPlugins"
    :hydrate="hydrate"
  />
  <Markdown
    v-else
    :value="value"
    :components-manifest="componentsManifest"
    :plugins="lazilyExtendedPlugins"
  />
</template>

<style lang="postcss">
html.dark .shiki span {
  color: var(--shiki-dark) !important;
  background-color: var(--shiki-dark-bg) !important;
  font-style: var(--shiki-dark-font-style) !important;
  font-weight: var(--shiki-dark-font-weight) !important;
  text-decoration: var(--shiki-dark-text-decoration) !important;
}
</style>

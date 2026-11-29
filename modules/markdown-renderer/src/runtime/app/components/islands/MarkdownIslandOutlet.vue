<script setup lang="ts">
/**
 * @fileoverview
 *
 * Exposes a selected MDC widget to Nuxt's selective hydration compiler through the template's
 * `nuxt-client` marker and forwards the props needed to render the widget.
 */
import MarkdownIslandClient from "./MarkdownIslandClient.vue";

defineProps<{
  tag: string;
  componentSet?: string;
  attributes: Record<string, unknown>;
  slotHtml: Record<string, string>;
}>();
</script>

<template>
  <MarkdownIslandClient nuxt-client v-bind="$props" />
</template>

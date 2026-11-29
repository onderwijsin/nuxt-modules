<script setup lang="ts">
/**
 * @fileoverview
 *
 * Hydrates a selected MDC widget with its Vue props and the slot HTML produced on the server.
 * Static VNodes preserve that HTML as the widget becomes interactive.
 */
import { createStaticVNode } from "vue";
import { resolveRendererComponent } from "#markdown-renderer/manifest";

defineOptions({ inheritAttrs: false });

const props = defineProps<{
  tag: string;
  componentSet?: string;
  attributes: Record<string, unknown>;
  slotHtml: Record<string, string>;
}>();

const component = (await resolveRendererComponent(props.tag, props.componentSet))?.default;
</script>

<template>
  <component :is="component" v-if="component" v-bind="attributes">
    <template v-for="(html, name) in slotHtml" #[name]>
      <component :is="() => createStaticVNode(html, 1)" />
    </template>
  </component>
</template>

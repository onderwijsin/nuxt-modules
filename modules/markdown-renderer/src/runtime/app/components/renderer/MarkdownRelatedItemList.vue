<script setup lang="ts">
import { useNuxtApp } from "#app";
import { computed } from "vue";

import mapItem from "#markdown-renderer/related-item-mapper";
import linkResolver from "#markdown-renderer/related-item-resolver";
import type { RelatedItem } from "../../../shared/types";
import { useMarkdownCallbackData } from "../../composables/use-markdown-callback-data";
import { mapRelatedItems } from "../../utils/map-related-items";
import MarkdownItemList from "./MarkdownItemList.vue";

defineOptions({ inheritAttrs: false });

const props = defineProps<{
  /** Ordered CMS selections with collection-specific source snapshots. */
  items: RelatedItem[];
}>();

const nuxtApp = useNuxtApp();
const relatedItems = useMarkdownCallbackData(
  () =>
    mapRelatedItems(props.items, {
      mapItem: (item) => nuxtApp.runWithContext(() => mapItem(item)),
      linkResolver
    }),
  () => props.items
);
const mappedItems = computed(
  () => relatedItems.value ?? props.items.map(({ label }) => ({ title: label }))
);
</script>

<template>
  <MarkdownItemList :items="mappedItems" />
</template>

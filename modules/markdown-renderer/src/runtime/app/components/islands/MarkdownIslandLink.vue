<script setup lang="ts">
/**
 * @fileoverview
 *
 * Renders styled prose anchors in an island. NuxtLink resolves internal paths and the
 * `data-internal` marker lets Nuxt handle navigation for those anchors.
 */
import { ProseA } from "#components";
import { computed } from "vue";

defineOptions({ inheritAttrs: false });

const props = defineProps<{
  href?: string;
  target?: InstanceType<typeof ProseA>["$props"]["target"];
}>();
const internal = computed(
  () =>
    !!props.href &&
    props.href.startsWith("/") &&
    !props.href.startsWith("//") &&
    (!props.target || props.target === "_self")
);
</script>

<template>
  <NuxtLink v-if="internal" :to="href" custom v-slot="{ href: resolvedHref }">
    <ProseA v-bind="$attrs" :href="resolvedHref ?? undefined" :target="target" data-internal="">
      <slot />
    </ProseA>
  </NuxtLink>
  <ProseA v-else v-bind="$attrs" :href="href" :target="target">
    <slot />
  </ProseA>
</template>

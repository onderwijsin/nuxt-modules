<script setup lang="ts">
import type { LoopsRenderer } from "#components";
import type { LoopsRendererConfig } from "@onderwijsin/nuxt-loops-renderer";

type RendererProps = InstanceType<typeof LoopsRenderer>["$props"];

const ast: RendererProps["data"] = {
  type: "root",
  children: [
    {
      type: "element",
      name: "Paragraph",
      attributes: { textColor: "#ffffff", paddingTop: "16" },
      children: [{ type: "text", value: "Mapped campaign proof" }]
    }
  ]
};
const variables: RendererProps["variables"] = { contact: {}, event: {}, data: {} };
const paletteMapper = createLoopsColorMapper({ color: { "#fefefe": "var(--campaign-text)" } });
const config: LoopsRendererConfig = {
  targetTheme: "light",
  mapColor: (color, context) =>
    context.sourceTheme === "dark" && context.targetTheme === "light"
      ? paletteMapper(color, context)
      : color
};
</script>

<template>
  <article data-loops-island>
    <LoopsRenderer server :data="ast" :variables="variables" :config="config" />
  </article>
</template>

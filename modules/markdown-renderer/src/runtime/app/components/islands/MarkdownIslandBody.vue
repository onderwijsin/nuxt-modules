<script setup lang="ts">
/**
 * @fileoverview
 *
 * Parses Markdown inside the host's Nuxt island and resolves MDC components for the active set.
 * Pre-renders the slots of eligible widgets so their client components can hydrate from HTML.
 */
import { isArray, isString } from "@onderwijsin/nuxt-module-utils/shared";
import { parseMarkdown, type ComarkPlugin, type ElementNode, type Node } from "comark";
import { pascalCase, visit } from "comark/utils";
import { rendererComponentNames, resolveRendererComponent } from "#markdown-renderer/manifest";
import { defineComponent, getCurrentInstance, h, type Component } from "vue";
import { ssrRenderVNode } from "vue/server-renderer";
import MarkdownIslandLink from "./MarkdownIslandLink.vue";
import MarkdownIslandOutlet from "./MarkdownIslandOutlet.vue";

const props = defineProps<{
  value?: string;
  componentSet?: string;
  plugins: ComarkPlugin[];
  hydrate?: string[];
}>();

const document = await parseMarkdown((props.value ?? "").trim(), { plugins: props.plugins });
const components: Record<string, Component> = { ProseA: MarkdownIslandLink };
const requested = new Set<string>();
const nested = new Set<string>();
const roots = new Set(document.nodes);

function isElement(node: Node): node is ElementNode {
  return isArray(node) && node[0] !== null;
}

visit(document, isElement, (node) => {
  // Comark's visitor type does not carry the matcher narrowing into this callback.
  if (!isElement(node)) return;

  // MDC can select a component by node tag or through its `as` attribute.
  for (const tag of [node[0], node[1].as]) {
    if (!isString(tag)) continue;
    requested.add(tag);
    if (!roots.has(node)) nested.add(pascalCase(tag));
  }
});

await Promise.all(
  [...requested].map(async (tag) => {
    const name = pascalCase(tag);
    if (!rendererComponentNames.includes(name)) return;

    const resolved = await resolveRendererComponent(tag, props.componentSet);
    if (!resolved) {
      // Prevent a component cached by Comark for another set from overriding this document's set.
      components[name] = (_, { attrs, slots }) => h(tag, attrs, slots.default?.());
      return;
    }

    // Comark shares one map entry per component name. Keep every occurrence static when a nested
    // use could receive Nuxt's block-level hydration wrapper.
    components[name] =
      props.hydrate?.includes(name) && !nested.has(name)
        ? createIslandWidget(tag)
        : resolved.default;
  })
);

// Use the chunk type accepted by Vue's SSR writer, including nested buffers and async chunks.
type SSRBufferItem = Parameters<Parameters<typeof ssrRenderVNode>[0]>[0];

async function readSlotHtml(item: SSRBufferItem): Promise<string> {
  if (isString(item)) return item;
  return (await Promise.all((await item).map(readSlotHtml))).join("");
}

// Pass slot HTML across the hydration boundary as serializable props.
function createIslandWidget(tag: string) {
  const { componentSet } = props;
  return defineComponent({
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      const parent = getCurrentInstance();
      if (!parent) throw new Error("Markdown island slots require a Vue component instance.");

      return () => {
        // Evaluate slots during render. The child setup waits for any async slot components.
        const renderedSlots = Promise.all(
          Object.entries(slots).map(async ([name, slot]) => {
            const buffer: SSRBufferItem[] = [];
            // Render in the current Nuxt context. The span gives the client's static VNode
            // one DOM root to claim during hydration.
            ssrRenderVNode(
              (item) => buffer.push(item),
              h("span", { style: "display:contents" }, slot?.()),
              parent
            );
            return [name, (await Promise.all(buffer.map(readSlotHtml))).join("")];
          })
        );

        const Widget = defineComponent(async () => {
          const slotHtml = Object.fromEntries(await renderedSlots);
          return () => h(MarkdownIslandOutlet, { tag, componentSet, attributes: attrs, slotHtml });
        });
        return h(Widget);
      };
    }
  });
}
</script>

<template>
  <MarkdownDocument :value="document" :components="components" />
</template>

<script setup lang="ts">
import { createLoopsColorMapper, useCookie } from "#imports";
import type { LoopsLmxAst, LoopsLmxVariables } from "@onderwijsin/loops-core";

const props = defineProps<{ campaignId: string }>();
const session = useCookie("preview-session").value;
const firstName = session === "second" ? "Grace" : "Ada";
const variables: LoopsLmxVariables = {
  contact: { firstName, internal: `unused-preview-${firstName}` },
  event: {},
  data: {}
};
const campaign: LoopsLmxAst = {
  type: "root",
  children: [
    {
      type: "element",
      name: "H1",
      attributes: { textColor: "#123456", paddingTop: "16" },
      children: [{ type: "text", value: "Welcome {contact.firstName}" }]
    },
    {
      type: "element",
      name: "Button",
      attributes: { href: "https://example.com/campaigns" },
      children: [{ type: "text", value: "Browse campaigns" }]
    },
    {
      type: "element",
      name: "Button",
      attributes: { href: "javascript:alert(1)" },
      children: [{ type: "text", value: "Unsafe destination" }]
    },
    {
      type: "element",
      name: "Section",
      attributes: { if: "{contact.firstName}", ifOperation: "equal", ifValue: "Ada" },
      children: [
        {
          type: "element",
          name: "Paragraph",
          attributes: {},
          children: [{ type: "text", value: "Conditional preview" }]
        }
      ]
    },
    {
      type: "element",
      name: "Paragraph",
      attributes: {},
      children: [{ type: "text", value: "Large campaign ".repeat(6_000) + "Campaign end" }]
    }
  ]
};
const invalid = { ...campaign, unexpected: true };
const data = props.campaignId === "invalid" ? invalid : campaign;
const mapColor = createLoopsColorMapper({ color: { "#123456": "var(--preview-text)" } });
</script>

<template>
  <article>
    <LoopsRenderer server :data="data" :variables="variables" :config="{ mapColor }" />
  </article>
</template>

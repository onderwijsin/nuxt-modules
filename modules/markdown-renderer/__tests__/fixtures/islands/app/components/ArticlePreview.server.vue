<script setup lang="ts">
import { useCookie } from "#app";
import plugins from "../markdown-plugins";

const props = defineProps<{ documentKey: "article" | "long" }>();
const viewer = useCookie("markdown-viewer").value === "second" ? "Second" : "First";
const longContent = `# ${viewer} document\n\n${"Long document ".repeat(7000)}End of long document`;
const body = `# Island heading

PLUGIN_PROOF. [Visit target](/target) [External](https://example.com).

::MarkdownCounter
**Default slot proof**

#note
Named slot proof
::

::MarkdownCallout{title="Static callout"}
::

::MarkdownExcluded
::

:Reference{collection="pages" item="7" label="Reference proof"}

:Reference{collection="pages" item="unavailable" label="Unlinked reference"}

::RelatedItemList
---
items:
  - collection: projects
    item: 17
    label: Project with a gallery
    data:
      images: [42]
  - collection: pages
    item: 8
    label: Unlinked related page
---
::

:video{src="clip.mp4" controls preload="none"}

\`\`\`js
const example = 42;
\`\`\``;
</script>

<template>
  <article>
    <MarkdownRenderer
      server
      :value="props.documentKey === 'long' ? longContent : body"
      component-set="base"
      :plugins="plugins"
      :hydrate="['MarkdownCounter']"
    />
  </article>
</template>

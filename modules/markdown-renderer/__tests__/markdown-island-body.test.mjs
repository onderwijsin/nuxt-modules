import { MarkdownDocument } from "@comark/vue";
import { describe, expect, it, vi } from "vitest";
import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";

import MarkdownIslandBody from "../src/runtime/app/components/islands/MarkdownIslandBody.vue";

vi.mock("#components", () => ({ ProseA: "a" }));
vi.mock("#markdown-renderer/manifest", () => ({
  rendererComponentNames: ["MarkdownCounter"],
  resolveRendererComponent: () =>
    import("./fixtures/islands/app/components/renderer/MarkdownCounter.vue")
}));

describe("Markdown island slots", () => {
  it("renders default and named widget slots without Vue slot warnings", async () => {
    const app = createSSRApp(MarkdownIslandBody, {
      value: "::MarkdownCounter\n**Default slot**\n#note\nNamed slot\n::",
      plugins: [],
      hydrate: ["MarkdownCounter"]
    });
    const warn = vi.fn();
    app.config.warnHandler = warn;
    app.component("MarkdownDocument", MarkdownDocument);

    const html = await renderToString(app);

    expect(html).toContain("<strong>Default slot</strong>");
    expect(html).toContain("Named slot");
    expect(warn.mock.calls.map(([message]) => message).join("\n")).not.toContain(
      "invoked outside of the render function"
    );
  });
});

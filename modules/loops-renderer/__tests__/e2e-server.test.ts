import { describe, expect, it } from "vitest";
import { fetch, setupFixture } from "../../../packages/test-utils/src";
import { readRendererBundles } from "./helpers/bundles";

describe("server-only Loops preview", async () => {
  await setupFixture(import.meta.url, "server", { dev: false });

  it("renders large, personalized campaigns in private SSR responses", async () => {
    const [first, second] = await Promise.all([
      fetch("/preview/newsletter"),
      fetch("/preview/newsletter", { headers: { cookie: "preview-session=second" } })
    ]);
    expect(first.headers.get("Cache-Control")).toBe("private, no-store");
    expect(second.headers.get("Cache-Control")).toBe("private, no-store");
    const [firstHtml, secondHtml] = await Promise.all([first.text(), second.text()]);

    expect(firstHtml).toContain("Welcome Ada");
    expect(firstHtml).toContain("Conditional preview");
    const markup = firstHtml.replaceAll(/<!--.*?-->/gu, "");
    expect(
      /<a[^>]*href="https:\/\/example\.com\/campaigns"[^>]*>Browse campaigns<\/a>/u.test(markup)
    ).toBe(true);
    expect(firstHtml).toContain("color:var(--preview-text)");
    expect(firstHtml).toContain("padding-top:16px");
    expect(firstHtml).toContain("Campaign end");
    expect(firstHtml).not.toContain("javascript:alert");
    expect(firstHtml).not.toContain("unused-preview-Ada");
    expect(secondHtml).toContain("Welcome Grace");
    expect(secondHtml).not.toContain("Welcome Ada");
    expect(secondHtml).not.toContain("Conditional preview");
  });

  it("omits invalid ASTs from the rendered page", async () => {
    const response = await fetch("/preview/invalid");
    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain("Campaign end");
  });

  it("keeps the renderer and AST validation in the server build", () => {
    const [client, server] = readRendererBundles();
    for (const marker of ["campaign-renderer", "dynamicSrc", "safeParse"]) {
      expect(server.includes(marker), marker).toBe(true);
      expect(client.includes(marker), marker).toBe(false);
    }
  });
});

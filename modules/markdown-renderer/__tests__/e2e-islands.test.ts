import { describe, expect, it } from "vitest";
import { fetch, setupFixture } from "../../../packages/test-utils/src";

describe("MarkdownRenderer in a host-owned island", async () => {
  await setupFixture(import.meta.url, "islands", { dev: false });

  it("renders Markdown, component sets, links, references and plugins in production SSR", async () => {
    const response = await fetch("/article");
    expect(response.status).toBe(200);
    const html = await response.text();
    const body = html.split('<script type="application/json"')[0] ?? "";

    for (const marker of [
      "Island heading",
      "markdown-island-prose",
      "Server plugin proof",
      "Static callout",
      "Count 0",
      "Default slot proof",
      "Named slot proof",
      'href="/target?ref=7"',
      'src="https://media.example.com/clip.mp4"',
      "shiki-themes"
    ]) {
      expect(body.includes(marker), marker).toBe(true);
    }
    expect(body).not.toContain("Excluded component rendered");
    expect(body).toMatch(/<a[^>]+href="\/target"[^>]+data-internal/u);
    expect(body.match(/data-island-component=/gu)).toHaveLength(1);
  });

  it("loads long documents independently for each viewer", async () => {
    const [first, second] = await Promise.all([
      fetch("/document"),
      fetch("/document", { headers: { cookie: "markdown-viewer=second" } })
    ]);
    const [firstHtml, secondHtml] = await Promise.all([first.text(), second.text()]);

    expect(first.headers.get("Cache-Control")).toBe("private, no-store");
    expect(second.headers.get("Cache-Control")).toBe("private, no-store");
    expect(firstHtml.includes("First document")).toBe(true);
    expect(secondHtml.includes("Second document")).toBe(true);
    expect(secondHtml.includes("First document")).toBe(false);
    expect(firstHtml.includes("End of long document")).toBe(true);
    expect(secondHtml.includes("End of long document")).toBe(true);
  });
});

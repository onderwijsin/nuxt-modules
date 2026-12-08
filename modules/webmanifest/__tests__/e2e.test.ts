import { describe, expect, it } from "vitest";
import { $fetch, setupFixture } from "../../../packages/test-utils/src";
import type { WebManifest } from "../src/config/options.schema";

describe("webmanifest module", async () => {
  await setupFixture(import.meta.url);

  it("serves the manifest with generated Directus icons and links it from the document head", async () => {
    const manifest = await $fetch<WebManifest>("/app.webmanifest");
    expect(manifest.name).toBe("Fixture app");
    expect(manifest.description).toBe("A fixture application");
    expect(manifest.icons).toContainEqual({
      src: "http://localhost:8055/assets/38b428c5-dbf6-49b6-9aa4-e877be09d290?width=192&height=192&format=png&fit=cover",
      sizes: "192x192",
      type: "image/png",
      purpose: "any"
    });

    const html = await $fetch<string>("/");
    expect(html).toContain('<link rel="manifest" href="/app.webmanifest">');
  });
});

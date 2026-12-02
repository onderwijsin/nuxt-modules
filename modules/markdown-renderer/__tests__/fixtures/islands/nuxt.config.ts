import markdownRenderer from "../../../src/module";

export default defineNuxtConfig({
  modules: [markdownRenderer],
  experimental: { componentIslands: { selectiveClient: "deep" } },
  appConfig: { ui: { prose: { p: { base: "markdown-island-prose" } } } },
  routeRules: {
    "/document": {
      cache: false,
      prerender: false,
      headers: { "Cache-Control": "private, no-store" }
    },
    "/__nuxt_island/**": { cache: false, prerender: false }
  },
  markdownRenderer: {
    componentSets: { base: ["MarkdownCounter", "MarkdownCallout"] },
    referenceConfig: { linkResolver: "~/resolve-reference" },
    relatedItemListConfig: {
      mapItem: "~/map-related-item",
      linkResolver: "~/resolve-related-item"
    },
    videoBaseUrl: "https://media.example.com/"
  }
});

import loopsRenderer from "../../../src/module";

export default defineNuxtConfig({
  modules: [loopsRenderer],
  experimental: { componentIslands: true },
  routeRules: {
    "/preview/**": {
      cache: false,
      prerender: false,
      headers: { "Cache-Control": "private, no-store" }
    },
    "/__nuxt_island/**": { cache: false, prerender: false }
  }
});

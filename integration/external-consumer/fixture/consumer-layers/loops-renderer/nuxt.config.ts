export default defineNuxtConfig({
  modules: ["@onderwijsin/nuxt-loops-renderer"],
  experimental: { componentIslands: true },
  loopsRenderer: { sourceTheme: "dark", colorMapping: { approximation: true } }
});

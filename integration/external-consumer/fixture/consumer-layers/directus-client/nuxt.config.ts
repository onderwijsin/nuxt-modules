const checkDirectusImages = process.env.DIRECTUS_EXTERNAL_IMAGE_ASSETS === "true";

export default defineNuxtConfig({
  // Keep the shared config module before the client module so executable mapper config is
  // available while the client registers its server runtime.
  modules: [
    ...(checkDirectusImages ? ["@nuxt/image"] : []),
    "@onderwijsin/nuxt-directus-config",
    "@onderwijsin/nuxt-directus-client"
  ],
  ...(checkDirectusImages
    ? {
        image: { provider: "directus", directus: { baseURL: "https://assets.example.test/assets" } }
      }
    : {}),
  nitro: {
    storage: {
      "directus-auth-refresh": { driver: "memory" }
    }
  },
  directusClient: {
    enabled: process.env.DIRECTUS_EXTERNAL_DISABLED !== "true",
    instance: { baseUrl: "http://127.0.0.1:1" },
    client: {
      preview: { enabled: true },
      auth: {
        enabled: true,
        sessionSecret: "external-consumer-directus-session-secret-32-chars",
        cookie: { secure: false }
      },
      assets: {
        enabled: true,
        path: process.env.DIRECTUS_EXTERNAL_ASSET_PATH,
        url: process.env.DIRECTUS_EXTERNAL_ASSET_URL,
        publicOnly: !checkDirectusImages,
        cache: { enabled: true, storage: "directus-assets", maxAge: 60 }
      }
    }
  }
});

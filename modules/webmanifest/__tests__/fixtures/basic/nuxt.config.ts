import webmanifestModule from "../../../src/module";

export default defineNuxtConfig({
  modules: [webmanifestModule],
  image: {
    provider: "directus",
    directus: { baseURL: "http://localhost:8055/assets" }
  },
  site: {
    url: "https://fixture.example",
    name: "Fixture site",
    description: "A fixture application"
  },
  schemaOrg: {
    identity: {
      name: "Fixture app",
      alternateName: "FA"
    }
  },
  webmanifest: {
    icons: { appIcon: "38b428c5-dbf6-49b6-9aa4-e877be09d290" }
  }
} as never);

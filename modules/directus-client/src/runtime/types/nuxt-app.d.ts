import type { DirectusSchemaClient } from "../client/server/create-client";

declare module "#app" {
  interface NuxtApp {
    $directus: DirectusSchemaClient;
  }
}

declare module "nuxt/app" {
  interface NuxtApp {
    $directus: DirectusSchemaClient;
  }
}

export {};

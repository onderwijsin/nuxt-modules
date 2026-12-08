import type { DirectusAuthHooks } from "../auth/app/use-directus-auth";

declare module "#app" {
  interface RuntimeNuxtHooks extends DirectusAuthHooks {}
}

declare module "nuxt/app" {
  interface RuntimeNuxtHooks extends DirectusAuthHooks {}
}

import { isDirectusPreviewUrl } from "@onderwijsin/nuxt-directus-client/runtime";

export default defineEventHandler((event) => ({
  layer: "directus-client",
  isPreview: isDirectusPreviewUrl(
    getRequestURL(event).search,
    useRuntimeConfig(event).public.directusClient?.preview
  )
}));

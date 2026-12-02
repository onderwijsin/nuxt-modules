<script setup lang="ts">
import { isDirectusPreviewUrl } from "@onderwijsin/nuxt-directus-client/runtime";

const layerName = "directus-client";
const { search } = useRequestURL();
const isPreview = isDirectusPreviewUrl(search, useRuntimeConfig().public.directusClient?.preview);
const { data } = await useFetch(`/api/sanity/directus-client${search}`);
</script>

<template>
  <p :data-sanity="layerName" :data-directus-preview="isPreview">{{ data }}</p>
</template>

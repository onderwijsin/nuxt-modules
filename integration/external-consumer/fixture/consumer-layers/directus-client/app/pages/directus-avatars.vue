<script setup lang="ts">
const { user } = useDirectusUser();
const assetPath = useRuntimeConfig().public.directusClient.assets.path;
const avatarSrc = computed(() =>
  user.value?.avatarId ? `${assetPath}/${encodeURIComponent(user.value.avatarId)}` : undefined
);
</script>

<template>
  <UApp>
    <UAvatar :as="{ img: 'img' }" :src="avatarSrc" alt="Protected avatar" />
    <UAvatar src="public-avatar" alt="Public avatar" />
  </UApp>
</template>

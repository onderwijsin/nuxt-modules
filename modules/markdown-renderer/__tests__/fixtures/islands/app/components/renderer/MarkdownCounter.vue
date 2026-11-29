<script setup lang="ts">
import { ref } from "vue";

const count = ref(0);
</script>

<template>
  <div>
    <button type="button" @click="count++">Count {{ count }}</button>
    <slot />
    <slot name="note" />
  </div>
</template>

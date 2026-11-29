<script setup lang="ts">
import { ref } from "vue";

const count = ref(0);
</script>

<template>
  <div class="my-5 space-y-3 rounded-lg border border-default p-4">
    <slot />
    <div class="flex flex-wrap items-center gap-3">
      <UButton type="button" @click="count++">Increment</UButton>
      <output aria-live="polite" class="tabular-nums text-muted">Count {{ count }}</output>
    </div>
  </div>
</template>

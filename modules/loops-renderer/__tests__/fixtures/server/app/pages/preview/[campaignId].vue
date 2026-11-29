<script setup lang="ts">
import { useRoute } from "#imports";

const campaignId = useRoute().params.campaignId?.toString() ?? "";
</script>

<template>
  <CampaignPreview :campaign-id="campaignId" />
</template>

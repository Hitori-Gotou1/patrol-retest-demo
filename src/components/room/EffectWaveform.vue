<script setup>
defineProps({ enabled: Boolean });
</script>

<template>
  <svg viewBox="0 0 118 26" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <path v-if="enabled" d="M0 13h32l12-10 14 20 14-20 13 10h33" stroke="currentColor" stroke-width="2"/>
    <path v-else d="M0 13h110m-9-5 9 5-9 5" stroke="currentColor" stroke-width="2"/>
  </svg>
</template>

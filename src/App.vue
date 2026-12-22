<script setup>
import { computed, defineAsyncComponent } from 'vue';
import PageTransition from './components/motion/PageTransition.vue';
import AppRecovery from './components/AppRecovery.vue';
import { useRoute } from 'vue-router';
import { songForCard, songForNote } from './services/listeningNavigation.js';
const route = useRoute();
const studio = computed(() => route.path === '/studio');
const songNavigation = computed(() => Boolean(songForCard(route) || songForNote(route)));
import SiteNavigation from './components/SiteNavigation.vue';
const DraftConflictNotice = defineAsyncComponent(() => import('./components/tools/DraftConflictNotice.vue'));
const RoomCompanion = defineAsyncComponent(() => import('./components/RoomCompanion.vue'));
</script>
<template><SiteNavigation v-if="!studio" /><AppRecovery><RouterView v-slot="{ Component }"><PageTransition :instant="songNavigation || studio"><component :is="Component" :key="route.matched[0]?.path" /></PageTransition></RouterView></AppRecovery><RoomCompanion v-if="!studio" /><DraftConflictNotice v-if="!studio" /></template>

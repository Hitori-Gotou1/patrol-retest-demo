<script setup>
import { aftershowSceneDescriptions, defaultTrainPoster } from '../../../room/aftershow.js';
import AftershowPoster from './AftershowPoster.vue';
import AftershowStageArt from './AftershowStageArt.vue';

defineProps({ memento: { type: Object, required: true }, decorative: Boolean });
</script>

<template>
  <AftershowStageArt v-if="memento.kind === 'storyboard'" :view="memento.view" :beat="memento.beat" embedded
    :aria-hidden="decorative || undefined" :aria-label="aftershowSceneDescriptions[memento.view][memento.beat - 1]" />
  <AftershowPoster v-else :poster="memento.kind === 'printed' ? memento.poster : defaultTrainPoster"
    :aria-hidden="decorative || undefined" />
</template>

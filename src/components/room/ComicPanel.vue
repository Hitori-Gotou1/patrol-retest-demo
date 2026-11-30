<script setup>
import { computed } from 'vue';
import ComicDialogue from './ComicDialogue.vue';
import { cast } from '../../data/playroom.js';
import { comicScenes } from '../../room/creativeTools.js';
import { layoutSvgLabel, svgLabelFont } from '../../room/svgLabel.js';

const props = defineProps({
  panel: { type: Object, required: true },
  number: { type: Number, required: true },
  editable: Boolean,
  selectedKey: String
});
const emit = defineEmits(['character-down', 'character-key']);
const scene = computed(() => comicScenes.find(item => item.id === props.panel.scene));
const person = id => cast.find(member => member.id === id);
const asset = path => import.meta.env.BASE_URL + path;
const captionInset = 15;
const captionLineHeight = 23;
const caption = computed(() => {
  const label = layoutSvgLabel(props.number + ' / ' + props.panel.caption, 600 - 2 * captionInset, 20);
  return { ...label, height: 36 + (label.lines.length - 1) * captionLineHeight };
});
</script>

<template>
  <svg width="600" height="360" viewBox="0 0 600 360" overflow="hidden">
    <rect width="600" height="360" :fill="scene.background"/>
    <path v-if="panel.scene === 'street'" d="M0 220V120H130V80H280V170H400V100H600V360H0Z" fill="#a2b9b0"/>
    <path v-if="panel.scene === 'stage'" d="M0 45Q150 130 300 45Q450 130 600 45V0H0Z" fill="#755770"/>
    <rect y="285" width="600" height="75" :fill="scene.floor"/>
    <g v-for="item in panel.objects" :key="item.key"
      :class="{ 'comic-character': editable }" :role="editable ? 'button' : undefined" :tabindex="editable ? 0 : undefined"
      :aria-label="editable ? person(item.id).name + '，可拖动或方向键移动' : undefined"
      :transform="'translate(' + item.x + ',' + item.y + ') scale(' + item.scale + ')'"
      @pointerdown="emit('character-down', $event, item)" @keydown="emit('character-key', $event, item)">
      <image :href="asset(person(item.id).image)" x="-53" y="-130" width="106" height="145"/>
      <rect v-if="editable && selectedKey === item.key" data-editor-only x="-55" y="-132" width="110" height="150"
        fill="none" stroke="#9c638e" stroke-dasharray="6 5" stroke-width="3"/>
    </g>
    <ComicDialogue :panel="panel" :caption-height="caption.height"/>
    <g class="comic-caption" pointer-events="none">
      <rect width="600" :height="caption.height" fill="#f2e5d8" opacity=".95"/>
      <text :x="captionInset" fill="#705267" :font-family="svgLabelFont" :font-size="caption.fontSize">
        <tspan v-for="(line, row) in caption.lines" :key="row" :x="captionInset" :y="25 + row * captionLineHeight">{{ line }}</tspan>
      </text>
    </g>
    <rect x="1" y="1" width="598" height="358" fill="none" stroke="#82647a" stroke-width="2" pointer-events="none"/>
  </svg>
</template>

<style scoped>
.comic-character { cursor:grab; touch-action:none; }
.comic-character:focus-visible { outline:3px solid #713957; outline-offset:4px; }
</style>

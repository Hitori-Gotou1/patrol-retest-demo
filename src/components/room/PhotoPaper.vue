<script setup>
import { computed, ref, useId } from 'vue';
import { layoutPhotoCaption } from '../../room/svgLabel.js';
import PhotoSet from './PhotoSet.vue';
import { cast, stickers, photoCaptionFonts, photoThemes } from '../../data/playroom.js';

const props = defineProps({
  photo: { type: Object, required: true },
  editor: Object,
  label: { type: String, required: true },
});
const svg = ref(null);
defineExpose({ svg });

const windowId = `${useId()}-photo-window`;
const theme = computed(() => photoThemes.find(entry => entry.id === props.photo.theme));
const font = computed(() => photoCaptionFonts.find(entry => entry.id === props.photo.captionFont) || photoCaptionFonts[0]);
const caption = computed(() => layoutPhotoCaption(props.photo.caption,font.value.family));
const artwork = computed(() => props.photo.objects.map(item => ({
  item,
  person: cast.find(entry => entry.id === item.id),
  sticker: stickers.find(entry => entry.id === item.id),
})));
const asset = path => `${import.meta.env.BASE_URL}${path}`;

function select(item) {
  if (props.editor) props.editor.selectedKey.value = item.key;
}
</script>

<template>
  <svg ref="svg" viewBox="0 0 720 900" :role="editor ? 'group' : 'img'" :aria-label="label"
    @pointermove="editor?.move($event)" @pointerup="editor?.up($event)" @pointercancel="editor?.up($event)">
    <defs><clipPath :id="windowId"><rect x="32" y="108" width="656" height="650" rx="13"/></clipPath></defs>
    <rect width="720" height="900" :fill="theme.paper"/>
    <rect x="14" y="14" width="692" height="872" fill="none" :stroke="theme.ink" stroke-width="2"/>
    <text x="42" y="58" :fill="theme.ink" font-family="monospace" font-size="13" letter-spacing="3">HITORI ROOM / PHOTO CLUB</text>
    <text x="675" y="58" text-anchor="end" :fill="theme.ink" font-family="monospace" font-size="13">{{ theme.label }}</text>
    <g :clip-path="`url(#${windowId})`">
      <PhotoSet :theme="photo.theme"/>
      <g v-for="{ item, person, sticker } in artwork" :key="item.key"
        :transform="`translate(${item.x},${item.y}) rotate(${item.rotation})`"
        :role="editor ? 'button' : undefined" :tabindex="editor ? 0 : undefined"
        :aria-label="editor ? `移动${person?.name || sticker.name}` : undefined"
        :aria-pressed="editor && editor.selectedKey.value === item.key"
        @pointerdown="editor?.down($event, item)" @keydown="editor?.key($event, item)" @focus="select(item)">
        <rect v-if="editor" :x="-item.size/2" :y="-item.size/2" :width="item.size" :height="item.size" fill="transparent"/>
        <image v-if="person" :href="asset(person.image)" :x="-item.size/2" :y="-item.size/2" :width="item.size" :height="item.size"
          preserveAspectRatio="xMidYMid meet" pointer-events="none"/>
        <text v-else x="0" y="0" text-anchor="middle" dominant-baseline="middle" :fill="sticker.color"
          :font-size="item.size * (sticker.text.length > 4 ? .2 : sticker.text.length > 1 ? .32 : .8)"
          font-family="sans-serif" font-weight="800" pointer-events="none">{{ sticker.text }}</text>
        <rect v-if="editor" v-show="editor.selectedKey.value === item.key" data-editor-only class="play-selected"
          :x="-item.size/2" :y="-item.size/2" :width="item.size" :height="item.size"/>
      </g>
    </g>
    <text class="print-caption" :key="font.id" text-anchor="middle" :fill="theme.ink"
      :font-size="caption.fontSize" :font-family="font.family" font-weight="600">
      <tspan v-for="(line,i) in caption.lines" :key="i" x="360" :y="caption.lines.length===1 ? 813 : 798+i*39">{{ line }}</tspan>
    </text>
    <text x="360" :y="caption.lines.length===1 ? 857 : 871" :fill="theme.ink" font-size="11" letter-spacing="3" font-family="monospace">FOUR COLORS, ONE LITTLE MEMORY.</text>
    <g :fill="theme.accent"><circle v-for="i in 4" :key="i" :cx="326+i*14" cy="82" r="3"/></g>
  </svg>
</template>

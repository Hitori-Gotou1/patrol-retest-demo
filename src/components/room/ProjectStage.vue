<script setup>
import { computed, ref, useId } from 'vue';
import { assetUrl } from '../../data/site.js';
import { cast } from '../../data/playroom.js';
import { layoutSvgLabel, svgLabelFont } from '../../room/svgLabel.js';

const props = defineProps({ project: Object, lights: Array, label: String, showTitle: { type: Boolean, default: true } });
const title = computed(() => layoutSvgLabel(props.project.name, 900 - 2 * 36, 24));
const lightId = useId();
const element = ref(null);
defineExpose({ element });
</script>

<template>
  <svg ref="element" viewBox="0 0 900 520" role="img" :aria-label="label">
    <defs>
      <linearGradient v-for="(light, i) in lights" :id="`${lightId}-${i}`" :key="i" x2="0" y2="1">
        <stop :stop-color="light.color" stop-opacity=".65" />
        <stop offset="1" :stop-color="light.color" stop-opacity=".06" />
      </linearGradient>
    </defs>
    <rect width="900" height="520" fill="#292334" />
    <image v-if="project.backdrop" data-stage-slot="backdrop" :href="project.backdrop" width="900" height="450" preserveAspectRatio="xMidYMid slice" opacity=".65" />
    <path d="M0 55Q150 150 300 55Q450 150 600 55Q750 150 900 55V0H0Z" fill="#59415c" />
    <rect y="430" width="900" height="90" fill="#654c64" />
    <g v-for="(light, i) in lights" :key="i" :opacity="light.intensity">
      <path :d="`M${150 + i * 300} 35L${light.x - 160} 445L${light.x + 160} 445Z`" :fill="`url(#${lightId}-${i})`" />
      <ellipse :cx="light.x" cy="435" rx="155" ry="20" :fill="light.color" opacity=".5" />
    </g>
    <image v-if="project.poster" data-stage-slot="poster" :href="project.poster" x="28" y="170" width="130" height="175" preserveAspectRatio="xMidYMid meet" />
    <image v-for="(member, i) in cast" :key="member.id" :href="assetUrl(member.image)" :x="190 + i * 155" y="260" width="110" height="175" />
    <text v-if="showTitle" x="450" :y="title.lines.length === 1 ? 485 : 468" text-anchor="middle" fill="#f4dfe7" :font-family="svgLabelFont" :font-size="title.fontSize">
      <tspan v-for="(line, i) in title.lines" :key="i" x="450" :dy="i ? 28 : 0">{{ line }}</tspan>
    </text>
  </svg>
</template>

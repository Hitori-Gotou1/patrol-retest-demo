<script setup>
import { computed, useId } from 'vue';
import { cast } from '../../data/playroom.js';
import { layoutPosterTitle } from '../../room/svgLabel.js';

const props = defineProps({ result: { type:Object, required:true } });
const palettes = {
  warm: { ink:'#302532', accent:'#f0cf89', glow:'#765640', lights:['#f0cf89','#f0cf89','#f0cf89','#f0cf89'] },
  colors: { ink:'#29243a', accent:'#e4aac5', glow:'#584264', lights:cast.map(member => member.color) },
  night: { ink:'#212943', accent:'#c5d4ee', glow:'#394d72', lights:['#bbc8ef','#e4c38a','#92bde9','#d5a9d9'] }
};
const palette = computed(() => palettes[props.result.light]);
const font = '"Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const weight = 800;
const title = computed(() => layoutPosterTitle(props.result.name, 612, 54, font, weight));
const subtitleY = computed(() => 194 + (title.value.lines.length - 1) * 65);
const trussY = computed(() => subtitleY.value + 38);
const backdrop = useId();
const asset = path => import.meta.env.BASE_URL + path;
</script>

<template>
  <svg viewBox="0 0 720 920" lang="zh-CN" xml:lang="zh-CN" role="img"
    :aria-label="'散场海报 · ' + result.name" :font-family="font">
    <desc>{{ result.grade }}，{{ result.audience }} 位虚拟观众，舞台完成度 {{ result.quality }} / 100。</desc>
    <defs>
      <radialGradient :id="backdrop" cx="50%" cy="69%" r="62%">
        <stop :stop-color="palette.glow"/>
        <stop offset="1" :stop-color="palette.ink"/>
      </radialGradient>
    </defs>
    <rect width="720" height="920" :fill="'url(#' + backdrop + ')'"/>
    <rect x="23" y="23" width="674" height="874" fill="none" :stroke="palette.accent" stroke-opacity=".7"/>
    <path d="M54 96H666" :stroke="palette.accent" stroke-opacity=".46"/>
    <text x="54" y="76" :fill="palette.accent" font-family="monospace" font-size="18" font-weight="700" letter-spacing="4">STARRY</text>
    <text x="666" y="76" text-anchor="end" fill="#f5e5dd" font-family="monospace" font-size="13" letter-spacing="3">HITORI ROOM</text>
    <text fill="#fff5e5" :font-size="title.fontSize" :font-weight="weight" data-concert-poster-title>
      <tspan v-for="(line, index) in title.lines" :key="index" x="54" :y="154 + index * 65">{{ line }}</tspan>
    </text>
    <text x="54" :y="subtitleY" :fill="palette.accent" font-family="monospace" font-size="16" letter-spacing="3">ONE NIGHT / FOUR COLORS</text>
    <path :d="'M54 ' + trussY + 'H666'" :stroke="palette.accent" stroke-opacity=".32"/>
    <path d="M54 678H666m-612 16h612m-612 16h612" :stroke="palette.accent" stroke-opacity=".16"/>
    <g v-for="(member, index) in cast" :key="member.id" :transform="'translate(' + (127 + index * 155) + ' 0)'">
      <path :d="'M-8 ' + (trussY + 6) + 'H8L89 678H-89Z'" :fill="palette.lights[index]" opacity=".15"/>
      <rect x="-13" :y="trussY - 4" width="26" height="11" rx="2" :fill="palette.lights[index]"/>
      <ellipse cy="683" rx="67" ry="10" :fill="palette.lights[index]" opacity=".25"/>
      <image :href="asset(member.image)" x="-75" :y="431 + (index % 2) * 10" width="150" :height="239 - (index % 2) * 10"
        preserveAspectRatio="xMidYMax meet"/>
    </g>

    <rect x="24" y="742" width="672" height="154" fill="#f5e5cc"/>
    <path d="M34 742H686" stroke="#946c79" stroke-dasharray="6 6"/>
    <circle cx="24" cy="742" r="10" :fill="palette.ink"/><circle cx="696" cy="742" r="10" :fill="palette.ink"/>
    <text x="54" y="793" fill="#412a3e" font-size="31" font-weight="800">{{ result.grade }}</text>
    <path d="M54 812H666m-306 18v47" stroke="#b48f96"/>
    <text x="54" y="863" fill="#412a3e" font-size="23"><tspan font-size="35" font-weight="800">{{ result.audience }}</tspan> 位虚拟观众</text>
    <text x="380" y="863" fill="#412a3e" font-size="22">舞台完成度 <tspan font-size="29" font-weight="800">{{ result.quality }} / 100</tspan></text>
  </svg>
</template>

<script setup>
// Original artwork for the three local practice recordings. Render the sleeve
// inline so the label, illustration and disc number change in the same paint.
import { computed } from 'vue'
const base = import.meta.env.BASE_URL
const props = defineProps({ track: { type: Object, required: true } })
const editions = {
  'pink-room': { paper:'#ffb6c9', ink:'#49253c', title:['PINK','ROOM'], number:'01' },
  'blue-hour': { paper:'#90c9ed', ink:'#142747', title:['BLUE','HOUR'], number:'02' },
  soundcheck: { paper:'#ffda73', ink:'#38232e', title:['SOUND','CHECK'], number:'03' }
}
const edition = computed(() => editions[props.track.id])
</script>

<template>
  <svg v-if="edition" viewBox="0 0 180 260" preserveAspectRatio="xMidYMid slice"
    aria-hidden="true" focusable="false" :style="{ color:edition.ink }">
    <path d="M0 0H180V260H0Z" :fill="edition.paper" />
    <g fill="currentColor" font-family="Arial, sans-serif">
      <text x="11" y="16" font-size="8" letter-spacing="1.7" font-weight="bold">HITORI ROOM</text>
      <text x="169" y="16" text-anchor="end" font-size="10" font-weight="bold">HR–{{ edition.number }}</text>
      <path stroke="currentColor" stroke-width="2" d="M10 23H170"/>
      <text v-for="(line,i) in edition.title" :key="line" x="8" :y="64+i*40"
        font-weight="900" font-size="52" letter-spacing="-2" textLength="160" lengthAdjust="spacingAndGlyphs">{{ line }}</text>
    </g>
    <!-- An electric guitar laid across the six strings of the print. -->
    <g v-if="track.id === 'pink-room'">
      <path fill="#eb829e" d="M0 126 180 109V244H0Z"/>
      <path fill="currentColor" d="M0 185 180 154V250H0Z"/>
      <path stroke="#fd9eb5" stroke-width="1.5" d="M0 200 180 166M0 204 180 170M0 208 180 174M0 212 180 178M0 216 180 182M0 220 180 186"/>
      <g transform="translate(52,186) rotate(-35)" stroke="currentColor" stroke-width="2">
        <path fill="#fff2cf" d="M-9-21Q-43-21-42 9C-41 43 26 51 32 21Q35 11 27 2C20-8 39-14 33-28 25-23 10-23 6-32L-2-45Q-11-44-9-21Z"/>
        <path fill="#77cade" d="M11-20 105-20 107-9 10-9Z"/>
        <path d="M20-20v11m10 0v-11m10 0v11m10 0v-11m10 0v11m10 0v-11m10 0v11m10 0v-11"/>
        <path fill="#ffda73" d="M100-20 121-25 126-17 103-9Z"/>
        <path fill="currentColor" d="M-17-22h5v16h-5zm13 0h5v16h-5zM7-21h4v14H7Z"/>
        <circle cx="-11" cy="12" r="3" fill="currentColor"/><circle cx="0" cy="12" r="3" fill="currentColor"/>
      </g>
      <path fill="#ffe27f" d="M124 200l4 13 13 4-13 4-4 12-4-12-13-4 13-4Z"/>
      <path fill="#8bd9e5" d="M21 126h16v16H21z"/>
      <path fill="#ffdf86" d="M35 138h16v16H35z"/>
    </g>
    <!-- Blue hour at the crossing, just after the train has passed. -->
    <g v-else-if="track.id === 'blue-hour'">
      <path fill="#6598c7" d="M0 142 180 115V240H0Z"/>
      <path fill="#f9bec7" d="M0 161 180 126V185H0Z"/>
      <circle cx="122" cy="149" r="34" fill="#fff2bf"/>
      <path fill="#325783" d="M0 179V157H13V144H34V167H50V157H72V175H80V159H100V170H117V149H128V174H144V163H153V140H180V230H0Z"/>
      <path fill="currentColor" d="M0 178H22V161H38V180H61V169H82V191H98V166H114V176H130V154H152V171H172V158H180V239H0Z"/>
      <path stroke="#ffdb92" stroke-width="3" stroke-dasharray="4 4" d="M2 185H42m-12-16h7m26 9h14m25-5h11m20-11h17m-17 7h17m3 10h22"/>
      <g stroke="currentColor" fill="none">
        <path stroke-width="1.5" d="M0 114Q30 136 53 124Q130 149 180 111M0 120Q34 138 54 131Q140 152 180 122"/>
        <path stroke-width="4" d="M54 112V218m-14-92h31m-27 8h20"/>
        <path d="M43 119v7m21-7v7"/>
      </g>
      <path stroke="#86bee0" d="M0 205 180 187M0 212 180 193M0 225 180 205"/>
      <path fill="#ffaea9" d="M0 214 180 195V200L0 222Z"/>
      <path stroke="#efb1c1" stroke-width="2" d="M32 174L44 186m0-12-12 12"/>
    </g>
    <!-- A pair of sticks over the drum head, under three stage beams. -->
    <g v-else>
      <path fill="currentColor" d="M0 136 180 108V238H0Z"/>
      <path fill="#e87559" d="M30 131 44 129 93 238H28Z"/>
      <path fill="#ffdb77" d="M146 113 157 112 141 238H65Z"/>
      <path fill="#dd9162" d="M78 124 91 122 127 238H62Z"/>
      <g stroke="currentColor" stroke-width="4">
        <ellipse cx="89" cy="216" rx="66" ry="42" fill="#fff5ca"/>
        <ellipse cx="89" cy="216" rx="57" ry="34" fill="none" stroke-width="2"/>
        <path d="M85 207 20 142M103 207 165 124" stroke-width="12"/>
        <path d="M85 207 20 142M103 207 165 124" stroke="#fff1ce" stroke-width="5"/>
        <circle cx="84" cy="206" r="6" fill="#fff1ce"/><circle cx="102" cy="206" r="6" fill="#fff1ce"/>
        <path d="M89 183V161m8 23 8-16m-24 15-8-16" stroke-width="3"/>
      </g>
    </g>
    <path fill="currentColor" d="M0 233H180V260H0Z"/>
    <g fill="#fff2db" font-family="monospace" font-size="11" font-weight="bold">
      <text x="10" y="251" letter-spacing="1.3">DEMO</text>
      <path d="M77 245H129" stroke="#fff2db" stroke-width="8" stroke-dasharray="1 2 3 2 1 1"/>
      <text x="168" y="252" text-anchor="end" font-size="17">{{ edition.number }}</text>
    </g>
  </svg>
  <img v-else :src="`${base}${track.cover}`" alt="" loading="lazy" decoding="async">
</template>

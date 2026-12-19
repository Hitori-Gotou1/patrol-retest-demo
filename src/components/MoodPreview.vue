<script setup>
import { useId } from 'vue';

defineProps({ mood: { type: String, required: true } });
const glow = useId();
const lights = ['#ec9cc4', '#e9cb76', '#83b8de', '#e48687'];
</script>

<template>
  <svg class="mood-preview" viewBox="0 0 144 66" aria-hidden="true">
    <g v-if="mood === 'warm'">
      <defs>
        <radialGradient :id="glow" cx=".33" cy=".48" r=".67">
          <stop stop-color="#ffc875"/><stop offset=".45" stop-color="#955846"/><stop offset="1" stop-color="#342536"/>
        </radialGradient>
      </defs>
      <path :fill="`url(#${glow})`" d="M0 0H144V66H0Z"/>
      <path d="M88 7h49v42H88z" fill="#39344c" stroke="#271d30" stroke-width="4"/>
      <path d="M111 7v42M88 25h48M47 0v16" stroke="#271d30" stroke-width="3"/>
      <path fill="#ffe2a2" opacity=".35" d="M33 24h28l25 34H5z"/>
      <circle cx="47" cy="24" r="6" fill="#fff4b5"/>
      <path d="M39 13h16l9 11H30zM0 54h144v12H0z" fill="#39212c"/>
      <path d="M11 54v-9h13v9m-1-7h5v5h-5" fill="#492636"/>
      <path d="M36 51h22l5 3H40zm32 0h14l-15 3h-4z" fill="#ffd192"/>
    </g>
    <g v-else-if="mood === 'rain'">
      <path d="M0 0H144V66H0Z" fill="#272842"/>
      <path d="M0 33h19v-9h13v15h18v10h72V20h17v12h5v34H0Z" fill="#16172f"/>
      <path d="M6 0v66M37 0v66M0 12h144M0 59h144" stroke="#565182" stroke-width="4"/>
      <path d="M21 3l-7 20m17-3-6 18m-4 1-5 14M65 0l-5 17m54 26-7 22m25-50-7 21m-76-2-8 22M84 3l-7 20" stroke="#87a3ce" stroke-width="2"/>
      <g transform="translate(52 28) skewY(-7)">
        <path d="M0 0h75v23H0Z" fill="#512d58" stroke="#ed9cca" stroke-width="2"/>
        <text x="38" y="17" text-anchor="middle" fill="#ffcae0" font-size="16" font-family="monospace" font-weight="bold" letter-spacing="2">STARRY</text>
      </g>
    </g>
    <g v-else>
      <path d="M0 0H144V66H0Z" fill="#151426"/>
      <path d="M0 9h144M0 49h144M0 55h144" stroke="#625174" stroke-width="2"/>
      <g v-for="(color,i) in lights" :key="color" :fill="color" :transform="`translate(${18 + i * 36} 0)`">
        <path d="M-4 11H4L19 51H-19Z" opacity=".58"/>
        <ellipse cy="51" rx="19" ry="3" opacity=".8"/>
        <rect x="-5" y="6" width="10" height="7" rx="2"/>
      </g>
      <path d="M72 51V29m-5-1h10m-12 25 7-5 7 5" stroke="#1b192b" stroke-width="3"/>
    </g>
  </svg>
</template>

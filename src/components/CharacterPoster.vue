<script setup>
import { computed } from 'vue';

const props = defineProps({
  member: { type: Object, required: true },
  active: Boolean,
  failed: Boolean,
  boxed: String
});
const portraitStyle = computed(() => ({
  '--portrait-scale': props.member.portraitLayout.scale,
  '--portrait-x': `${props.member.portraitLayout.x}%`,
  '--portrait-y': `${props.member.portraitLayout.y}%`,
  '--portrait-position': props.member.portraitLayout.objectPosition
}));
const companionStyle = computed(() => ({
  '--companion-scale': props.member.companionLayout?.scale ?? 1,
  '--companion-x': `${props.member.companionLayout?.x ?? 0}%`
}));
</script>

<template>
  <div class="cast-poster" :class="{ 'cast-background-base': active }" :data-id="member.id"
       :style="{ '--cast-primary': member.theme.primary, '--cast-ink': member.theme.ink, '--cast-deep': member.theme.deep }"
       aria-hidden="true" inert>
    <div class="cast-paper-texture" aria-hidden="true"></div>
    <div class="cast-decorations" :data-kind="member.decoration" aria-hidden="true">
      <svg class="cast-score" viewBox="0 0 800 560" preserveAspectRatio="xMidYMid slice">
        <g v-if="member.id === 'hitori'" fill="none" stroke="currentColor">
          <path d="M811 28L422 248M811 38L424 252M811 48L426 256M811 58L428 260M811 68L430 264M811 78L432 268" opacity=".48" stroke-width="2"/>
          <path d="M0 555L411 273M0 530L410 266M0 505L409 259" opacity=".23" stroke-width="2"/>
          <path d="M805 361L616 408M805 367L616 411M805 373L617 414M805 379L618 417M805 385L618 420M805 391L619 423" opacity=".7" stroke-width="1.6"/>
        </g>
        <g v-else-if="member.id === 'nijika'" fill="none" stroke="currentColor">
          <circle cx="413" cy="132" r="174" stroke-width="22" opacity=".19"/>
          <circle cx="413" cy="132" r="151" stroke-width="3" opacity=".56"/>
          <circle cx="413" cy="132" r="191" stroke-width="7" stroke-dasharray="2 24" opacity=".8"/>
          <ellipse cx="651" cy="424" rx="146" ry="24" stroke-width="3" opacity=".4" transform="rotate(-8 651 424)"/>
          <path d="M67 477H274" stroke-width="2" opacity=".38"/>
        </g>
        <g v-else-if="member.id === 'ryo'" fill="none" stroke="currentColor" opacity=".68">
          <path d="M-4 269H805" stroke-width="3"/>
          <path d="M-4 296H805" stroke-width="6"/>
          <path d="M-4 328H805" stroke-width="9"/>
          <path d="M-4 365H805" stroke-width="12"/>
          <path d="M141 249V387M680 249V387" stroke-width="1.5" opacity=".6"/>
        </g>
        <g v-else>
          <path d="M836 -50H656L102 560H490Z" fill="#fff4df" opacity=".68"/>
          <path d="M830 -15H742L377 560H562Z" fill="#fff4df" opacity=".56"/>
          <path d="M588 0L164 560H6L552 0Z" fill="currentColor" opacity=".19"/>
          <path d="M794 13L519 540" fill="none" stroke="#fff4df" stroke-width="3" opacity=".72"/>
        </g>
      </svg>
      <p class="cast-english-name"><span v-for="line in member.nameLines" :key="line">{{ line }}</span></p>
    </div>
    <div class="cast-portrait-motion">
      <div v-if="failed" class="cast-unavailable">{{ member.name }}的插画暂时无法显示</div>
      <img v-if="boxed" class="cast-box-still" :src="boxed" alt="">
      <div v-show="!failed && !boxed" class="cast-portrait-parallax">
        <div class="cast-portrait-float">
          <div class="cast-figure">
            <!-- The loader sets src on these exact nodes once, before showing the sheet. -->
            <img class="cast-main" :class="{ 'cast-portrait-image character-portrait': active }"
                 :alt="member.portraitAlt" :style="portraitStyle" :width="member.portraitSize.width" :height="member.portraitSize.height">
            <span class="cast-companion" :style="companionStyle">
              <img :width="member.thumbnailSize.width" :height="member.thumbnailSize.height" alt="">
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

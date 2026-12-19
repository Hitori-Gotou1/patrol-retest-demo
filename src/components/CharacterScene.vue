<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import members from '../data/characters.json' with { type: 'json' };
import { useSceneMotion } from '../composables/useSceneMotion.js';
import { useCharacterTransition } from '../composables/useCharacterTransition.js';
import { liveModeActive } from '../composables/useInteractionSession.js';
import { easterEggSettings, interactionFeatures } from '../data/interactions.js';
import CharacterPoster from './CharacterPoster.vue';
import CharacterEasterEgg from './CharacterEasterEgg.vue';
import InstrumentPanel from './InstrumentPanel.vue';
import '../styles/character-enhancements.css';

const scene = ref(null);
useSceneMotion(scene, { entrance: false });
const content = ref(null);
const reaction = ref('');
const framing = ref(null);
const narrow = window.matchMedia('(max-width: 50rem)');
const defaultFraming = ref(narrow.matches ? 'close' : 'full');
const lens = computed(() => framing.value ?? defaultFraming.value);
function syncFraming() { defaultFraming.value = narrow.matches ? 'close' : 'full'; }
narrow.addEventListener('change', syncFraming);
onBeforeUnmount(() => narrow.removeEventListener('change', syncFraming));
const easterEgg = ref(null);
const interactionBlocked = computed(() => busy.value || liveModeActive.value);
const {
  selectedIndex, requestedIndex, member, announced, busy, pending, failures, boxed,
  selectMember, retry, react, pointerMove, pointerLeave, activeFigure
} = useCharacterTransition({ members, scene, content, suspended: liveModeActive });
const counter = computed(() => `${String(selectedIndex.value + 1).padStart(2, '0')} / ${String(members.length).padStart(2, '0')}`);
const themeStyle = computed(() => ({
  '--cast-primary': member.value.theme.primary,
  '--cast-deep': member.value.theme.deep,
  '--cast-ink': member.value.theme.ink,
  '--cast-paper': member.value.theme.paper
}));
const asset = path => `${import.meta.env.BASE_URL}${path}`;
let reactionIndex = 0;
let reactionTimer;
let pointerStart = null;
let lastSwipe = -Infinity;

function choose(index, { focus = false } = {}) {
  const normalized = (index + members.length) % members.length;
  const tab = scene.value?.querySelector(`#tab-${members[normalized].id}`);
  selectMember(normalized, Math.sign(index - requestedIndex.value));
  if (focus) nextTick(() => tab?.focus({ preventScroll: true }));
}
const cue = inject('openingCue', null);
function followCue() {
  const index = members.findIndex(person => person.id === cue?.value?.id);
  if (index >= 0) choose(index);
}
onMounted(followCue);
if (cue) watch(cue, followCue);
function onTabKey(event) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const targets = { ArrowLeft: requestedIndex.value - 1, ArrowRight: requestedIndex.value + 1, Home: 0, End: members.length - 1 };
  if (!(event.key in targets)) return;
  event.preventDefault();
  event.stopPropagation();
  choose(targets[event.key], { focus: true });
}
function onSectionKey(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select, [contenteditable="true"], .instrument-panel')) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  choose(requestedIndex.value + (event.key === 'ArrowRight' ? 1 : -1));
}
function startSwipe(event) {
  if (event.pointerType === 'touch') pointerStart = { x: event.clientX, y: event.clientY };
}
function finishSwipe(event) {
  if (!pointerStart) return;
  const dx = event.clientX - pointerStart.x;
  const dy = event.clientY - pointerStart.y;
  pointerStart = null;
  // 只识别明显的横向手势，纵向阅读保持浏览器原生滚动。
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.6) {
    lastSwipe = performance.now();
    choose(requestedIndex.value + (dx < 0 ? 1 : -1));
  }
}
function portraitReaction() {
  if (interactionBlocked.value || performance.now() - lastSwipe < 450) return;
  if (interactionFeatures.easterEggs) { easterEgg.value?.trigger(); return; }
  const lines = member.value.reactions;
  reaction.value = lines[reactionIndex++ % lines.length];
  clearTimeout(reactionTimer);
  reactionTimer = setTimeout(() => { reaction.value = ''; }, easterEggSettings.durationMs);
  react();
}
watch(requestedIndex, () => {
  clearTimeout(reactionTimer);
  reaction.value = '';
  reactionIndex = 0;
}, { flush: 'sync' });
onBeforeUnmount(() => clearTimeout(reactionTimer));
</script>

<template>
  <section id="about" ref="scene" class="about scene character-scene" data-scene-name="结束乐队" :data-member="member.id" :data-transitioning="busy" :style="themeStyle" aria-labelledby="about-title" @keydown="onSectionKey" @pointermove="pointerMove" @pointerleave="pointerLeave">
    <div id="character-showcase" class="cast-stage" :data-member="member.id">
      <header class="cast-topline"><h2 id="about-title">结束乐队</h2><span>KESSOKU BAND</span></header>
      <div class="cast-selector">
        <div id="character-tabs" class="cast-tabs" role="tablist" aria-label="结束乐队成员">
          <button v-for="(person, index) in members" :id="`tab-${person.id}`" :key="person.id" type="button" role="tab" :data-member="person.id" :data-pending="pending && index === requestedIndex" :style="{ '--tab-color': person.theme.primary, '--tab-ink': person.theme.ink }" aria-controls="character-panel" :aria-selected="index === requestedIndex" :tabindex="index === requestedIndex ? 0 : -1" @click="choose(index)" @keydown="onTabKey">
            <span class="cast-tab-portrait" aria-hidden="true"><img :src="asset(person.thumbnail || person.portrait)" :style="{ objectPosition: person.portraitLayout.thumbnailPosition, transform: `scale(${person.portraitLayout.thumbnailScale})`, transformOrigin: person.portraitLayout.thumbnailOrigin }" :width="(person.thumbnailSize || person.portraitSize)?.width" :height="(person.thumbnailSize || person.portraitSize)?.height" alt="" loading="lazy" decoding="async"></span><span class="cast-tab-copy"><strong>{{ person.name }}</strong><small>{{ person.shortRole }}</small></span><span class="cast-tab-indicator" aria-hidden="true">↗</span>
          </button>
          <span class="cast-tab-line" aria-hidden="true"></span>
        </div>
        <div class="cast-controls"><span id="character-counter">{{ counter }}</span><button id="character-prev" type="button" aria-label="上一位成员" @click="choose(requestedIndex - 1)">←</button><button id="character-next" type="button" aria-label="下一位成员" @click="choose(requestedIndex + 1)">→</button></div>
      </div>
      <div id="character-panel" ref="content" class="cast-content" role="tabpanel" :aria-labelledby="`tab-${member.id}`" :aria-busy="busy" tabindex="0">
        <article class="character-view cast-view" :class="{ 'has-response': reaction, 'has-long-response': reaction.length > 34 }" :data-character="member.id">
          <header class="cast-identity">
            <h3>{{ member.name }}</h3><p lang="ja">{{ member.nameJa }}</p>
            <span class="cast-role">{{ member.role }}</span><span class="cast-cv">CV. {{ member.cv }}</span>
            <div v-if="!failures[selectedIndex]" class="cast-lens" role="group" aria-label="立绘取景">
              <button v-for="(label,key) in { full:'全身', close:'近景' }" :key="key" type="button"
                :data-lens="key" :aria-pressed="lens === key"
                @click="framing=key">{{ label }}</button>
            </div>
          </header>
          <div class="cast-response" :class="{ 'visually-hidden': !reaction }" role="status" aria-atomic="true">
            <template v-if="reaction">
              <span class="cast-response-title">{{ member.givenName }}的回应</span>
              <p>{{ reaction }}</p>
            </template>
          </div>
          <div class="cast-art" :data-framing="lens" @pointerdown="startSwipe" @pointerup="finishSwipe" @pointercancel="pointerStart = null">
            <CharacterPoster v-for="(person, index) in members" :key="person.id" :member="person"
              :active="index === selectedIndex" :failed="failures[index]"
              :boxed="boxed && person.id === 'hitori' ? asset(easterEggSettings.boxAsset) : undefined" />
            <div class="cast-portrait-motion cast-actions">
              <CharacterEasterEgg ref="easterEgg" :member="member" :blocked="interactionBlocked" :figure="activeFigure" @message="reaction = $event">
                <button v-if="failures[selectedIndex]" class="cast-retry" type="button" :disabled="busy" @click="retry">重试加载{{ member.name }}的插画</button>
                <button v-else class="cast-portrait-trigger" type="button" :aria-label="`轻点${member.name}，听听她的回应`" aria-describedby="cast-portrait-alt" @click="portraitReaction">
                  <span id="cast-portrait-alt" class="visually-hidden">{{ member.portraitAlt }}</span>
                </button>
              </CharacterEasterEgg>
            </div>
            <div v-show="!easterEgg?.inBox" class="cast-art-caption cast-peripheral">
              <span>{{ failures[selectedIndex] ? '插画暂不可用' : member.artNote }}</span>
              <small>{{ failures[selectedIndex] ? '可重试加载' : member.placeholder ? '原创图形占位' : '轻点人物，听听她的心声' }}</small>
            </div>
          </div>
          <div class="cast-bio">
            <p class="cast-description cast-reveal-item">{{ member.description }}</p>
            <ul class="cast-personality cast-reveal-item" aria-label="性格关键词"><li v-for="trait in member.personality" :key="trait">{{ trait }}</li></ul>
          </div>
          <blockquote class="cast-quote cast-reveal-item"><span>{{ member.lineKind }}</span><p>{{ member.originalLine }}</p></blockquote>
          <div class="cast-details">
            <p class="cast-connection cast-reveal-item"><span>{{ member.connectionTitle }}</span>{{ member.connection }}</p>
            <InstrumentPanel v-if="interactionFeatures.instruments" :member="member" :disabled="interactionBlocked" />
          </div>
        </article>
      </div>
      <p id="character-status" class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">{{ announced.name }}，{{ announced.role }}</p>
    </div>
  </section>
</template>

<script setup>
import {motionPreference as createMotionQuery} from '../room/preferences.js';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { gsap } from 'gsap';
import members from '../data/characters.json' with { type: 'json' };
import { useInteractionAudio } from '../composables/useInteractionAudio.js';
import StarryBackline from './StarryBackline.vue';
import InteractionSoundControl from './InteractionSoundControl.vue';

const props = defineProps({ returnFocus: { default: null } });
const emit = defineEmits(['close']);
const dialog = ref(null);
const phase = ref('intro');
const lighting = ref('warm');
const selected = ref('hitori');
const beatNumber = ref(0);
const reduced = ref(false);
const compactEffects = ref(false);
const announcement = ref('灯光准备中，欢迎来到 STARRY。');
const selectedMember = computed(() => members.find(member => member.id === selected.value));
const spotlight = computed(() => phase.value === 'ready' && lighting.value === 'spotlight');
const lightModes = [
  { id: 'warm', label: '暖场', note: 'Warm Up' },
  { id: 'colors', label: '四色合奏', note: 'Kessoku Colors' },
  { id: 'spotlight', label: '成员聚光', note: 'Spotlight' }
];
const { play, stop } = useInteractionAudio('starry-live');
let intro, beatTween, entranceFocus, previousOverflow, motionPreference;
let disposed = false, closing = false, lastBeat = -Infinity;
const all = selector => [...(dialog.value?.querySelectorAll(selector) || [])];
const asset = path => `${import.meta.env.BASE_URL}${path}`;

function settleStage() {
  intro?.kill(); intro = null;
  if (!dialog.value || disposed) return;
  const wasOpening = phase.value === 'intro';
  const restoreFocus = document.activeElement?.id === 'starry-skip';
  // 只清理时间轴拥有的属性，保留成员和灯光节点上的主题 CSS 变量。
  gsap.set(all('.starry-member, .starry-sign, .starry-ready-line, .starry-beam'), { clearProps: 'transform,opacity,visibility' });
  gsap.set(all('.starry-curtain, .starry-prelude'), { clearProps: 'opacity,visibility' });
  phase.value = 'ready';
  if (wasOpening) {
    lighting.value = 'colors';
    announcement.value = '四个人的声音，在这里相遇。点击成员，或轻敲一下节拍。';
  }
  if (restoreFocus) nextTick(() => dialog.value?.querySelector('#starry-replay')?.focus({ preventScroll: true }));
}

function runEntrance() {
  intro?.kill(); beatTween?.kill(); stop();
  gsap.set(all('.starry-beat-ring'), { opacity: 0 });
  beatNumber.value = 0;
  lastBeat = -Infinity;
  phase.value = 'intro';
  lighting.value = 'warm';
  announcement.value = '灯光准备中，欢迎来到 STARRY。';
  if (reduced.value || document.hidden) { settleStage(); return; }
  // 单一时间轴拥有舞台入场；角色页的转场、浮动和视差不操作这些节点。
  const people = all('.starry-member');
  const beams = all('.starry-beam');
  gsap.set(people, { autoAlpha: 0, y: 28, scale: .98 });
  gsap.set(beams, { opacity: 0, scaleY: .65 });
  gsap.set(all('.starry-sign, .starry-ready-line'), { opacity: 0, y: 8 });
  gsap.set(all('.starry-curtain, .starry-prelude'), { opacity: 1 });
  intro = gsap.timeline({ onComplete: settleStage });
  intro.to(all('.starry-curtain'), { opacity: 0, duration: .8, ease: 'power2.out' }, .25)
    .to(all('.starry-prelude'), { opacity: 0, duration: .35 }, .8)
    .to(all('.starry-sign'), { opacity: 1, y: 0, duration: .65 }, 1)
    .to(beams, { opacity: .6, scaleY: 1, duration: .7, stagger: .4, ease: 'sine.out' }, 1.15)
    .to(people, { autoAlpha: 1, y: 0, scale: 1, duration: .7, stagger: .4, ease: 'power3.out' }, 1.4)
    .to(all('.starry-ready-line'), { opacity: 1, y: 0, duration: .4 }, 3.25);
  nextTick(() => {
    if (!disposed && phase.value === 'intro') dialog.value?.querySelector('#starry-skip')?.focus({ preventScroll: true });
  });
}

function skipEntrance() {
  settleStage();
  nextTick(() => dialog.value?.querySelector('#starry-replay')?.focus({ preventScroll: true }));
}
function selectMember(id) {
  if (phase.value !== 'ready') return;
  selected.value = id;
  setLighting('spotlight');
}
function setLighting(mode) {
  if (phase.value !== 'ready') return;
  beatTween?.kill();
  gsap.set(all('.starry-beat-ring'), { opacity: 0 });
  announcement.value = mode === 'spotlight'
    ? `${selectedMember.value.name} · ${selectedMember.value.shortRole}，敲一下，点亮脚下的光。`
    : mode === 'warm' ? '暖场灯亮了。试敲几拍，给大家数个开头。'
    : '四个人的声音，在这里相遇。点击成员，或轻敲一下节拍。';
  lighting.value = mode;
}
function beat() {
  if (phase.value !== 'ready' || document.hidden) return;
  const now = performance.now();
  if (now - lastBeat < 180) return;
  lastBeat = now;
  beatNumber.value = beatNumber.value % 4 + 1;
  play('kick');
  beatTween?.kill();
  const pulse = all('.starry-beat-ring');
  if (!reduced.value) {
    beatTween = gsap.fromTo(pulse, { opacity: .95, scale: .35 }, { opacity: 0, scale: 1, duration: .52, ease: 'power2.out' });
  }
  announcement.value = `第 ${beatNumber.value} 拍 / 4　·　${spotlight.value ? selectedMember.value.name : '结束乐队'}`;
}
function close() {
  if (closing) return;
  closing = true;
  intro?.kill(); beatTween?.kill(); stop();
  dialog.value?.close();
  emit('close');
}
function onDialogKey(event) {
  if (event.key !== 'Tab') return;
  // 原生 dialog 隔离背景；补齐首尾焦点循环，避免 Tab 到浏览器工具栏后失去操作位置。
  const controls = all('button:not([disabled]), a[href], input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])')
    .filter(element => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden');
  const first = controls[0], last = controls.at(-1);
  if (!first) return;
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}
function onVisibility() {
  if (document.hidden) {
    stop(); beatTween?.kill();
    gsap.set(all('.starry-beat-ring'), { opacity: 0 });
    // 后台不追赶过期时间轴，恢复页面时直接显示完整舞台。
    settleStage();
  }
}
function onMotionChange() {
  reduced.value = motionPreference.matches;
  if (reduced.value) { beatTween?.kill(); gsap.set(all('.starry-beat-ring'), { opacity: 0 }); settleStage(); }
}
onMounted(() => {
  entranceFocus = props.returnFocus || document.activeElement;
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  motionPreference = createMotionQuery();
  reduced.value = motionPreference.matches;
  compactEffects.value = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  motionPreference.addEventListener('change', onMotionChange);
  document.addEventListener('visibilitychange', onVisibility);
  dialog.value.showModal();
  runEntrance();
  nextTick(() => dialog.value?.querySelector(reduced.value ? '#starry-exit' : '#starry-skip')?.focus({ preventScroll: true }));
});
onBeforeUnmount(() => {
  disposed = true;
  intro?.kill(); beatTween?.kill(); stop();
  motionPreference?.removeEventListener('change', onMotionChange);
  document.removeEventListener('visibilitychange', onVisibility);
  dialog.value?.close();
  document.body.style.overflow = previousOverflow || '';
  if (entranceFocus?.isConnected) entranceFocus.focus({ preventScroll: true });
});
</script>

<template>
  <Teleport to="body">
    <dialog id="starry-live-dialog" ref="dialog" class="starry-live" :data-phase="phase" :data-lighting="lighting"
      :data-spotlight="spotlight || undefined" :data-selected-member="selected" :data-lite="compactEffects" :data-reduced="reduced"
      :style="{ '--spot-color': selectedMember.theme.primary }" aria-labelledby="starry-title" aria-describedby="starry-instruction"
      @keydown.capture="onDialogKey" @cancel.prevent="close" @close="close">
      <header class="starry-topbar">
        <span class="starry-venue"><i aria-hidden="true"></i> SHIMOKITAZAWA <b>LIVE HOUSE</b></span>
        <RouterLink v-if="phase === 'ready'" to="/studio" class="studio-door">3D 排练室 ↗</RouterLink>
        <div class="starry-top-actions"><InteractionSoundControl compact /><button id="starry-exit" type="button" @click="close">离开舞台 <span aria-hidden="true">↗</span></button></div>
      </header>
      <div class="starry-house">
        <div class="starry-stage" :aria-busy="phase === 'intro'">
          <div class="starry-truss" aria-hidden="true"></div>
          <StarryBackline v-if="!spotlight" />
          <div class="starry-lights" aria-hidden="true">
            <div v-for="member in members" :key="member.id" class="starry-light" :style="{ '--member-color': member.theme.primary }">
              <span class="starry-lamp"></span><span class="starry-beam" :data-beam="member.id"></span>
            </div>
          </div>
          <div class="starry-sign">
            <span>TONIGHT, WE ARE</span>
            <h2 id="starry-title">STARRY<svg viewBox="0 0 100 102" aria-hidden="true">
              <path fill="#ffdc70" d="M68 1L68 37 99 38 67 57 71 87 49 68 3 99 34 57 11 42 43 39Z"/>
              <path fill="#ff8bbb" d="M5 80L29 58 31 62Z"/>
              <path fill="#8fe2f8" d="M23 2L26 16 40 18 26 21 22 34 20 21 7 19 20 15Z"/>
            </svg></h2>
            <p>結束バンド <i></i> KESSOKU BAND</p>
          </div>
          <div class="starry-haze" aria-hidden="true"></div>
          <div class="starry-speaker starry-speaker-left" aria-hidden="true"><i></i><i></i><b>ST.</b></div><div class="starry-speaker starry-speaker-right" aria-hidden="true"><i></i><i></i><b>ST.</b></div>
          <template v-if="spotlight">
            <div class="starry-solo-copy" aria-live="polite" aria-atomic="true">
              <span class="solo-tag">{{ selectedMember.lettering }}　/　{{ selectedMember.instrument }}</span>
              <h3>{{ selectedMember.name }}</h3><p>{{ selectedMember.shortRole }}</p>
              <div class="solo-line">{{ selectedMember.originalLine }}</div>
            </div>
            <div :key="selectedMember.id" class="starry-solo">
              <div class="solo-print" aria-hidden="true">{{ selectedMember.lettering }}</div>
              <div class="starry-solo-lamp starry-lamp" aria-hidden="true"></div>
              <div class="starry-solo-beam" aria-hidden="true"></div>
              <div class="starry-solo-pool" aria-hidden="true"></div>
              <img class="starry-solo-portrait" :src="asset(selectedMember.portrait)" :alt="selectedMember.portraitAlt"
                :width="selectedMember.portraitSize.width" :height="selectedMember.portraitSize.height">
            </div>
          </template>
          <div class="starry-band">
            <button v-for="member in members" :key="member.id" type="button" class="starry-member" :data-stage-member="member.id"
              :aria-label="'为' + member.name + '点亮聚光灯'" :aria-pressed="spotlight && selected === member.id"
              :disabled="phase === 'intro'" :style="{ '--member-color': member.theme.primary }" @click="selectMember(member.id)">
              <span v-show="!spotlight" class="starry-member-art"><img :src="asset(member.portrait)" :alt="member.portraitAlt" :width="member.portraitSize.width" :height="member.portraitSize.height" :style="{ '--stage-scale': member.portraitLayout.scale, '--stage-x': `${member.portraitLayout.x}%`, '--stage-y': `${member.portraitLayout.y}%` }" decoding="async"></span>
              <span class="starry-member-name"><b>{{ member.name }}</b><small v-if="!spotlight">{{ member.instrument }}</small></span>
            </button>
          </div>
          <div class="starry-floor" aria-hidden="true"><span></span></div><div class="starry-beat-ring" aria-hidden="true"></div>
          <div class="starry-dust" aria-hidden="true"><i v-for="n in 8" :key="n" :style="{ '--n': n }"></i></div>
          <div class="starry-curtain" aria-hidden="true"></div>
          <div class="starry-prelude" aria-hidden="true"><span>— SOUND CHECK —</span><strong>下一束光，<br>为我们亮起。</strong><small>THE STAGE IS YOURS.</small></div>
        </div>
        <div class="starry-ready-line"><span>LIVE SESSION / 001</span><p id="starry-instruction">点亮一位成员，给今晚加一点自己的节奏。</p><span>FOUR COLORS, ONE BAND.</span></div>
      </div>
      <footer class="starry-console">
        <div class="starry-light-controls" role="group" aria-label="舞台灯光"><span class="starry-control-label">舞台灯光 <small>LIGHTING</small></span><button v-for="mode in lightModes" :key="mode.id" type="button" :data-light-mode="mode.id" :aria-pressed="lighting === mode.id" :disabled="phase === 'intro'" @click="setLighting(mode.id)"><b>{{ mode.label }}</b><small>{{ mode.note }}</small></button></div>
        <div class="starry-performance-controls"><button id="starry-beat" type="button" :disabled="phase === 'intro'" @click="beat"><span class="beat-count" aria-hidden="true"><i v-for="n in 4" :key="n" :class="{ current: beatNumber === n }">{{ n }}</i></span>敲一下节拍</button><button v-if="phase === 'intro'" id="starry-skip" type="button" @click="skipEntrance">跳过入场 →</button><button v-else id="starry-replay" type="button" @click="runEntrance">重播开场 ↺</button></div>
        <p class="starry-status" role="status" aria-live="polite">{{ announcement }}</p>
      </footer>
    </dialog>
  </Teleport>
</template>

<style scoped>
.starry-live { --stage-paper:#fff8ec; color-scheme:dark; position:fixed; inset:0; width:100%; height:100dvh; max-width:none; max-height:none; margin:0; padding:0; border:0; color:var(--stage-paper); background:#100e13; overflow:auto; overscroll-behavior:contain; }
.starry-live[open] { display:flex; flex-direction:column; }
.starry-live::backdrop { background:#100e13; }
.starry-live button { font:inherit; border-radius:0; }
.starry-live button:focus-visible { outline:2px solid #fff8ec; outline-offset:4px; }
.starry-live button:disabled { cursor:default; }
.starry-topbar { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; gap:16px; padding:16px 32px; border-bottom:1px solid #fff8ec20; position:sticky; top:0; background:#100e13f5; z-index:10; }
.starry-venue { font:10px/1.5 var(--mono); letter-spacing:2px; display:flex; align-items:center; gap:10px; }
.starry-venue i { width:6px; height:6px; background:#f6c945; border-radius:50%; }
.starry-venue b { font-weight:400; color:#998f9d; }
.starry-top-actions { display:flex; align-items:center; gap:22px; }
#starry-exit { border:1px solid #fff8ec60; padding:10px 15px; background:transparent; color:#fff8ec; min-height:44px; font-size:12px; white-space:nowrap; }
#starry-exit span { padding-left:16px; }
#starry-exit:hover { background:#fff8ec; color:#100e13; }
.starry-house { flex:1; display:flex; flex-direction:column; min-height:370px; }
.starry-stage { --stage-inset:14%; --stage-gap:8px; --light-floor:3.4rem; position:relative; flex:1; min-height:370px; isolation:isolate; overflow:hidden; background:radial-gradient(ellipse at 50% 10%,#36252e55,transparent 60%),repeating-linear-gradient(90deg,#fff8ec03 0 1px,transparent 1px 80px),#100e13; }
.starry-truss { position:absolute; top:0; left:0; right:0; height:20px; border-bottom:2px solid #52424d; background:repeating-linear-gradient(45deg,transparent 0 30px,#52424d 30px 32px,transparent 32px 62px); }
.starry-band,.starry-lights { position:absolute; inset-inline:var(--stage-inset); display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:var(--stage-gap); }
.starry-lights { inset-block:16px var(--light-floor); pointer-events:none; }
.starry-light { position:relative; }
.starry-lamp { position:absolute; z-index:1; top:-7px; left:50%; width:18px; height:13px; transform:translateX(-50%); border-radius:2px 2px 50% 50%; background:#261f2a; border-bottom:3px solid #b4a77f; }
.starry-beam { position:absolute; inset:2px 0 0; transform-origin:50% 0; opacity:.6; clip-path:polygon(calc(50% - 7px) 0,calc(50% + 7px) 0,100% 100%,0 100%); transition:opacity var(--light-fade); }
/* 两层灯光交叉淡化，避免直接切换无法插值的渐变背景。 */
.starry-beam::before,.starry-beam::after { content:''; position:absolute; inset:0; transition:opacity var(--light-fade); }
.starry-beam::before { opacity:1; background:linear-gradient(#ffdb85bd,#ffa14b38 85%,transparent); }
.starry-beam::after { opacity:0; background:linear-gradient(color-mix(in srgb,var(--member-color) 47%,transparent),color-mix(in srgb,var(--member-color) 14%,transparent) 81%,transparent); }
[data-lighting='colors'] .starry-beam { opacity:.72; }
[data-lighting='colors'] .starry-beam::before,[data-phase='intro'] .starry-beam::before { opacity:0; }
[data-lighting='colors'] .starry-beam::after,[data-phase='intro'] .starry-beam::after { opacity:1; }
[data-phase='intro'] .starry-beam,[data-phase='intro'] .starry-beam::before,[data-phase='intro'] .starry-beam::after { transition:none; }
.starry-sign { position:absolute; top:24px; left:50%; transform:translateX(-50%); width:80%; text-align:center; z-index:1; }
.starry-sign > span { display:block; font:9px var(--mono); letter-spacing:5px; color:#c7b8bd; }
.starry-sign h2 { margin:5px 0 0; font:900 clamp(50px,7.5vw,108px)/.9 Arial,sans-serif; letter-spacing:-.07em; color:#fff8ec; text-shadow:3px 3px 0 #e9667055; }
.starry-sign p { margin:12px 0 0; display:flex; justify-content:center; gap:13px; align-items:center; font:9px var(--mono); letter-spacing:2px; color:#cbbec8; }
.starry-sign p i { width:25px; height:1px; background:currentColor; }
.starry-band { inset-block:150px 24px; z-index:3; }
.starry-member { position:relative; min-width:0; padding:0; border:0; background:transparent; color:#fff8ec; display:flex; flex-direction:column; align-items:stretch; }
.starry-member-art { position:relative; display:block; flex:1; min-height:0; pointer-events:none; }
.starry-member-art::before { content:''; position:absolute; left:50%; bottom:-10px; width:88%; height:22px; transform:translateX(-50%); opacity:0; background:radial-gradient(ellipse,color-mix(in srgb,var(--member-color) 28%,transparent),transparent 71%); transition:opacity .35s; }
.starry-member img { position:absolute; left:50%; bottom:0; width:auto; max-width:none; height:100%; object-fit:contain; transform:translate(calc(-50% + var(--stage-x)),var(--stage-y)) scale(var(--stage-scale)); transform-origin:50% 100%; filter:brightness(var(--portrait-brightness,1)) drop-shadow(0 8px 10px #0009); transition:filter .3s, max-height .35s; }
.starry-member-name { position:relative; margin-top:9px; border-top:1px solid color-mix(in srgb,var(--member-color) 60%,transparent); padding-top:8px; display:flex; align-items:center; justify-content:center; gap:10px; }
.starry-member-name b { font-size:.875rem; font-weight:600; }
.starry-member-name small { color:color-mix(in srgb,var(--member-color) 75%,#fff8ec); font:.6875rem var(--mono); }
.starry-member[aria-pressed='true'] { z-index:1; }
.starry-member[aria-pressed='true'] .starry-member-art::before { opacity:1; }
.starry-member[aria-pressed='true'] .starry-member-name { border-color:var(--member-color); }
.starry-floor { position:absolute; left:0; right:0; height:28%; bottom:0; border-top:1px solid #fff8ec1c; background:linear-gradient(#2b242a65,#171319),repeating-linear-gradient(90deg,transparent 0 15%,#fff8ec09 15% 15.1%); transform:perspective(600px) rotateX(28deg) scaleX(1.2); transform-origin:50% 100%; }
.starry-floor span { position:absolute; inset:0; opacity:.2; background:radial-gradient(ellipse at 20% 40%,#f48fb1,transparent 25%),radial-gradient(ellipse at 40% 40%,#f6c945,transparent 25%),radial-gradient(ellipse at 60% 40%,#76b9e8,transparent 25%),radial-gradient(ellipse at 80% 40%,#e96670,transparent 25%); }
[data-spotlight='true'] .starry-floor span { opacity:.05; }
.starry-haze { position:absolute; inset:50% -15% -20%; background:radial-gradient(ellipse at 45% 50%,#bd9eb218,transparent 65%); pointer-events:none; }
.starry-speaker { position:absolute; bottom:40px; width:8%; max-width:90px; height:46%; max-height:240px; background:repeating-linear-gradient(0deg,#fff8ec06 0 1px,transparent 1px 4px),#17141a; border:2px solid #3b313d; box-shadow:8px 10px 0 #09080a; display:flex; flex-direction:column; align-items:center; justify-content:space-evenly; }
.starry-speaker-left { left:3%; transform:rotate(2deg); }
.starry-speaker-right { right:3%; transform:rotate(-2deg); }
.starry-speaker i { width:70%; aspect-ratio:1; border:1px solid #655264; border-radius:50%; background:radial-gradient(circle,#342837 0 17%,#141117 18% 50%,#332a3540 51% 60%,transparent 61%); }
.starry-speaker b { font:8px var(--mono); color:#796779; }
.starry-curtain { position:absolute; inset:0; background:#100e13; z-index:5; pointer-events:none; }
.starry-prelude { position:absolute; inset:0; z-index:6; display:flex; justify-content:center; align-items:center; flex-direction:column; gap:24px; pointer-events:none; text-align:center; }
.starry-prelude > span,.starry-prelude small { font:10px var(--mono); letter-spacing:3px; color:#cbbec8; }
.starry-prelude strong { font-size:clamp(26px,4vw,54px); line-height:1.6; letter-spacing:4px; font-weight:500; }
[data-phase='ready'] .starry-curtain,[data-phase='ready'] .starry-prelude { opacity:0; visibility:hidden; }
.starry-beat-ring {
  --ring: #ffda85;
  position:absolute;
  left: 50%; bottom:var(--light-floor);
  translate:-50% 50%;
  width: min(93%, 1120px); height:14%;
  border-radius:50%;
  border:3px solid var(--ring);
  box-shadow:0 0 15px var(--ring), inset 0 0 14px var(--ring);
  opacity:0; pointer-events:none; z-index:2;
}
[data-spotlight] .starry-beat-ring {
  --ring:var(--spot-color);
  left:var(--solo-focus); bottom:var(--solo-floor);
  width:min(51%, 630px);
}
.starry-dust { position:absolute; inset:20% 15% 10%; pointer-events:none; }
.starry-dust i { position:absolute; width:2px; height:2px; background:#fff8ec55; left:calc(var(--n) * 11%); top:calc(mod(var(--n) * 17, 70) * 1%); border-radius:50%; }
[data-lite='true'] .starry-dust { display:none; }
.starry-ready-line { display:flex; justify-content:space-between; align-items:center; gap:16px; padding:14px 32px; border-block:1px solid #fff8ec20; background:#151117; }
.starry-ready-line span { font:8px var(--mono); letter-spacing:1.5px; color:#9f8c9e; }
.starry-ready-line p { margin:0; font-size:11px; letter-spacing:1px; color:#d9cbd6; }
.starry-console { flex-shrink:0; padding:19px 32px 13px; background:#1a151e; display:grid; grid-template-columns:1fr auto; gap:14px 24px; }
.starry-light-controls { display:flex; gap:7px; align-items:center; }
.starry-control-label { font:.75rem var(--font); color:#d9cbd6; margin-right:16px; }
.starry-control-label small { display:block; margin-top:5px; font:.625rem var(--mono); letter-spacing:1px; color:#b9a8b6; }
.starry-light-controls button { border:1px solid #fff8ec25; background:transparent; color:#b8a9b7; padding:9px 15px; min-height:48px; text-align:left; }
.starry-light-controls button b { font-size:.875rem; font-weight:650; display:block; line-height:1.3; }
.starry-light-controls button small { display:block; margin-top:4px; font:.625rem var(--mono); }
.starry-light-controls button[aria-pressed='true'] { border-color:#f6c945; background:#f6c9450a; color:#f6c945; }
.starry-performance-controls { display:flex; gap:12px; align-items:center; }
#starry-beat { background:#f6c945; border:0; color:#251c12; font-size:12px; min-height:48px; }
#starry-beat { display:flex; align-items:center; gap:10px; justify-content:center; padding:8px; white-space:nowrap; }
.beat-count { display:flex; gap:3px; }
.beat-count i {
  font: bold .75rem/1 var(--mono); width:18px; height:22px;
  border:1px solid #34222255; display:grid; place-items:center;
}
.beat-count .current { background:#281728; color:#fff5e6; border-color:#281728; }
@media(max-width:359px) {
  .beat-count { gap:1px; }
  .beat-count i { width:14px; }
}
#starry-beat:active { transform:scale(.97); }
#starry-skip,#starry-replay { background:transparent; border:0; border-bottom:1px solid #fff8ec45; font-size:11px; min-height:44px; padding:10px 0; color:#e1d3de; white-space:nowrap; }
.starry-light-controls button:disabled,#starry-beat:disabled { opacity:.4; }
.starry-status { grid-column:1/-1; color:#e3d5e0; font-size:.8125rem; margin:0; line-height:1.5; min-height:20px; }
@media (min-width:1400px) { .starry-stage { --stage-inset:21%; } }
@media (max-width:900px) { .starry-console { gap:14px; padding-inline:22px; } .starry-control-label { display:none; } .starry-ready-line span:last-child { display:none; } .starry-stage { --stage-inset:11%; } .starry-topbar { padding-inline:22px; } .starry-venue b { display:none; } .starry-light-controls button { padding-inline:10px; } }
@media (max-width:600px) {
  .starry-topbar { padding:10px 16px; gap:10px; }
  .starry-venue { font-size:8px; letter-spacing:1px; gap:6px; }
  .starry-top-actions { gap:8px; }
  #starry-exit { font-size:10px; padding:8px 9px; }
  #starry-exit span { padding-left:5px; }
  .starry-house { min-height:350px; }
  .starry-stage { --stage-inset:16px; --stage-gap:5px; --light-floor:3.85rem; min-height:300px; }
  .starry-sign { top:30px; }
  .starry-sign h2 { font-size:58px; }
  .starry-sign > span { font-size:7px; letter-spacing:3px; }
  .starry-sign p { font-size:7px; letter-spacing:1px; }
  .starry-band { inset-block:135px 18px; }
  .starry-member-name { flex-direction:column; gap:3px; padding-top:8px; }
  .starry-member-name b { font-size:.75rem; white-space:nowrap; }
  .starry-member-name small { font-size:.6875rem; }
  .starry-member img { max-height:55vw; filter:brightness(var(--portrait-brightness,1)) drop-shadow(0 5px 3px #0008); }
  .starry-speaker { display:none; }
  .starry-ready-line { padding:11px 16px; text-align:center; justify-content:center; }
  .starry-ready-line span { display:none; }
  .starry-ready-line p { font-size:10px; line-height:1.6; letter-spacing:.3px; }
  .starry-console { padding:14px 16px 12px; grid-template-columns:1fr; gap:13px; }
  .starry-light-controls { display:grid; grid-template-columns:1fr 1.2fr 1fr; gap:6px; }
  .starry-light-controls button { padding:9px 7px; text-align:center; }
  .starry-light-controls button b { font-size:.8125rem; white-space:nowrap; }
  .starry-performance-controls { justify-content:space-between; }
  #starry-beat { flex:1; margin-right:15px; }
  .starry-status { font-size:.75rem; line-height:1.6; min-height:22px; }
  .starry-dust i:nth-child(even) { display:none; }
}
@media (max-width:370px) { .starry-venue { font-size:0; gap:0; letter-spacing:0; } .starry-venue i { margin-right:5px; } .starry-venue::after { content:'STARRY'; font:9px var(--mono); letter-spacing:1px; } }
@media (max-height:650px) and (min-width:601px) { .starry-house,.starry-stage { min-height:280px; } .starry-sign { top:20px; } .starry-sign h2 { font-size:56px; } .starry-band { top:110px; bottom:15px; } .starry-console { padding-block:10px; gap:8px; } .starry-ready-line { padding-block:9px; } }
[data-reduced='true'] .starry-beam,[data-reduced='true'] .starry-beam::before,[data-reduced='true'] .starry-beam::after,
[data-reduced='true'] .starry-member img,[data-reduced='true'] .starry-member-art::before { transition:none; }
[data-reduced='true'] #starry-beat:active { transform:none; }

[data-spotlight='true'] .starry-house { flex:1 0 auto; min-height:0; }
[data-spotlight='true'] .starry-stage {
  --solo-inset:clamp(22px,11vw,170px);
  --solo-focus:69%;
  --solo-floor:84px;
}
[data-spotlight='true'] .starry-stage :is(.starry-lights,.starry-speaker,.starry-sign > span,.starry-sign p) { display:none; }
[data-spotlight='true'] .starry-sign {
  inset:clamp(32px,6vh,65px) auto auto var(--solo-inset); width:auto; transform:none; text-align:left;
}
[data-spotlight='true'] .starry-sign h2 { font-size:clamp(2rem,4.6vw,4.2rem); }
.starry-solo-copy {
  position:absolute; inset:37% auto auto var(--solo-inset); max-width:39%; z-index:3;
}
.starry-solo-copy h3 {
  color:#fff8ec; margin:0; font-size:clamp(1.55rem,5vw,4.3rem); font-weight:750; line-height:1.18;
  overflow-wrap:anywhere;
}
.starry-solo-copy p {
  color:var(--spot-color); margin:9px 0 0; font-size:clamp(.95rem,2.15vw,1.55rem);
}
.starry-solo { position:absolute; inset:0; z-index:2; pointer-events:none; }
.starry-solo-lamp {
  left:var(--solo-focus); top:12px; width:23px; height:15px;
  border-bottom-color:var(--spot-color); box-shadow:0 4px 13px color-mix(in srgb,var(--spot-color) 58%,transparent);
}
.starry-solo-beam,.starry-solo-pool,.starry-solo-portrait { position:absolute; left:var(--solo-focus); transform:translateX(-50%); }
.starry-solo-beam {
  inset-block:24px var(--solo-floor); width:min(47%,630px);
  clip-path:polygon(calc(50% - 9px) 0,calc(50% + 9px) 0,100% 100%,0 100%);
  background:linear-gradient(color-mix(in srgb,var(--spot-color) 50%,transparent),
    color-mix(in srgb,var(--spot-color) 16%,transparent) 78%,color-mix(in srgb,var(--spot-color) 4%,transparent));
}
.starry-solo-pool {
  bottom:calc(var(--solo-floor) - 19px); width:min(36%,465px); height:38px;
  background:radial-gradient(ellipse,color-mix(in srgb,var(--spot-color) 34%,transparent),transparent 72%);
}
.starry-solo-portrait {
  bottom:var(--solo-floor); width:min(41%,550px); height:calc(100% - 41px - var(--solo-floor));
  object-fit:contain; object-position:center bottom; filter:drop-shadow(0 7px 8px #080608bb);
}
[data-spotlight='true'] .starry-band { inset: auto clamp(22px,15vw,230px) 17px; gap:8px; }
[data-spotlight='true'] .starry-member {
  min-height:44px; display:grid; background:#201823; align-items:stretch; transition:none;
}
[data-spotlight='true'] .starry-member:active { transform:none; }
[data-spotlight='true'] .starry-member-name {
  min-height:44px; margin:0; border-top:2px solid var(--member-color); padding:6px 3px; justify-content:center;
}
[data-spotlight='true'] .starry-member-name b { white-space:normal; }
[data-spotlight='true'] .starry-member[aria-pressed='true'] {
  background:color-mix(in srgb,var(--member-color) 17%,#201823);
}
[data-spotlight='true'] .starry-member[aria-pressed='true'] b { text-decoration:underline 2px; text-underline-offset:5px; }
[data-reduced='false'] .starry-solo { animation:starry-solo-in 140ms ease-out both; }
@keyframes starry-solo-in { from { opacity:.7; } to { opacity:1; } }
@media (max-width:600px) {
  [data-spotlight='true'] .starry-stage { --solo-inset:20px; --solo-focus:72%; --solo-floor:74px; min-height:360px; }
  [data-spotlight='true'] .starry-sign { top:36px; }
  .starry-solo-copy { inset-block-start:38%; max-width:42%; }
  .starry-solo-beam { width:55%; }
  .starry-solo-portrait { width:49%; }
  [data-spotlight='true'] .starry-band { inset-inline:16px; gap:5px; }
}

/* The lettering sits above the sight line, between the truss and the band. */
.starry-stage {
  container-type:size;
  --rim:#b297bd;
  --light-fade:.32s ease-out;
}
[data-phase="intro"] .starry-stage, [data-reduced="true"] .starry-stage { --light-fade:0s; }
[data-lighting="warm"] .starry-stage { --rim:#ffc484; }
.starry-live:not([data-spotlight]) .starry-stage::before {
  z-index:-2;
  background:
    repeating-linear-gradient(90deg,#090614ac,transparent 3.2%,#0b071122 4%,transparent 6%,#0b0711a3 8%),
    radial-gradient(ellipse at bottom,#743758,transparent 72%),
    linear-gradient(#110e19,#372749 65%,#2d1d36);
}
/* One amber wash on the curtains and boards. Leave the nameplates in the
   members' colors, and keep the solo view clear of backline and house lights. */
.starry-live:not([data-spotlight]) .starry-stage::after {
  content:''; pointer-events:none; position:absolute; inset:0; z-index:-1;
  background:
    repeating-linear-gradient(90deg,#100710a6,transparent 3.2%,#200b1122 4%,transparent 6%,#100710a6 8%) 0 0/100% 82% no-repeat,
    radial-gradient(ellipse at 50% 61%,#bc5c28,transparent 69%),
    linear-gradient(#1d100f,#68301e 70%,#341723);
  opacity:0; transition:opacity var(--light-fade);
}
.starry-live[data-lighting="warm"]:not([data-spotlight]) .starry-stage::after { opacity:1; }
.starry-live:not([data-spotlight]) .starry-floor {
  height:22%;
  background:
    repeating-linear-gradient(0deg,transparent 0 17px,#100d189c 17px 19px,#e4ceb426 19px 20px),
    linear-gradient(transparent,#110d19 75%);
}
.starry-live:not([data-spotlight]) .starry-floor span { opacity:.46; transition:opacity var(--light-fade); }
.starry-live[data-lighting="warm"] .starry-floor span { opacity:0; }
.starry-light::before {
  content:''; position:absolute; inset:auto -25% -4% -25%; height:12%;
  background:radial-gradient(ellipse,color-mix(in srgb,var(--member-color) 73%,transparent),transparent 68%);
}
[data-lighting="warm"] .starry-light::before { --member-color:#ffc266; }
.starry-light .starry-lamp { transition:border-color var(--light-fade), box-shadow var(--light-fade); }
.starry-sign h2 {
  position:relative; display:inline-block; padding-right:.64em;
  transform:skewX(-12deg) rotate(-3deg);
  letter-spacing:-.075em;
  text-shadow: .035em .045em #b83d69, .07em .09em #441531;
}
.starry-sign h2 svg { width:.76em; position:absolute; top:-.09em; right:-.08em; }
.starry-live:not([data-spotlight]) .starry-sign h2 { margin-top:10px; }
.starry-sign h2::after {
  content:''; position:absolute; inset:97% 3% auto -1%;
  height:.13em; background:#ffdf7a;
  clip-path:polygon(0 74%,21% 30%,100% 0,42% 60%,65% 56%,10% 100%,18% 73%);
}
.starry-live:not([data-spotlight]) .starry-sign { top:24px; }
.starry-live:not([data-spotlight]) .starry-sign h2 { font-size:min(16vw,15cqh,6.25rem); }
.starry-sign p { margin-top:1.6em; font-weight:600; color:#fff1dd; }
.starry-live:not([data-spotlight]) .starry-band { top:calc(15cqh + 83px); }
.starry-stage::before {
  content:''; position:absolute; inset:0 0 18%;
  background: repeating-linear-gradient(90deg,#0b0711a3,transparent 3.2%,#0b071122 4%,transparent 6%,#0b0711a3 8%),
    radial-gradient(ellipse at bottom,#482743 0%,transparent 79%);
}
.starry-truss { background-color:#110f17; }
.starry-light .starry-lamp {
  border-bottom:4px solid color-mix(in srgb, var(--member-color), white);
  box-shadow:0 4px 15px var(--member-color);
}
[data-lighting='warm'] .starry-light .starry-lamp { --member-color:#ffde8f; }
[data-lighting='colors'] .starry-beam { opacity:1; }
.starry-beam { inset-inline:-22%; }
.starry-member-art::before { opacity:1; }
.starry-member-name { background:#140e18bf; padding-block:9px; border-top:2px solid var(--member-color); }
.starry-live:not([data-spotlight]) .starry-band { bottom:10px; }
.starry-light::after {
  content:''; position:absolute; inset:auto 1% 18% 1%; height:10px;
  background:radial-gradient(circle, #fffcea 0 1px,var(--member-color) 1px 2px, transparent 3px) 50% 0 / 17px 10px;
  filter:drop-shadow(0 0 5px var(--member-color)); opacity:.8;
}
[data-lighting='warm'] .starry-light::after { --member-color:#ffde8f; }
.starry-speaker { background:#140d17; box-shadow:inset 0 0 0 4px #352939; }
.starry-speaker i { background:repeating-radial-gradient(circle,#211920 0 5%,#4e3d4b 6%,#1a151d 8%); }
.starry-solo-copy { top:32%; }
.solo-tag { display:inline-block; background:var(--spot-color); color:#180e1c; font:bold clamp(.67rem,1.2vw,.88rem)/1.6 var(--mono); padding:2px 8px; transform:rotate(-3deg); margin-bottom:14px; }
.solo-line { font-size:clamp(.82rem,1.6vw,1.25rem); line-height:1.65; color:#f8eade; margin-top:1.15em; max-width:16em; text-wrap:balance; }
.solo-print {
  position:absolute; top:15%; right:4%; color:transparent;
  -webkit-text-stroke:1px var(--spot-color);
  font:italic 900 min(22cqh,17vw)/1 Arial,sans-serif; opacity:.23;
  letter-spacing:-.07em; transform:rotate(-7deg);
}
@media (max-width:600px) {
  .starry-solo-copy { top:33%; }
  .solo-print { top:20%; right:8%; font-size:14vw; }
  .starry-live:not([data-spotlight]) .starry-sign { top:8cqh; }
  .starry-sign p { font-size:9px; }
  .starry-member img { max-height:58vw; }
  .starry-status { font-size:11px; }
}
@media (max-height:700px) {
  .starry-live:not([data-spotlight]) .starry-sign { top:13px; }
  .starry-sign > span { display:none; }
  .starry-live:not([data-spotlight]) .starry-band { top:calc(15cqh + 58px); }
  .starry-solo-copy { top:33%; }
  .solo-tag { margin-bottom:6px; }
  .solo-line { font-size:.8rem; margin-top:.5em; }
}
.studio-door { display:flex; align-items:center; justify-content:center; min-height:44px; color:#ffda85; font-size:.86rem; white-space:nowrap; }
.studio-door:hover { text-decoration:underline; }
@media(max-width:600px) {
  .starry-topbar:has(.studio-door) .starry-venue { display:none; }
  .studio-door { font-size:.78rem; }
}
</style>

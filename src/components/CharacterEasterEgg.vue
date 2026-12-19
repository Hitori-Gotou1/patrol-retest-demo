<script setup>
import {motionPreference as createMotionQuery} from '../room/preferences.js';
import { computed, ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { gsap } from 'gsap';
import { characterReactions, easterEggSettings as settings } from '../data/interactions.js';
import { createInteractionCounter } from '../composables/interactionCounter.js';

const props = defineProps({ member: { type: Object, required: true }, blocked: Boolean, figure: { type: Function, required: true } });
const emit = defineEmits(['message']);
const root = ref(null), portrait = ref(null), box = ref(null), effects = ref(null);
const state = ref('idle');
const inBox = computed(() => ['hiding', 'boxed', 'returning'].includes(state.value));
const boxHint = computed(() => ({
  hiding: '等、等一下！让我先躲一小会儿……',
  boxed: '纸箱里暂时安全。轻点纸箱，叫我出来吧。',
  returning: '出来了……今天也勇敢了一点点。'
})[state.value]);
const counter = createInteractionCounter(settings);
let animation, timer, media, observer, disposed = false, lastLine = -1;
const asset = path => `${import.meta.env.BASE_URL}${path}`;

function clearAnimation() {
  animation?.kill(); animation = null;
  clearTimeout(timer); timer = null;
  if (props.figure()) gsap.set(props.figure(), { clearProps: 'transform,opacity,visibility,clipPath' });
  if (box.value) gsap.set(box.value, { clearProps: 'transform,opacity,visibility' });
  if (effects.value) gsap.set(effects.value.children, { clearProps: 'transform,opacity,visibility' });
}
function reset() {
  clearAnimation(); counter.reset();
  state.value = 'idle'; emit('message', '');
}
function randomLine() {
  const lines = characterReactions[props.member.id];
  // 尽量不连续抽到相同台词，所有句子均为本站原创互动文案。
  const index = (lastLine + 1 + Math.floor(Math.random() * (lines.length - 1))) % lines.length;
  lastLine = index; return lines[index];
}
async function hideInBox() {
  // autoAlpha 隐藏人物时浏览器可能先移走焦点，因此在退场前记录意图。
  const restoreFocus = portrait.value?.contains(document.activeElement);
  state.value = 'hiding'; emit('message', '');
  await nextTick();
  if (disposed || props.blocked || state.value !== 'hiding') return;
  const complete = () => {
    state.value = 'boxed';
    // 仅在键盘焦点原本位于人物上时移交焦点，不打断其他操作。
    if (restoreFocus && (document.activeElement === document.body || portrait.value?.contains(document.activeElement))) nextTick(() => box.value?.focus({ preventScroll: true }));
  };
  if (media?.matches) {
    gsap.set(props.figure(), { autoAlpha: 0 }); complete(); return;
  }
  // 本层仅控制彩蛋容器；外面的转场、漂浮、视差容器不被覆盖。
  animation = gsap.timeline({ onComplete: complete });
  animation.to(props.figure(), { x: 4, duration: .055, repeat: 5, yoyo: true })
    .fromTo(box.value, { y: 110, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .4, ease: 'back.out(1.25)' }, .15)
    .to(props.figure(), { yPercent: 46, scale: .92, autoAlpha: 0, clipPath: 'inset(0 0 62% 0)', duration: .45, ease: 'power2.in' }, .32)
    .to(box.value, { rotation: 3, duration: .09, repeat: 3, yoyo: true }, .8)
    .set(box.value, { rotation: 0 });
}
function trigger() {
  if (props.blocked || document.hidden || disposed || inBox.value) return;
  const kind = props.member.id === 'hitori' ? counter.hit() : 'reacting';
  if (!kind) return;
  clearAnimation();
  if (props.member.id === 'hitori' && kind === 'box') { hideInBox(); return; }
  state.value = kind;
  emit('message', randomLine());
  if (!media?.matches) {
    const id = props.member.id;
    animation = gsap.timeline();
    if (id === 'hitori') animation.to(props.figure(), { x: kind === 'panic' ? 5 : 2, duration: .065, repeat: 5, yoyo: true }).to(props.figure(), { x: 0, duration: .12 });
    else if (id === 'nijika') animation.to(props.figure(), { y: -9, duration: .16, ease: 'power2.out' }).to(props.figure(), { y: 0, duration: .3, ease: 'back.out(1.3)' });
    else if (id === 'ryo') animation.to(props.figure(), { x: -4, rotation: -.5, duration: .25 }).to(props.figure(), { x: 0, rotation: 0, duration: .4 });
    else animation.to(props.figure(), { scale: 1.025, duration: .18 }).to(props.figure(), { scale: 1, duration: .4, ease: 'back.out(1.5)' });
    animation.fromTo(effects.value.children, { scale: .55, opacity: 0, y: 8 }, { scale: 1.15, opacity: .8, y: -5, duration: .35, stagger: .05 }, 0)
      .to(effects.value.children, { opacity: 0, y: -16, duration: .5, stagger: .04 }, .55);
  }
  timer = setTimeout(() => { clearAnimation(); state.value = 'idle'; emit('message', ''); }, settings.durationMs);
}
async function release() {
  if (!['hiding', 'boxed'].includes(state.value) || props.blocked) return;
  const restoreFocus = document.activeElement === box.value;
  clearAnimation(); state.value = 'returning';
  const complete = () => {
    reset();
    if (restoreFocus) nextTick(() => { if (!disposed && !props.blocked) portrait.value?.querySelector('button')?.focus({ preventScroll: true }); });
  };
  if (media?.matches) { complete(); return; }
  animation = gsap.timeline({ onComplete: complete })
    .to(box.value, { y: 70, autoAlpha: 0, duration: .25 })
    .fromTo(props.figure(), { y: 35, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .42, ease: 'power2.out' }, .1);
}
function hidden() { if (document.hidden) reset(); }
watch(() => [props.member.id, props.blocked], reset, { flush: 'sync' });
onMounted(() => {
  media = createMotionQuery();
  media.addEventListener('change', reset);
  document.addEventListener('visibilitychange', hidden);
  observer = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) reset(); });
  observer.observe(root.value);
});
onBeforeUnmount(() => { disposed = true; reset(); observer?.disconnect(); media?.removeEventListener('change', reset); document.removeEventListener('visibilitychange', hidden); });
defineExpose({ trigger, reset, inBox });
</script>

<template>
  <div ref="root" class="character-easter-egg" :class="{ 'in-box': inBox }" :data-state="state" :data-kind="member.id">
    <div ref="portrait" class="cast-easter-portrait" :inert="state === 'boxed' || undefined"><slot /></div>
    <div ref="effects" class="egg-marks" aria-hidden="true">
      <i class="egg-ring"></i><span>{{ member.id === 'kita' ? '✦' : member.id === 'nijika' ? '♩' : member.id === 'ryo' ? '≈' : '〃' }}</span><span>{{ member.id === 'kita' ? '✧' : member.id === 'nijika' ? '♪' : member.id === 'ryo' ? '≋' : '！' }}</span>
    </div>
    <p class="egg-box-hint" :class="{ 'visually-hidden': !boxHint }" role="status">{{ boxHint }}</p>
    <button v-show="inBox" id="character-box" ref="box" class="egg-box" type="button" aria-label="轻点纸箱，让后藤一里重新出现" :disabled="state === 'returning'" @click.stop="release" @pointerdown.stop @pointerup.stop><img :src="asset(settings.boxAsset)" alt="写着ひとり的纸箱" width="320" height="220"><span>轻点，叫我出来 ↗</span></button>
  </div>
</template>

<style scoped>
.character-easter-egg,.cast-easter-portrait{position:absolute;inset:0;transform-origin:50% 80%}
.egg-marks{position:absolute;inset:0;pointer-events:none;color:var(--cast-deep)}
.egg-marks>*{position:absolute;opacity:0}
.egg-ring{width:65%;aspect-ratio:1;border:2px solid currentColor;border-radius:50%;left:17%;top:22%}
.egg-marks span{font-size:48px;left:15%;top:30%;font-style:normal}.egg-marks span:last-child{left:auto;right:13%;top:16%}
[data-kind=ryo] .egg-ring{border-radius:0;height:40px;top:40%;border-inline:0;border-width:1px}
[data-kind=nijika] .egg-marks span{width:44px;height:44px;display:grid;place-items:center;font-size:24px;border:2px solid currentColor;border-radius:50%}
[data-state=panic] .egg-ring{border-style:dashed}
.character-easter-egg.in-box {
  display: grid; grid-template-rows: auto minmax(0, 1fr); justify-items: center;
  gap: 14px; align-content: center; max-height: 400px; margin-block: auto;
}
.egg-box-hint:not(:empty) {
  position: relative; z-index: 4; max-width: min(95%, 22em); margin: 0;
  padding: 10px 16px; background: var(--cast-paper); color: var(--cast-ink);
  border: 1px solid currentColor; box-shadow: 3px 3px 0 var(--cast-deep);
  font-size: .875rem; line-height: 1.5; text-align: center; text-wrap: balance; pointer-events: none;
}
.egg-box-hint:not(:empty)::after {
  content: ''; position: absolute; bottom: -6px; left: 50%; width: 10px; height: 10px;
  background: var(--cast-paper); border-right: 1px solid; border-bottom: 1px solid;
  transform: translateX(-50%) rotate(45deg);
}
.egg-box {
  position: relative; z-index: 5; width: min(100%, 380px); min-height: 0;
  border: 0; padding: 0; background: none; transform-origin: 50% 85%;
  display: grid; grid-template-rows: minmax(0, 1fr) auto; justify-items: center; gap: 10px;
}
.egg-box img { width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 5px 0 #422c2917); }
.egg-box span { padding: 7px 14px; font-size: .875rem; background: #382538; color: #fff4ec; font-weight: 650; }
@media (max-width: 50rem) {
  .character-easter-egg.in-box { bottom: -18px; gap: 10px; }
  .egg-box-hint:not(:empty) { font-size: .72rem; padding: 5px 7px; }
  .egg-marks span { font-size: 32px; }
  .egg-box { gap: 6px; }
  .egg-box span { padding: 5px 9px; font-size: .75rem; }
}
</style>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import members from '../data/characters.json' with { type: 'json' };
import { useSceneMotion } from '../composables/useSceneMotion.js';
import { useInteractionAudio } from '../composables/useInteractionAudio.js';
import { site, assetUrl } from '../data/site.js';
import OpeningLettering from './OpeningLettering.vue';

const emit = defineEmits(['cue', 'knock']);
function cue() { if (member.value) emit('cue', member.value.id); }
const root = ref(null);
const { active, visible, reduced } = useSceneMotion(root, { entrance: false });
const audio = useInteractionAudio('opening');
const backgroundVideo = ref(null);
const failedVideo = ref(false);
const struck = ref(0);
const choice = ref(-1);
const member = computed(() => members[choice.value]);
function followMember(index) {
  choice.value = index;
  cue();
}
const intro = ref(false);
const ringing = ref(false);

// Start before first paint. An observer-triggered entrance flashes the finished lettering first.
onMounted(() => { intro.value = !reduced.value && !document.hidden; });
watch(visible, showing => { if (!showing) audio.stop(); });
watch(active, running => {
  if (!running) {
    intro.value = false;
    ringing.value = false;
  }
  const video = backgroundVideo.value;
  if (!video) return;
  if (running) video.play().catch(() => { failedVideo.value = true; });
  else video.pause();
}, { flush: 'post' });

function strum() {
  intro.value = false;
  struck.value++;
  followMember((choice.value + 1) % members.length);
  ringing.value = active.value;
  audio.stop();
  audio.play('chord');
}
</script>
<template>
  <section id="home" ref="root" class="hero scene" data-scene-name="开场" aria-labelledby="hero-title" :class="{ intro }">
    <div class="hero-backdrop">
      <img id="hero-image" :src="assetUrl(site.cover)" :alt="site.coverAlt" fetchpriority="high" width="1672" height="940">
      <video v-if="site.backgroundVideo && !failedVideo && !reduced" ref="backgroundVideo" class="hero-background-video" :src="assetUrl(site.backgroundVideo)" :poster="assetUrl(site.cover)" muted loop playsinline aria-hidden="true" @error="failedVideo = true"></video>
      <div :key="struck" class="footlights" :class="{ encore: ringing }" @animationend="intro = ringing = false" aria-hidden="true"></div>
    </div>
    <div class="studio-passes">
    <RouterLink class="studio-pass" to="/studio">
      <svg width="25" height="25" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <path d="m14 2 11 6v12l-11 6-11-6V8zM3 8l11 6 11-6m-11 6v12M8 5l11 6v6"/>
      </svg>3D 排练室 <b aria-hidden="true">↗</b>
    </RouterLink>
    <RouterLink class="house-pass" to="/studio?scene=home">
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <path d="M3 20V9l9-7 9 7v11h-6v-7H9v7Z"/>
      </svg>一里的家 <b aria-hidden="true">↗</b>
    </RouterLink>
    </div>
    <div class="hero-content scene-inner">
      <p class="venue"><i aria-hidden="true"></i>下北泽 · STARRY <span lang="ja">ひとりじゃない。</span></p>
      <h1 id="hero-title">
        <span class="visually-hidden">把心跳，弹给世界听。</span>
        <OpeningLettering :class="{ writing: intro }" />
      </h1>
      <p class="hero-description">平时，想躲进纸箱。上台，想被你听见。<span class="verse"><br>从一个人的练习，到四个人的舞台，<br>这里收藏后藤一里的每一点勇气。</span></p>
      <div class="hero-actions">
        <RouterLink class="button button-pink" @click.left.exact="cue" :to="{path:'/',hash:'#about'}">
          走近结束乐队<span aria-hidden="true">↓</span>
        </RouterLink>
        <RouterLink class="text-link" @click.left.exact="emit('knock')" :to="{path:'/',hash:'#theater'}">
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
            <path d="M3 8l9-4 9 4v11l-9 3-9-3zM3 8l9 3 9-3m-9 3v11M7 6l9 3v4"/>
          </svg>敲敲她的纸箱
        </RouterLink>
      </div>
    </div>
    <div class="instrument">
      <button type="button" class="pick" aria-label="拨一下吉他" @click="strum">
        <svg v-if="ringing" :key="struck" class="ring" aria-hidden="true" viewBox="-240 -100 480 200" fill="none">
          <g stroke-width="2.5" stroke-linecap="round">
            <path stroke="#ff8eb9" d="M-237 0Q-112 -118 0 0T237 0"/>
            <path stroke="#ffdb68" d="M-237 0Q-112 -69 0 0T237 0"/>
            <path stroke="#9fe9ff" d="M-237 0Q-112 84 0 0T237 0"/>
            <path stroke="#ff7067" d="M-237 0Q-112 138 0 0T237 0"/>
          </g>
          <path fill="#fff5c4" d="M-125 -82q2 17 18 20-16 1-18 20-1-17-18-20 16-2 18-20M94 -54q3 20 22 23-20 2-22 22-2-19-21-22 19-3 21-23M-77 31q1 12 12 14-11 2-12 14-2-13-13-14 11-1 13-14"/>
        </svg>
        <svg class="plectrum" aria-hidden="true" viewBox="0 0 60 60">
          <path :fill="member?.theme.primary || '#ffe188'" stroke="#fff6dc" stroke-width="2" d="M10 16C18 5 48 2 53 15S40 53 32 54 1 28 10 16Z"/>
          <path fill="#351f30" d="M30 11Q32 24 45 25 32 28 32 43 28 28 15 28 29 24 30 11"/>
        </svg>
        <span>{{ struck ? '再拨一下' : '拨一下' }}</span>
      </button>
      <span class="visually-hidden" role="status">{{ member ? `拨片换成了${member.name}的应援色` : '' }}</span>
    </div>
    <div class="hero-bottom">
      <div class="band-preview" role="group" aria-label="直接走近一位成员">
        <RouterLink v-for="(person, index) in members" :key="person.id" :to="{ path:'/', hash:'#about' }"
          class="band-pass" :class="{ lit: member === person }" :style="{ '--color':person.theme.primary }"
          :aria-label="`走近${person.name}`" @click.left.exact="followMember(index)">
          <i>
            <img :src="assetUrl(person.thumbnail)" :style="{ objectPosition:person.portraitLayout.thumbnailPosition, transform:'scale('+person.portraitLayout.thumbnailScale+')', transformOrigin:person.portraitLayout.thumbnailOrigin }" alt="" width="44" height="44" decoding="async" fetchpriority="low">
          </i>
          <span>{{ person.givenName }}</span>
        </RouterLink>
      </div>
      <RouterLink :to="{path:'/',hash:'#about'}" class="scroll-cue" @click.left.exact="cue">
        <span>下一幕 <b>{{ member?.name || '结束乐队' }}</b></span><span aria-hidden="true">↓</span>
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
.hero.scene {
  --poster-edge: clamp(36px, 8vw, 126px);
  padding-inline: var(--poster-edge);
  padding-block: 130px 112px;
  background: #141019;
}
.hero.scene::after {
  content: "";
  position: absolute;
  inset: 86px 35px 34px;
  border: 1px solid #efbfd344;
  pointer-events: none;
  z-index: -1;
}
.hero-backdrop, .instrument { position: absolute; inset: 77px 0 0; container-type: size; }
.hero-backdrop :is(img, video) { object-position: 68% 22%; }
.hero-backdrop img { filter: brightness(1.13) saturate(1.08); }
.hero-backdrop::after {
  background:
    linear-gradient(90deg, #120d19f2, #170f1dc7 24%, #1a101f52 44%, transparent 60%),
    linear-gradient(0deg, #17101dd6, transparent 27%);
}
.hero .venue {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0;
  font: 600 .82rem var(--mono);
  letter-spacing: .13em;
  color: #ffe2ef;
}
.venue i { width: 8px; height: 8px; border-radius: 50%; background: #ff799d; box-shadow: 0 0 12px #f9519e; }
.venue span { display: flex; gap: 15px; align-items: center; font-size: .82em; }
.venue span::before { content: ''; width: 40px; height: 1px; background: #facada99; }
.hero.scene h1 {
  width: min(45vw, 76svh, 690px);
  margin: 0 0 0 -1.2vw;
  line-height: 1;
}
.hero.scene .hero-description { color: #f9e6ed; margin: 17px 0 24px; line-height: 1.8; }
.hero.scene .button {
  background: #ffabc8;
  color: #2a1324;
  gap: 18px;
  padding: 0 14px 0 20px;
  font-size: .92rem;
  min-height: 50px;
}
.hero .button span { border-left: 1px dashed #46243aa6; padding-left: 13px; font: bold 1.3rem var(--mono); }
.hero.scene .text-link { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: #fff0ef; text-decoration: none; }
.hero .text-link:hover { text-decoration: underline; text-underline-offset: 5px; }

.instrument { pointer-events: none; z-index: 3; }
.pick {
  /* Anchor to the strings in the 1672 × 940 cover, including object-fit cropping. */
  position: absolute;
  top: calc(22% + max(34cqh, 19.12cqw));
  left: calc(68% + max(4cqw, 7.12cqh));
  translate: -50% -50%;
  display: grid;
  place-items: center;
  width: 60px;
  height: 60px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #29142670;
  color: #fff9ec;
  box-shadow: 0 0 0 1px #fff6d9ad, 0 0 26px #ffbd7573;
  cursor: pointer;
  pointer-events: auto;
}
.plectrum { width: 80%; rotate: -12deg; transition: rotate .2s; }
.pick:hover .plectrum { rotate: 8deg; }
.pick span {
  position: absolute;
  top: 100%;
  margin-top: 7px;
  padding: 3px 10px;
  background: #1c1024d9;
  border-radius: 18px;
  white-space: nowrap;
  font-size: 12px;
  letter-spacing: .1em;
}
.ring { position: absolute; width: clamp(270px, 45vw, 740px); max-width: none; rotate: -11deg; opacity: 0; pointer-events: none; }
.footlights {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 90% 3%, #fff7caa1, #ff97ca4d 15%, transparent 45%),
    conic-gradient(from 186deg at 90% 3%, transparent, #ffd0a658 19deg, transparent 27deg, #ffafd235 40deg, transparent 53deg);
  opacity: .19;
}
@keyframes lights { 0% {opacity: 0} 27% {opacity: .93} }
@keyframes ring-out {
  0% { opacity: 0; transform: scale(.1,.2); }
  18% { opacity: 1; transform: scale(.62,1); }
  100% { opacity: 0; transform: scale(1,1.16); }
}
@keyframes vibrate {
  0% { transform: scaleY(0); }
  20% { transform: scaleY(1); }
  40% { transform: scaleY(-.65); }
  60% { transform: scaleY(.4); }
  80% { transform: scaleY(-.15); }
  100% { transform: scaleY(0); }
}
.hero[data-ambient="running"] .ring { animation: ring-out .75s ease-out; }
.hero[data-ambient="running"] .ring g { animation: vibrate .68s ease-in-out both; }
.hero[data-ambient="running"] .footlights.encore,
.hero.intro .footlights { animation: lights .92s ease-out; }
.hero-bottom {
  inset:auto var(--poster-edge) 46px;
  max-width:1180px; margin-inline:auto; gap:20px;
  align-items:center; justify-content:flex-start;
}
.hero-bottom .scroll-cue { gap:10px; color:#f6dfea; text-decoration:none; }
.scroll-cue > span:first-child { font-size:.73rem; line-height:1.5; }
.scroll-cue b { display:block; font-size:.89rem; color:#fff6ec; }
.band-preview { display:flex; gap:7px; }
.band-pass {
  position:relative; display:flex; align-items:center; gap:7px; padding-right:9px;
  color:#fff9f0; font-size:.85rem; font-weight:700; text-decoration:none;
  background:#261c2aeb; border:1px solid color-mix(in srgb,var(--color) 64%,#322233);
}
.band-pass i {
  height:46px; width:46px; display:block; overflow:hidden; background:var(--color);
  clip-path:polygon(0 0,100% 0,90% 100%,0 100%);
}
.band-pass img { display:block; width:100%; height:100%; object-fit:cover; }
.band-pass.lit { background:var(--color); border-color:#fff6d7; color:#231827; }
.band-pass.lit::before {
  content:""; position:absolute; top:-10px; left:calc(50% - 6px);
  border:6px solid transparent; border-top-color:var(--color);
}
.hero-bottom a:focus-visible { outline:2px solid #fff4bf; outline-offset:3px; }
@media(hover:hover) {
  .band-pass:hover { border-color:#fff6d7; box-shadow:0 3px var(--color); }
  .hero-bottom .scroll-cue:hover b { text-decoration:underline; text-underline-offset:4px; }
}
@media(max-width:900px) {
  .hero-bottom { right:78px; gap:clamp(6px,2.8vw,17px); }
  .band-preview { gap:clamp(3px,1.3vw,7px); }
  .band-pass { flex-direction:column; gap:0; padding-right:0; font-size:.71rem; line-height:1.6; }
  .band-pass i { width:clamp(42px,11vw,51px); height:35px; clip-path:none; }
  .scroll-cue > span:first-child { font-size:.7rem; }
  .scroll-cue b { font-size:.76rem; white-space:nowrap; }
  .hero-bottom .scroll-cue { gap:4px; }
}
@media(max-width:388px) {
  .scroll-cue b { position:absolute; clip-path:inset(50%); }
  .hero-bottom .scroll-cue { min-width:39px; justify-content:center; flex-direction:column; gap:0; line-height:1.15; }
  .hero-bottom { right:70px; gap:4px; }
  .band-preview { gap:3px; }
}
@media(min-width:761px) and (max-height:760px) {
  .hero.scene { padding-block: 95px 110px; }
  .hero-bottom { bottom: 42px; }
}

@media (max-width: 760px) {
  .hero.scene {
    --poster-edge: clamp(18px, 6vw, 33px);
    min-height: max(710px, 100svh);
    padding-block: clamp(332px, 48svh, 570px) 90px;
    align-items: flex-start;
  }
  .hero.scene::after { inset: 112px 11px 13px; border-color: #d795b239; }
  .hero-backdrop, .instrument { inset: 104px 0 auto; height: clamp(357px, 57svh, 626px); }
  .hero-backdrop :is(img, video) { object-position: 74% 0%; }
  .hero-backdrop::after {
    background: linear-gradient(0deg, #141019 1%, #16101bb8 21%, #1b111e16 44%, transparent 74%);
  }
  .pick { top: max(56cqh, 31.48cqw); width: 47px; height: 47px; left: calc(74% - max(2cqw, 3.56cqh)); }
  .pick span { margin-top: 3px; font-size: 11px; }
  .hero-content { padding-block: 0; }
  .hero .venue { gap: 8px; font-size: .7rem; text-shadow: 1px 1px 4px #170e19; }
  .venue span { display: none; }
  .hero.scene h1 { width: min(90vw, 46svh, 478px); margin: 0 0 0 -2vw; }
  .hero.scene .hero-description { margin: 10px 0 16px; font-size: .84rem; line-height: 1.62; }
  .hero.scene .hero-actions { gap: 7px 18px; }
  .hero.scene .button { padding: 0 12px; gap: 10px; font-size: .85rem; min-height: 46px; }
  .hero .button span { padding-left: 9px; font-size: 1rem; }
  .hero.scene .text-link { gap: 5px; }
  .text-link svg { width: 20px; }
  .hero-bottom { bottom: 17px; }
}
@media(max-width:350px) {
  .hero.scene .hero-actions { gap: 12px; }
  .text-link svg { display: none; }
  .hero.scene .button { padding-inline: 10px; gap: 8px; }

}
@media (max-width:760px) and (max-height:720px) {
  .hero.scene { padding-top: 320px; min-height: max(678px, 100svh); }
  .hero-backdrop, .instrument { height: 350px; }
  .hero.scene h1 { width: min(86vw, 304px); margin-top: 13px; }
  .hero.scene .hero-description { margin: 7px 0 12px; }
}
@media (max-width:480px) and (max-height:705px) {
  .hero.scene { min-height:100svh; padding-block:clamp(274px,44svh,310px) 83px; }
  .hero-backdrop, .instrument { height:clamp(264px,46svh,325px); }
  .hero.scene h1 { width:min(82vw,39svh); margin-top:10px; }
  .hero.scene .hero-description { margin:6px 0 9px; line-height:1.5; }
  .hero-bottom { bottom:13px; }
}
@media (max-width:760px) and (min-aspect-ratio: 6/5) {
  .hero.scene { padding-top: 125px; min-height: 490px; }
  .hero-backdrop, .instrument { height: auto; bottom: 0; }
  .hero-backdrop::after { background: linear-gradient(90deg, #141019f5, #17101ebd 37%, transparent 69%); }
  .hero.scene h1 { width: 44vw; margin-top: 0; }
}
/* A short landscape screen has only 218–460px below the navigation.
   Keep the actions and member row in flow so enlarged text can still wrap. */
@media (min-width:540px) and (max-height:560px) and (min-aspect-ratio: 6/5) {
  .hero.scene {
    --masthead:77px;
    --poster-edge:clamp(24px, 5vw, 68px);
    flex-direction:column;
    align-items:flex-start;
    justify-content:center;
    min-height:100svh;
    gap:clamp(6px, 2.4svh, 14px);
    padding-block:calc(var(--masthead) + 9px) 10px;
  }
  .hero.scene::after { inset:calc(var(--masthead) + 5px) 10px 5px; }
  .hero-backdrop, .instrument {
    inset:var(--masthead) 0 0 auto;
    width:min(100%, (100svh - var(--masthead)) * 2.83);
    height:auto;
  }
  .hero-backdrop :is(img, video) { object-position:72% 3%; }
  .hero-backdrop::after { background:linear-gradient(90deg,#141019,#17101edb 26%,#17101e66 46%,transparent 64%); }
  .pick { left:72%; top:calc(3% + max(53cqh, 29.8cqw)); width:46px; height:46px; }
  .pick span { left:100%; top:50%; translate:4px -50%; margin:0; padding-inline:6px; font-size:.68rem; }
  .hero-content { padding-block:0; }
  .hero .venue { font-size:.68rem; gap:8px; }
  .hero.scene h1 { width:min(44vw, (100svh - var(--masthead) - 166px) * 1.86); margin:0 0 0 -1.6vw; }
  .hero.scene .hero-description { margin:3px 0 7px; font-size:.82rem; line-height:1.42; }
  .hero-description .verse { display:none; }
  .hero.scene .hero-actions { gap:14px; }
  .hero.scene .button { min-height:44px; padding-inline:12px; gap:9px; font-size:.85rem; }
  .hero .button span { padding-left:9px; font-size:1rem; }
  .hero.scene .text-link { gap:4px; }
  .hero-bottom { position:static; width:100%; gap:15px; }
  .band-preview { gap:5px; }
  .band-pass { flex-direction:column; min-height:46px; padding:0; gap:0; font-size:.71rem; line-height:1.4; }
  .band-pass i { width:clamp(42px,6vw,56px); height:clamp(28px,8svh,38px); clip-path:none; }
  .hero-bottom .scroll-cue { gap:4px; min-height:44px; }
  .scroll-cue b { font-size:.8rem; }
}
@media (min-width:540px) and (max-width:760px) and (max-height:560px) and (min-aspect-ratio: 6/5) {
  .hero.scene { --masthead:102px; }
}
@media (min-width:540px) and (max-height:359px) and (min-aspect-ratio: 6/5) {
  .hero .venue, .hero.scene .hero-description { display:none; }
  .hero.scene h1 { width:min(41vw, (100svh - var(--masthead) - 124px) * 1.88); margin-bottom:4px; }
}
@media (forced-colors: active) {
  .hero.scene h1 svg { display: none; }
  .hero.scene h1 span { position: static; clip-path: none; white-space: normal; font-size: 2rem; }
}
.studio-passes {
  position:absolute; z-index:2; top:109px; right:clamp(52px,5vw,96px);
  display:grid; transform:rotate(2deg); font-size:.91rem;
  background:#24172cef; color:#fff6e5; border:1px solid #ffd895; box-shadow:3px 3px #ff91b2;
}
.studio-passes a {display:flex;align-items:center;gap:8px;padding:3px 11px;min-height:44px;font-weight:700;}
.studio-passes b {margin-left:auto;}
.studio-passes svg,.studio-passes b {color:#ffdb7b;}
.studio-passes .house-pass {border-top:1px dashed #ffc7c684;}
.studio-passes .house-pass :is(svg,b) {color:#ffadce;}
.studio-passes a:hover {background:#553047;}
@media(max-width:760px) {
  .studio-passes {top:122px;right:auto;left:var(--poster-edge);font-size:.76rem;transform:rotate(-3deg);}
  .studio-passes a {gap:5px;padding-inline:7px;}
  .studio-passes svg {width:18px;}
}
@media(max-height:560px) and (min-aspect-ratio:6/5) {
  .studio-passes {top:calc(var(--masthead,102px) + 10px);left:auto;right:17px;font-size:.7rem;transform:none;}
  .studio-passes a {gap:4px;padding:3px 6px;}
  .studio-passes svg {width:16px;}
}
</style>

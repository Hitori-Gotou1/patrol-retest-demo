<script setup>
import { pitches } from './parkState.js';
import { pitchColors } from './tapes.js';
defineProps({park:Object,desktop:Boolean,looking:Boolean,busy:Boolean});
defineEmits(['act']);
</script>

<template>
  <section class="paper-park" :class="{still:park.reduced}" aria-label="八拍游乐园">
    <div :key="park.view+park.seat" class="park-cut" aria-hidden="true"></div>
    <header>
      <button type="button" data-park-action="close" aria-keyshortcuts="G" @click="$emit('act','close')">
        ‹ 合上 <kbd v-if="desktop">G</kbd>
      </button>
      <h2><small>★　HITORI PARK　★</small>八拍游乐园</h2>
      <button v-if="desktop" type="button" class="park-mouse" aria-keyshortcuts="Q" @click="$emit('act','cursor')">
        <kbd>Q</kbd>{{ looking?'释放鼠标':'恢复转向' }}
      </button>
      <button type="button" data-park-action="light" aria-keyshortcuts="L" :aria-pressed="park.night" @click="$emit('act','light')">
        <kbd v-if="desktop">L</kbd>{{ park.night?'☀ 日场':'☾ 夜场' }}
      </button>
      <button type="button" data-park-action="photo" aria-keyshortcuts="C" :disabled="busy||park.closing" @click="$emit('act','photo')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg>拍照<kbd v-if="desktop">C</kbd>
      </button>
    </header>
    <div class="park-dock">
      <div class="park-stubs" role="group" aria-label="按八拍选座">
        <p aria-live="polite">{{ park.view==='ride'?'第 '+(park.seat+1)+' 节座舱　·　'+(pitches[park.notes[park.seat]]||'休止'):desktop?'数字 1 – 8 选座':'点一拍坐进对应的座舱' }}</p>
        <button v-for="(n,i) in park.notes" :key="i" type="button" :data-cabin="i+1" :aria-keyshortcuts="String(i+1)"
          :aria-label="'坐进第'+(i+1)+'节座舱，'+(n?pitches[n]:'休止')" :aria-pressed="park.view==='ride'&&i===park.seat"
          :style="{'--paper':pitchColors[n]||'#c6bdd7'}" @click="$emit('act',i)">
          <small>0{{ i+1 }}</small>{{ pitches[n] }}
        </button>
      </div>
      <div class="park-modes">
        <button type="button" data-park-action="ride" aria-keyshortcuts="V" :aria-pressed="park.view==='ride'" @click="$emit('act','ride')">
          <kbd v-if="desktop">V</kbd>{{ park.view==='ride'?'下摩天轮':'坐摩天轮' }}
        </button>
        <button type="button" data-park-action="horses" aria-keyshortcuts="R" :aria-pressed="park.view==='horses'" @click="$emit('act','horses')">
          <kbd v-if="desktop">R</kbd>{{ park.view==='horses'?'看全园':'看木马' }}
        </button>
        <button type="button" data-park-action="run" aria-keyshortcuts="F" :aria-pressed="park.running" @click="$emit('act','run')">
          <kbd v-if="desktop">F</kbd>{{ park.reduced?'转一格':park.running?'暂停':park.paused?'继续':'转一圈' }}
        </button>
      </div>
    </div>
  </section>
</template>

<style>
.studio-view[data-park] :is(.studio-top,.studio-controls,.studio-markers,.studio-aim,.studio-hover){visibility:hidden}
</style>
<style scoped>
.park-cut{position:absolute;inset:0;pointer-events:none}
@media(prefers-reduced-motion:no-preference){
  .paper-park:not(.still) .park-cut{animation:park-cut .21s ease-out}
}
@keyframes park-cut{from{background:#251138aa}to{background:transparent}}
.paper-park {
  --glass:#251935ec;--accent:#ffcf78;--margin:clamp(12px,2.2vw,32px);
  position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(180deg,#1a0d31af,transparent 15%,transparent 82%,#140823d9);
}
.paper-park header,.park-dock {
  position:absolute;display:flex;align-items:center;gap:9px;
  left:max(var(--margin),env(safe-area-inset-left));right:max(var(--margin),env(safe-area-inset-right));
}
.paper-park header{top:max(var(--margin),env(safe-area-inset-top));}
.paper-park h2{margin:0 auto 0 8px;font:900 22px/1.22 'Noto Serif CJK SC',serif;letter-spacing:.12em;text-shadow:0 1px 4px #221337}
.paper-park h2 small{display:block;font:700 10px/1.5 var(--mono);letter-spacing:.08em;color:var(--accent)}
.paper-park button{pointer-events:auto;background:var(--glass);border-color:#fcdca983;padding-inline:13px;font-weight:700}
.paper-park [data-park-action=photo]{color:#361a34;background:#ffc1d4}
.paper-park [data-park-action=photo] svg{width:19px;height:19px;stroke:currentColor;fill:none}
.paper-park [data-park-action=run]{background:var(--accent);color:#3a1f38;min-width:112px}
.paper-park :is([data-park-action=photo],[data-park-action=run]) kbd{background:#5b254222;color:inherit;border-color:#45263b45}
.paper-park .park-dock{bottom:max(var(--margin),env(safe-area-inset-bottom));justify-content:space-between;align-items:flex-end}
.park-stubs,.park-modes{display:flex;align-items:center;gap:7px}
.park-stubs{position:relative;gap:3px}
.park-stubs p{margin:0;position:absolute;bottom:calc(100% + 6px);font-size:12px;letter-spacing:.09em;text-shadow:0 1px 3px #160a26,0 0 5px #19091c}
.park-stubs button{
  color:#381d33;display:grid;justify-items:center;align-content:center;gap:1px;
  padding:0;min-width:0;width:clamp(34px,3.4vw,48px);height:49px;font:bold 17px/1 var(--mono);
  background:var(--paper);border:1px solid #ffeec699;border-radius:4px;box-shadow:inset 0 -3px #51233838;
}
.park-stubs small{font:700 10px/1 var(--mono);opacity:.75;border-bottom:1px dashed #44193777;padding:0 4px 3px}
.park-stubs button[aria-pressed=true]{outline:2px solid #fff9d5;outline-offset:1px;translate:0 -3px}
.park-modes button[aria-pressed=true]:not([data-park-action=run]){border-color:var(--accent);color:var(--accent)}
@media(max-width:915px){
  .paper-park button{font-size:13px;padding-inline:10px}
  .paper-park h2{font-size:18px}
  .paper-park kbd{display:none}
  .paper-park [data-park-action=run]{min-width:89px}
  .park-stubs button{padding:0;font-size:15px}
}
@media(max-width:720px) and (min-height:481px) and (max-aspect-ratio:4/5), (max-width:539px) and (min-height:481px){
  .paper-park header button:first-child{margin-right:auto}
  .paper-park h2{position:absolute;top:calc(100% + 2.8dvh);width:100%;margin:0;text-align:center;font-size:clamp(20px,3.4dvh,30px)}
  .paper-park h2 small{letter-spacing:.13em;font-size:11px}
  .paper-park .park-dock{flex-direction:column;align-items:center;gap:12px}
  .park-stubs,.park-modes{width:min(100%,414px);justify-content:center}
  .park-stubs button,.park-modes button{flex:1}
  .park-stubs p{text-align:center}
}
@media(max-height:480px), (min-width:540px) and (max-width:720px) and (min-aspect-ratio:4/5){
  .paper-park{--margin:8px}
  .paper-park h2,.paper-park kbd,.park-stubs p{display:none}
  .paper-park header button:first-child{margin-right:auto}
  .paper-park button{min-height:36px;font-size:12px;padding-inline:8px}
  .park-stubs button{width:clamp(26px,5.5vw,44px);height:38px;padding:0;font-size:14px}
  .park-stubs small{font-size:9px}
  .park-modes{gap:4px}
  .paper-park [data-park-action=run]{min-width:72px}
}
@media(max-width:539px) and (max-height:480px){
  .paper-park .park-dock{flex-direction:column;align-items:center;gap:5px}
  .paper-park .park-mouse{display:none}
}
</style>

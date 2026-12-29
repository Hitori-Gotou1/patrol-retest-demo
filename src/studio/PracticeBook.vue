<script setup>
import { pitchColors } from './tapes.js';
defineProps({ pages:Array, draft:String, notes:Array });
defineEmits(['choose','resume','park']);
</script>

<template>
  <div class="practice-book">
    <button type="button" class="park-pass" @click="$emit('park')">
      <span>★　八拍游乐园</span>
      <i aria-hidden="true"><b v-for="(n,i) in notes" :key="i" :style="{background:pitchColors[n]||'#8782a6'}"></b></i>
      <span>展开 ↗</span>
    </button>
    <p>选一页写小样，或把现在的八拍变成摩天轮。</p>
    <button v-for="(song,i) in pages" :key="song.title" type="button" class="studio-page" @click="$emit('choose',song.notes)">
      <span class="song-title"><small>0{{ i+1 }}</small>{{ song.title }} <span aria-hidden="true">↗</span></span>
      <svg class="song-drawing" viewBox="0 0 100 60" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <g v-if="i===0">
          <circle cx="68" cy="21" r="15" fill="#ffd364" stroke="none"/>
          <path d="M1 51h95m-78 6h35m7 0h22M0 14h12l3-4h11l4 4h11M31 22l-5-5h13l-5 5"/>
          <rect x="6" y="22" width="69" height="25" rx="7" fill="#f9f0d5"/>
          <path d="M8 39h65" stroke="#da6378" stroke-width="4"/>
          <path d="M8 34h10v-7h-9m15 7h12v-7H24zm17 0h12v-7H41zm21 0h12m-14 12V26h12m8 20 5-11 6 11M16 48h7m33 0h7"/>
        </g>
        <g v-else-if="i===1">
          <path d="M14 53V6h59v47m-65 0h83" fill="#e6ad88"/>
          <path d="M18 52V10h28v42" fill="#534259"/>
          <path d="M46 10h22v42H46zm5 17v7M19 22h15V12H19m0 17 25-1m-25 6h9v14h-9" fill="#fff1d4"/>
          <path d="M34 41q-6 3-3 8t7 1q6-2 1-8l2-10-3-1z" fill="#f4abc1"/>
          <path d="M78 38c-5-2-6 5-1 4l3-1V22l12-3v14c-7-2-6 6-1 4m-10-11 10-3"/>
        </g>
        <g v-else>
          <path d="M6 49h86m-56 6h47M3 33h17M9 26h12M5 40h7"/>
          <path d="M22 40l12-26q10 14 16 4c2 8 13 14 26 15q10 1 11 9Q78 52 26 46z" fill="#fdadab"/>
          <path d="M22 40q42 7 65-1m-31 4q9-12 19-10M41 27l15-5m-9 10 13-6m-6 9 9-6m10-12 3-8 3 7 8 2-8 3-2 7-4-7-6-2z" fill="#ffde75"/>
        </g>
      </svg>
      <span class="song-line">{{ song.text }}</span>
      <svg viewBox="0 0 160 28" class="song-staff" aria-hidden="true">
        <path d="M1 5h158M1 10h158M1 15h158M1 20h158M1 25h158M80 5v20" fill="none" stroke="currentColor" opacity=".38"/>
        <g v-for="(n,k) in song.notes" :key="k" :transform="'translate('+(10+20*k)+' '+(n?29-4*n:15)+')'" fill="currentColor">
          <ellipse v-if="n" rx="4.6" ry="3.1" transform="rotate(-24)"/>
          <rect v-else x="-4" y="-1" width="8" height="2"/>
        </g>
      </svg>
    </button>
    <button type="button" class="keep-writing" @click="$emit('resume')">接着写「{{ draft }}」<b>→</b></button>
  </div>
</template>

<style>
.studio-sheet[data-panel=notes] {background:#994b64;color:#533047;box-shadow:0 6px #7b3954,0 9px 20px #11091e55;padding:0 5px 4px 0}
.studio-sheet[data-panel=notes] > div {
  border:0;border-radius:6px 12px 12px 6px;padding:17px 23px 18px 40px;
  background:linear-gradient(90deg,transparent 30px,#c6667566 30px 31px,transparent 31px),
    radial-gradient(circle at 13px 18px,#654457 4px,#d7ad93 4.5px 5px,transparent 5.5px) 0 0/100% 32px,
    repeating-linear-gradient(#fff4da 0 23px,#e6d9c6 23px 24px);
}
.studio-sheet[data-panel=notes] header {border-bottom:2px solid #74384d;padding-bottom:5px}
.studio-sheet[data-panel=notes] h2 {font:900 23px var(--font);transform:rotate(-2deg)}
.studio-sheet[data-panel=notes] header button {background:none;border:1px solid #815463}
.studio-sheet .practice-book p {color:#755764;font-size:13px}
.studio-sheet .studio-page {
  display:grid;grid-template-columns:minmax(0,1fr) 28%;gap:4px 8px;width:100%;text-align:left;
  padding:13px 1px 11px;border:0;border-bottom:1px dashed #ab8175;border-radius:0;
  font-size:14px;white-space:normal;background:transparent;color:#543749;line-height:1.65;
}
.studio-sheet .studio-page:hover {background:#f2c8af44;border-color:#955869}
.studio-sheet[data-panel=notes] button:focus-visible {outline-color:#913354}
.song-title {color:#882c4e;font-size:16px;font-weight:800}
.song-title small {background:#933f58;color:#fff6d8;font:700 14px var(--mono);display:inline-block;transform:rotate(-5deg);padding:1px 6px;margin-right:9px}
.practice-book .studio-page .song-drawing {width:100%;height:auto;grid-area:1/2/span 3;transform:rotate(5deg)}
.practice-book .studio-page .song-staff {height:auto;stroke:none;width:min(100%,162px);color:#85455c}
.song-line {text-wrap:pretty}
.practice-book .keep-writing{background:#532e49;color:#fff0d4;margin-top:16px;gap:12px;border:none;width:100%}
.practice-book .keep-writing b{color:#ffd377}
@media(max-width:400px){
  .studio-sheet[data-panel=notes] > div{padding:10px 12px 13px 35px}
  .studio-sheet .studio-page {font-size:13px;grid-template-columns:minmax(0,1fr) 24%;gap:4px}
  .song-title{font-size:14px}
}
@media(max-width:539px) and (max-height:620px) {
  .studio-sheet[data-panel=notes] {max-height:96dvh}
  .studio-sheet .studio-page {padding:6px 0;gap:2px}
  .practice-book .keep-writing{margin-top:8px}
  .studio-sheet .practice-book p{margin:6px 0}
}
@media(min-width:540px) and (max-height:540px){
  .studio-sheet[data-panel=notes]{width:min(850px,97vw);max-height:96dvh}
  .studio-sheet[data-panel=notes] > div {padding:5px 12px 7px 34px}
  .practice-book {display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .practice-book p {display:none}
  .studio-sheet .studio-page{grid-template-columns:1fr;grid-template-rows:24px 46px auto 22px;font-size:12px;padding:4px;align-self:stretch;gap:2px}
  .song-title {font-size:13px}
  .song-title small {font-size:12px;padding:1px 4px;margin-right:5px}
  .practice-book .studio-page .song-drawing{grid-area:2/1;width:76px;margin:auto}
  .practice-book .studio-page .song-staff{height:24px}
  .practice-book .keep-writing {grid-column:1/-1;margin:0;min-height:39px}
}
.studio-sheet .park-pass{
  background:#3f2c56;color:#fff3d3;width:100%;padding:6px 12px;gap:6px;justify-content:space-between;
  font-weight:800;letter-spacing:.06em;border:2px solid #633b63;box-shadow:inset 0 0 0 1px #ffce8588;
}
.park-pass i{display:flex;gap:3px;transform:rotate(-4deg)}
.park-pass b{display:block;width:10px;height:13px;border-radius:5px 5px 2px 2px}
.park-pass b:nth-child(even){transform:translateY(3px)}
.park-pass span:last-child{color:#ffdf9f;border-left:1px dashed #ffe6ba99;padding-left:12px}
@media(max-width:400px){
  .studio-sheet .park-pass{font-size:13px;padding:4px 7px;letter-spacing:0}
  .park-pass i{gap:2px}
  .park-pass b{width:6px;height:10px}
  .park-pass span:last-child{padding-left:6px}
  .practice-book .keep-writing{margin-top:9px}
}
@media(max-width:539px) and (max-height:680px){.studio-sheet .practice-book p{display:none}}
@media(min-width:540px) and (max-height:540px){
  .studio-sheet .park-pass{grid-column:1/-1;min-height:36px;padding-block:3px}
  .practice-book .keep-writing{margin-top:0}
  .studio-sheet[data-panel=notes] header{margin-bottom:6px}
}
@media(min-width:540px) and (max-height:365px){
  .studio-sheet[data-panel=notes] header{padding-bottom:2px;margin-bottom:4px}
  .studio-sheet[data-panel=notes] header button{min-height:36px}
  .studio-sheet[data-panel=notes] h2{font-size:19px}
  .practice-book{row-gap:3px}
  .studio-sheet .studio-page{grid-template-rows:20px 36px auto 19px;line-height:1.36}
  .practice-book .studio-page .song-drawing{width:60px}
  .practice-book .studio-page .song-staff{height:19px}
}
</style>

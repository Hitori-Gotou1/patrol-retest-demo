<script setup>
import { computed, ref } from 'vue';

const props=defineProps({records:Array,active:Number,canPlay:Boolean});
const emit=defineEmits(['listen','take','mixer']);
const selected=ref(props.active>=0?props.active:0);
const record=computed(()=>props.records[selected.value]);
const playing=computed(()=>selected.value===props.active);
const titles=['NIGHT WALK','SEA BREEZE','LAST TRAIN'];
const sky=['#372056','#17669b','#942e5e'];
const pitch=['·','G','A','B','D','E'];
function choose(i){
  if(i===selected.value)return;
  emit('listen',-1);
  selected.value=i;
}
</script>

<template>
  <section class="record-bin" :style="{'--label':record.color}">
    <div :key="selected" class="record-print" aria-hidden="true">
      <div class="record-vinyl">
        <div class="record-grooves" :class="{spinning:playing}">
          <b>B-SIDE<small>BS • 0{{ selected+1 }}</small></b>
        </div>
      </div>
      <div class="record-sleeve">
        <svg viewBox="0 0 300 300">
          <defs>
            <linearGradient id="bs-sky" x2="0" y2="1">
              <stop :stop-color="sky[selected]"/><stop offset=".85" :stop-color="selected===1?'#7ce2da':'#ff8564'"/>
              <stop offset="1" stop-color="#ffd18b"/>
            </linearGradient>
          </defs>
          <rect width="300" height="300" fill="#17132e"/>
          <rect width="300" height="180" fill="url(#bs-sky)"/>
          <g fill="#ffefbe">
            <circle v-for="n in 24" :key="n" :cx="n*53%287" :cy="n*139%117" :r="n%3?1:1.6"/>
          </g>
          <!-- Down the lane, passing lights mirrored in three broken pools. -->
          <g v-if="selected===0">
            <circle cx="174" cy="96" r="63" fill="#ff8294"/>
            <path d="M102 153V83h30v30h19v-9h13v30h14v-8h19V89h31v64" fill="#503366"/>
            <path d="M111 108h16m59 26h22m-90 6h34m-8-18h13m50-15h14" stroke="#ffc785" stroke-width="4" stroke-dasharray="4 3"/>
            <path fill="#211837" d="M18 28l86 49v24l32 21v19l25 11h18l40-25V96l30-18V63l51-36v201H0Z"/>
            <path fill="#ff6288" d="M30 87l75 28v15l-75-14Zm270-12-61 33v12l61-21Z"/>
            <path fill="#ffd18f" d="M28 126l74 10v31l-74 14Zm272-17-57 19v43l57 19Zm-79 31-20 6v13l20 4Zm-110 0 22 6v14l-22 4Z"/>
            <path stroke="#23162e" stroke-width="5" d="M54 124v59m22-55v51m181-58v57m24-65v77"/>
            <path fill="#473360" d="M159 157h23l118 60v20H28v-18Z"/>
            <path fill="#f57699" d="M146 169l-77 60H34Zm34 4 21 55h27Z"/>
            <path fill="#ffe894" d="M129 175l-66 32-9 9Zm69-2 58 47h23Z"/>
            <path v-for="n in 10" :key="n" :d="'M36 '+(170+n*6)+'h240'" stroke="#26193c" :stroke-width="n%3+1" stroke-dasharray="17 3 39 15"/>
            <path stroke="#201738" fill="none" stroke-width="3" d="M12-5Q169 110 306 21M42-8Q162 87 296 44M226 48v114M212 59h28"/>
            <rect x="99" y="61" width="23" height="70" fill="#e73969" stroke="#ffcd81" stroke-width="2"/>
            <text x="110" y="93" font-size="18" text-anchor="middle" fill="#fff2c6">夜<tspan x="110" dy="21">街</tspan></text>
          </g>
          <!-- A bicycle left at the sea wall. -->
          <g v-else-if="selected===1">
            <circle cx="111" cy="121" r="49" fill="#fff0bd"/>
            <path fill="#ffcea1" d="M54 113h87l-24 4H42Zm78 17h38l55-9h61l-40 8-28 1-14 5h-82Z"/>
            <path fill="#326789" d="M30 117l52 22 17 3 26 11h83l58-26 34-4v48H30"/>
            <path fill="#148699" d="M0 149h300v74H0z"/>
            <path fill="#90e7c4" d="M0 149h300v4H0Zm0 42 144-9-104 15 215-7-88 11-130 4Z"/>
            <path v-for="i in 13" :key="i" :d="'M'+(79+17*Math.sin(i*5))+' '+(147+i*5)+'h'+(i%2?59:39)" stroke="#ffe8a8" stroke-width="3"/>
            <path stroke="#1a3760" stroke-width="2.6" fill="none" d="M172 91q12-3 17 5 2-12 11-14m-1-15q7-3 10 3 2-7 8-9"/>
            <path stroke="#17132e" stroke-width="4" d="M22 178h288M22 197h288M60 177v54m91-54v54m112-54v54"/>
            <g fill="none" stroke="#17132e" stroke-width="4">
              <circle cx="184" cy="208" r="20"/><circle cx="240" cy="208" r="20"/>
              <path d="M184 208h25l19-24h-29Zm56 0-16-37h15m-30 37-13-33m-9 0h16"/>
            </g>
            <path fill="#17132e" d="M0 226h300v13H0Z"/>
          </g>
          <!-- Last local pulling away, seen from below the viaduct. -->
          <g v-else>
            <circle cx="211" cy="90" r="65" fill="#ffbc5c"/>
            <path fill="#832b56" d="M0 115l47-17 68 31 94-46 91 42v104H0"/>
            <g fill="none" stroke="#251634" stroke-width="3">
              <path d="M48 106V32m-9 17h42M231 123V29m-43 21h63M38 33l266 36M53 61l252-19M113 75l19-14 17 10-15 9"/>
            </g>
            <path fill="#f1bc86" d="M0 114 188 75l44 12v87L0 218Z"/>
            <path fill="#402740" d="M0 160l180-33v40L0 205Z"/>
            <path fill="#ec4555" d="M0 167l184-36v11L0 180Z"/>
            <path fill="#271838" d="M0 119 181 83v39L0 156Z"/>
            <g transform="matrix(1 -.2 0 1 30 118)" fill="#ffdd87">
              <rect v-for="i in 6" :key="i" :x="i*25-22" width="20" height="29"/>
              <path stroke="#cd7654" stroke-width="3" d="M0 10h150M39 0v28m75-28v28"/>
            </g>
            <path fill="#19152c" d="M169 90q0-13 13-13h70q15 0 15 13v78h-98ZM0 199l174-34 126-4v71H0Z"/>
            <path stroke="#f64d5b" stroke-width="9" d="M169 141h98"/>
            <path fill="#794264" d="M178 96h36v33h-36Zm44 0h36v33h-36Z"/>
            <path fill="#17122e" d="M178 129l35-14v14Zm44 0 36-18v18Z"/>
            <g fill="#ffebad">
              <circle cx="186" cy="155" r="6"/><circle cx="251" cy="155" r="6"/>
              <text x="218" y="91" font-size="13" text-anchor="middle">下北沢</text>
            </g>
            <path stroke="#e0565a" stroke-width="3" d="M32 224l272-55M88 227l213-46"/>
          </g>
          <rect y="232" width="300" height="68" fill="#17132e"/>
          <text x="45" y="270" font-size="31" font-weight="900" letter-spacing="2" fill="#fff4d4">{{ record.title }}</text>
          <text x="47" y="289" font-size="12" letter-spacing="2" fill="#f9dfbd">B-SIDE / {{ titles[selected] }}</text>
          <rect x="7" y="0" width="26" height="300" fill="#ffecc7"/>
          <text x="15" y="-15" transform="rotate(90)" font-size="13" font-weight="900" letter-spacing="2" fill="#1b1632">下北沢・レコード</text>
          <rect x="7" y="161" width="26" height="139" :fill="record.color"/>
          <text x="20" y="187" font-size="17" text-anchor="middle" font-weight="900" fill="#18152c">0{{ selected+1 }}</text>
          <path stroke="#312038" stroke-width="14" stroke-dasharray="2 2 3 1 4 3 1 1" d="M20 229v61"/>
        </svg>
      </div>
    </div>
    <div class="record-tools">
      <div class="record-options" role="group" aria-label="挑选黑胶唱片">
        <button v-for="(item,i) in records" :key="i" type="button" class="record-select" :aria-pressed="selected===i"
          :style="{'--label':item.color}" @click="choose(i)">
          <small aria-hidden="true">BS — 0{{ i+1 }}</small>{{ item.title }}
        </button>
      </div>
      <div class="record-score">
        <strong>{{ record.title }}</strong>
        <small aria-live="polite">{{ playing?'正在试听':'八拍旋律' }} · 4 秒</small>
        <div class="record-notes" :class="{playing}">
          <span v-for="(note,i) in record.notes" :key="i" :class="{rest:!note}" :style="{'--beat':i,'--note':note}">{{ pitch[note] }}</span>
        </div>
      </div>
      <div class="record-actions">
        <button v-if="canPlay" type="button" class="record-listen" :aria-pressed="playing" @click="emit('listen',selected)">
          {{ playing?'■ 停止':'▶ 试听' }}
        </button>
        <button v-else type="button" class="record-mixer" @click="emit('mixer')">去调音台开声</button>
        <button type="button" class="record-take" @click="emit('take',selected)">用这张写八拍 ↗</button>
      </div>
    </div>
  </section>
</template>

<style>
.studio-sheet[data-panel=records]{width:min(454px,94vw);max-height:96dvh}
.studio-sheet[data-panel=records]>div{
  border-top-color:#ff94ae;
  background:radial-gradient(ellipse at 20% 35%,#5b3347,transparent 58%),#251d30
}
.record-bin{display:grid;align-items:center;gap:17px;margin-top:17px}
.record-print{
  position:relative;width:min(96%,53dvh);aspect-ratio:1.64;justify-self:center;
  filter:drop-shadow(2px 7px 4px #12081773)
}
.record-sleeve,.record-vinyl{position:absolute;height:100%;aspect-ratio:1}
.record-sleeve{
  transform:rotate(-3deg);border:1px solid #ffd09c90;border-radius:2px;
  box-shadow:2px 2px #ac8673,5px 3px 7px #10081161
}
.record-sleeve svg{display:block;height:100%;width:100%}
.record-sleeve::after{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(#24082232 .45px,transparent .75px) 0 0 / 2px 2px,linear-gradient(112deg,#fff1ce1e,transparent 42%);
  box-shadow:inset 0 0 0 1px #fff2d330,inset 2px 0 #ffebcf30
}
.record-vinyl{
  top:2%;right:0;height:96%;border-radius:50%;border:1px solid #69536a;
  background:repeating-conic-gradient(from 22deg,#161222 0deg 13deg,#54405b 36deg,#a7758d 40deg,#a7c3d6 44deg,#3d3656 52deg,#080812 70deg 108deg,#30223a 150deg,#161222 180deg);
  box-shadow:inset 0 0 0 4px #141119;
}
.record-grooves{
  position:absolute;inset:4px;border-radius:50%;display:grid;place-items:center;
  background:repeating-radial-gradient(circle closest-side,#0403138c,#110e1c9c 1px,#fff6bb25 1.4px,transparent 2.2px),
    radial-gradient(circle closest-side,#0b0916 44%,transparent 45% 64%,#14111eac 65%,transparent 67% 85%,#171023 86%,transparent 88%)
}
.record-grooves b{
  position:relative;display:grid;place-content:space-around;text-align:center;border-radius:50%;width:38%;aspect-ratio:1;
  color:#24162e;background:var(--label);font:900 italic clamp(10px,2vw,15px)/1 Arial,sans-serif
}
.record-grooves b::after{content:"";position:absolute;top:45%;left:45%;width:10%;height:10%;border-radius:50%;background:#191325;box-shadow:0 0 0 2px #fff9df65}
.record-grooves small{font:700 9px monospace}
.record-tools{min-width:0;display:grid;gap:16px}
.record-options,.record-actions{display:grid;gap:6px;grid-template-columns:repeat(3,minmax(0,1fr))}
.record-bin .record-select{
  flex-direction:column;gap:2px;padding:6px 2px;min-height:54px;
  font-size:13px;font-weight:600;background:#1a1424c4;line-height:1.45
}
.record-select small{font:700 11px monospace;color:var(--label);letter-spacing:1px}
.record-bin .record-select[aria-pressed=true]{background:var(--label);border-color:var(--label);color:#21162b}
.record-select[aria-pressed=true] small{color:inherit}
.record-score{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;row-gap:8px}
.record-score strong{font-size:19px;letter-spacing:1px}
.record-score small{color:#f2d5ce;font-size:12px}
.record-notes{display:flex;width:100%;gap:4px}
.record-notes span{
  flex:1;position:relative;text-align:center;border-bottom:1px solid #fff0d54d;
  padding:20px 0 5px;font:600 12px monospace;color:#eedcde
}
.record-notes span:nth-child(4){margin-right:6px}
.record-notes span::before{
  content:"";position:absolute;inset:auto 7% calc(55% + var(--note)*2.4px);
  height:4px;border-radius:1px;background:var(--label)
}
.record-notes span.rest::before{opacity:.24}
.record-actions{grid-template-columns:1fr 1.24fr}
.record-bin .record-actions button{padding:0 4px;font-weight:700}
.record-bin .record-take{background:#ffefd0;color:#2f1c2e}
.record-bin .record-listen[aria-pressed=true]{color:var(--label);border-color:var(--label)}
@keyframes bs-pull{from{transform:translateX(-79%)}}
@keyframes bs-turn{to{transform:rotate(360deg)}}
@keyframes bs-note{0%,88%{color:#221328;background:var(--label)}}
@media(prefers-reduced-motion:no-preference){
  :root:not([data-motion=reduce]) .record-vinyl{animation:bs-pull .38s cubic-bezier(.24,.68,.24,1)}
  :root:not([data-motion=reduce]) .record-grooves{animation:bs-turn 1.8s linear infinite paused}
  :root:not([data-motion=reduce]) .record-grooves.spinning{animation-play-state:running}
  :root:not([data-motion=reduce]) .record-notes.playing span{animation:bs-note .5s linear calc(var(--beat)*.5s)}
}
@media(max-width:390px),(max-height:610px){
  .studio-sheet[data-panel=records]>div{padding:7px 12px 12px}
  .studio-sheet[data-panel=records] h2{font-size:1.12rem}
  .record-tools,.record-bin{gap:11px}
  .record-bin .record-select{font-size:12px;min-height:48px}
  .record-bin .record-actions button{font-size:13px}
  .record-score strong{font-size:17px}
}
@media(min-width:735px),(min-width:520px) and (max-height:610px){
  .studio-sheet[data-panel=records]{width:min(816px,96vw)}
  .record-bin{grid-template-columns:1.07fr 1fr;gap:22px;margin:14px 0 5px}
}
@media(min-width:520px) and (max-height:610px){
  .studio-sheet[data-panel=records]{width:min(735px,97vw);max-height:98dvh}
  .studio-sheet[data-panel=records]>div{padding:3px 10px 10px}
  .studio-sheet[data-panel=records] h2{font-size:1rem}
  .record-bin{grid-template-columns:1fr 1.15fr;gap:11px;margin:4px 0 0}
  .record-print{width:min(93%,92dvh)}
  .record-score{row-gap:1px}
  .record-options,.record-actions{gap:3px}
}
</style>

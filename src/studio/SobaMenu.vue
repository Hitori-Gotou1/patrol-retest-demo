<script setup>
import { ref } from 'vue';
import { dishes, seats } from './sobaMenu.js';

const props=defineProps({dish:Number,seat:Number,drink:Number});
const emit=defineEmits(['order','drinks']);
const dish=ref(dishes[props.dish]?props.dish:0);
const seat=ref(seats[props.seat]?props.seat:1);
</script>

<template>
  <section class="soba-menu">
    <div class="soba-caption">
      <span>挑一张食券</span>
      <span aria-live="polite">{{ dishes[dish].toppings }}</span>
      <small>场景体验 · 无需付款</small>
    </div>
    <div class="soba-tickets" role="group" aria-label="选择荞麦面">
      <button v-for="(item,i) in dishes" :key="item.name" type="button" class="soba-dish"
        :style="{'--flavor':item.color}" :aria-pressed="dish===i" @click="dish=i"
        :aria-label="item.name+'，'+item.toppings+'，'+item.price+' 日元'">
        <span class="soba-kind" aria-hidden="true"><b>0{{ i+1 }}</b><span lang="ja">{{ item.jp }}</span></span>
        <!-- Draw the same gilded ceramic, night seal and toppings as the bowl on the counter. -->
        <svg class="soba-bowl" viewBox="0 0 220 162" aria-hidden="true">
          <defs>
            <pattern :id="'soba-wave-'+i" patternUnits="userSpaceOnUse" width="32" height="16">
              <path fill="#324879" stroke="#a7d4f2" stroke-width="1.5"
                d="M0 16a16 16 0 0 1 32 0M5 16a11 11 0 0 1 22 0m-17 0a6 6 0 0 1 12 0M-16 24a16 16 0 0 1 32 0M16 24a16 16 0 0 1 32 0"/>
            </pattern>
            <clipPath :id="'soba-soup-'+i"><ellipse cx="110" cy="72" rx="85" ry="35"/></clipPath>
          </defs>
          <ellipse cx="116" cy="147" rx="71" ry="10" fill="#953d2430"/>
          <path d="M77 134v14q33 13 66 0v-14" fill="#171b38" stroke="#281d34" stroke-width="3"/>
          <path d="M15 68q7 77 95 79 88-2 95-79" fill="#253152" stroke="#281d34" stroke-width="4"/>
          <path d="M18 71q8 67 92 72 84-5 92-72" :fill="'url(#soba-wave-'+i+')'" opacity=".52"/>
          <path d="M28 95q76 64 157 17-48 56-135 18" fill="#150f346b"/>
          <ellipse cx="110" cy="67" rx="95" ry="45" fill="#ffdd93" stroke="#48262a" stroke-width="3"/>
          <ellipse cx="110" cy="67" rx="91" ry="41" fill="#fff5d5" stroke="#283456" stroke-width="2"/>
          <path d="M24 53Q55 24 112 29T198 57Q96 29 24 53" fill="#d0adb2"/>
          <g :clip-path="'url(#soba-soup-'+i+')'">
            <ellipse cx="110" cy="72" rx="85" ry="35" fill="#883716"/>
            <ellipse cx="110" cy="80" rx="82" ry="35" fill="#d5731d"/>
            <g v-for="n in 9" :key="n" :transform="'translate('+(n*29%118+52)+' '+(n*23%37+55)+') rotate('+(n*119%90-45)+')'"
              stroke-linecap="round" fill="none">
              <path d="M-27 9C-47-10-4-14 22-5S31 14 5 13-13 5-19 6-4 12 11 8 28 0 14-2" stroke="#88421a" stroke-width="6"/>
              <path d="M-27 9C-47-10-4-14 22-5S31 14 5 13-13 5-19 6-4 12 11 8 28 0 14-2" stroke="#ecc47c" stroke-width="3.5"/>
            </g>
            <path d="M34 80l7 4m18 8 12 3m85-1 9-3m-76 9 23 2m60-20 12-6" fill="none" stroke="#ffe59a" stroke-width="3"/>
          </g>
          <g v-if="i===0">
            <path d="M67 63 42 19 81 7l22 45m-20-1L74 15 117 9l4 47" fill="#244338" stroke="#322930" stroke-width="3"/>
            <path d="M51 22l11 17m6-21 7 23m8-20 6 22m9-27 6 15m7-11 3 14" stroke="#62763e" stroke-width="3"/>
            <path d="M53 69q7-25 36-21c31-9 57 0 50 16q14 25-33 29c-11 11-46 2-53-8q-7-9 0-16" fill="#ffefbd" stroke="#b46328" stroke-width="3"/>
            <path d="M51 73q7-26 38-23T133 62Q96 51 78 80q-8 10-27-7" fill="#ffffe8"/>
            <ellipse cx="94" cy="68" rx="27" ry="20" fill="#ff8e0a" stroke="#e55c13" stroke-width="3"/>
            <ellipse cx="91" cy="62" rx="22" ry="14" fill="#ffd233"/>
            <ellipse cx="81" cy="59" rx="9" ry="5" fill="#fff9c5" transform="rotate(-24 81 59)"/>
            <circle cx="96" cy="54" r="3" fill="#fff9c5"/>
          </g>
          <g v-else-if="i===1">
            <g v-for="k in [0,1]" :key="k" :transform="k?'translate(32 12) rotate(4 106 54)':'rotate(-8 106 54)'">
              <path d="M125 31Q132 7 152 4l-5 14 20-3q-9 14-35 21" fill="#f45324" stroke="#a23621" stroke-width="3"/>
              <path d="M78 81q-18 5-15-7-9-9 3-15-1-9 13-11-2-7 13-7-3-10 13-10 2-9 13-5 9-10 14 2 12 2 5 10 5 9-8 9 1 10-11 10-2 11-12 9-5 10-15 7-4 10-13 8" fill="#f2a126" stroke="#9a411b" stroke-width="3"/>
              <path d="M67 68l5-7 9-2 3-7 10-1 5-7 9-1 3-7 11 1 5-6" fill="none" stroke="#ffe67d" stroke-width="8"/>
              <path d="M79 73l5-5m11-8 6 2m7-9 7-4m-23 5 2-2m33-12h4" fill="none" stroke="#cb6321" stroke-width="4"/>
            </g>
            <g transform="translate(64 77) rotate(17) scale(1 .72)">
              <path d="M-24 0l4-7-1-7 7-1 3-7 7 2 6-5 6 5 8-1 2 7 6 4-1 8 4 6-7 6-2 8-8 1-5 5-9-2-6 3-5-7-8-1 2-9Z" fill="#fff9df" stroke="#c4704c" stroke-width="2"/>
              <path d="M0 0c4-7 11 3 5 7-14 7-22-12-10-16 17-7 27 11 15 20" stroke="#f58394" stroke-width="5" fill="none"/>
            </g>
          </g>
          <g v-else>
            <path d="M96 62q33-64 64-22l23 31-48-5" fill="#477532" stroke="#28442d" stroke-width="3"/>
            <path d="M122 55q48-51 53 7l-18-19-7 21-17-20 30 9" fill="none" stroke="#b4c646" stroke-width="5"/>
            <path d="M107 47q33-27 64-8m-40-14q13 32 50 28m-50-11q13-21 22-25" stroke="#e74528" stroke-width="3" fill="none"/>
            <g v-for="k in [0,1]" :key="k" :transform="k?'translate(82 66) rotate(-7)':'translate(46 34) rotate(10)'">
              <path d="M0 0q30-6 65-3l6 36-6 6-63-1-5-6Z" fill="#bf5922" stroke="#862c1f" stroke-width="3"/>
              <path d="M0 0q30-6 65-3l3 29q-28 8-67 3Z" fill="#f3a23d"/>
              <path d="M2 4q27-4 57-4M3 7l1 14" stroke="#ffe88e" stroke-width="5" fill="none"/>
              <path d="M9 16l9-3 6 8 7-10 12 7 6-10 9 11" stroke="#da7330" stroke-width="6" fill="none"/>
              <path d="M16 8l5 2m14 12-1-5m17-4 5 3m-31 8-6-2M40 6l-4 3" stroke="#ffebac" stroke-width="3"/>
            </g>
          </g>
          <g v-for="n in 12" :key="n" :transform="'translate('+(n*13%37+134)+' '+(n*7%25+57)+') rotate('+(n*53)+')'">
            <ellipse rx="8" ry="5.5" fill="#426328" stroke="#2c4d2c" stroke-width="2"/>
            <ellipse rx="6" ry="4" fill="none" :stroke="n%2?'#c2dc44':'#80bc35'" stroke-width="3"/>
          </g>
          <circle cx="110" cy="128" r="14" fill="#bc3032" stroke="#ffda96" stroke-width="2"/>
          <text x="110" y="134" font-size="17" text-anchor="middle" fill="#fff2ca" font-family="serif" font-weight="900">夜</text>
        </svg>
        <strong>{{ item.name }}</strong>
        <span class="soba-ingredients">{{ item.toppings }}</span>
        <span class="soba-price">¥{{ item.price }}<i aria-hidden="true"></i></span>
      </button>
    </div>
    <span class="soba-current" aria-live="polite">{{ dishes[dish].name }}　/　{{ dishes[dish].toppings }}</span>
    <div class="soba-seats" role="group" aria-label="选择座位">
      <button v-for="(name,i) in seats" :key="name" class="soba-seat" type="button" :aria-pressed="seat===i" @click="seat=i">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path v-if="i===0" d="M5 21V7q0-4 4-4h6m0-2v4m-4 4 2-4h4l2 4zm1 3-2 2m5-2v3m3-3 2 2M2 21h6"/>
          <path v-else-if="i===1" d="M5 7q-3 0-3-2t3-2h14q3 0 3 2t-3 2zM6 7l-2 14M18 7l2 14M5 15h14"/>
          <path v-else d="M12 1v2m0 17v3M8 4V3h8v1m0 15v1H8v-1M9 4h6a6 7 0 0 1 0 15H9A6 7 0 0 1 9 4M5 9h14M5 14h14"/>
        </svg>
        {{ name }}
      </button>
    </div>
    <div class="soba-actions">
      <button type="button" class="soba-drinks" @click="emit('drinks',dish,seat)">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 2h12l-1 2 2 3v11l-2 2 1 2H6l1-2-2-2V7l2-3Zm1 2h10M7 20h10M5 14l14-4M5 17l14-4"/>
        </svg>
        {{ props.drink>=0?'换罐汽水':'加罐汽水' }}
      </button>
      <button type="button" class="soba-order" @click="emit('order',dish,seat)">入座吃面 <span aria-hidden="true">→</span></button>
    </div>
  </section>
</template>

<style scoped>
:global(.studio-sheet[data-panel=soba]){width:min(722px,96vw);max-height:97dvh}
:global(.studio-sheet[data-panel=soba]>div){
  --pad:clamp(10px,3.5vw,24px);
  padding:0 var(--pad) var(--pad);background:#311d27;border-color:#af745b;border-top:0;
}
:global(.studio-sheet[data-panel=soba] header){
  margin:0 calc(-1 * var(--pad));padding:10px var(--pad);
  border-block:4px double #fbb36b;
  background:repeating-linear-gradient(90deg,#ffedaf0d 0 1px,transparent 1px 3px),
    repeating-linear-gradient(90deg,#74172d 0%,#ac2739 2%,#a02135 14.66%,#71172b 16.666%);
}
:global(.studio-sheet[data-panel=soba] h2){font-family:"Songti SC","SimSun",serif;letter-spacing:.14em;text-shadow:1px 1px #681429}
:global(.studio-sheet[data-panel=soba] header button){background:#641c2aaa;outline-offset:-4px}
.soba-menu{--gap:clamp(6px,1.8vw,14px);--ink:#42232b}
.soba-caption{display:flex;align-items:center;justify-content:space-between;margin:15px 0;font-size:16px;font-weight:bold}
.soba-caption span+span{display:none}
.soba-caption small{color:#ecccb5;font-size:13px;font-weight:500}
.soba-tickets,.soba-seats,.soba-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--gap)}
.soba-tickets .soba-dish{
  --stub:49px;
  color:var(--ink);border:0;padding:12px 0 0;border-radius:4px;flex-direction:column;gap:0;
  background:radial-gradient(#8b471622 .65px,transparent .9px) 0 0/4px 4px,linear-gradient(135deg,#fff6df,#ffe3b6);
  mask:radial-gradient(circle at 0 calc(100% - var(--stub)),transparent 5px,#000 5.5px) left / 51% 100% no-repeat,
    radial-gradient(circle at 100% calc(100% - var(--stub)),transparent 5px,#000 5.5px) right / 51% 100% no-repeat;
}
.soba-tickets .soba-dish[aria-pressed=true]{box-shadow:inset 0 0 0 4px var(--flavor);translate:0 -4px}
.soba-kind,.soba-price{width:100%;display:flex;align-items:center;justify-content:space-between;padding-inline:8%}
.soba-kind{font:700 14px/1.5 serif;color:#86362b}
.soba-kind b{font:700 14px/1.5 var(--mono);color:#311d27;background:var(--flavor);padding-inline:6px;border-radius:2px}
.soba-tickets .soba-dish .soba-bowl{
  width:90%;height:auto;aspect-ratio:220/162;margin:5px 0;fill:none;stroke:none;pointer-events:none;
}
.soba-dish strong{font:900 clamp(14px,3.4vw,21px)/1.55 "Songti SC","SimSun",serif}
.soba-ingredients{font-size:13px;color:#734332;margin-top:3px}
.soba-price{height:var(--stub);font:900 19px var(--mono);margin-top:12px;border-top:1px dashed #99544683}
.soba-price i{display:grid;place-items:center;width:26px;height:26px;color:#aa2332;border:1.5px solid #ac7971;border-radius:50%}
.soba-dish[aria-pressed=true] .soba-price i{border:3px double;transform:rotate(-12deg)}
.soba-dish[aria-pressed=true] .soba-price i::after{
  content:'';width:50%;height:23%;border:solid;border-width:0 0 3px 3px;transform:translateY(-20%) rotate(-45deg)
}
.soba-current{display:none}
.soba-seats{margin-block:21px}
.soba-seats .soba-seat{padding-inline:0;background:#271620;border-color:#a67965;font-weight:600}
.soba-seats .soba-seat[aria-pressed=true]{color:#ffe8af;background:#7c2c30;border-color:#ffcc7b}
.soba-actions{grid-template-columns:1fr 1.4fr;border-top:1px solid #765049;padding-top:18px}
.soba-actions button{padding-inline:0;font-size:16px;min-height:49px;font-weight:700}
.soba-actions .soba-drinks{color:#b8ecf0;background:#24212b;border-color:#789cab}
.soba-actions .soba-order{background:#ffcb74;color:#331423;border-color:#ffe4a8}
.soba-order span{font-size:21px}
.soba-tickets .soba-dish:focus-visible{box-shadow:inset 0 0 0 4px #2647a8}
@media(hover:hover){
  .soba-menu button:hover{filter:brightness(1.08)}
}
@media(prefers-reduced-motion:no-preference){
  :global(:root:not([data-motion=reduce]) .soba-dish){transition:translate .16s ease-out}
}
@media(max-width:575px),(max-height:670px){
  :global(.studio-sheet[data-panel=soba]>div){--pad:clamp(8px,2.5vw,14px)}
  :global(.studio-sheet[data-panel=soba] header){padding-block:4px}
  :global(.studio-sheet[data-panel=soba] h2){font-size:19px}
  .soba-menu{--gap:clamp(4px,1.6vw,8px)}
  .soba-caption{font-size:14px;margin-block:11px 13px}
  .soba-caption small{font-size:12px}
  .soba-kind,.soba-kind b{font-size:12px}
  .soba-tickets .soba-dish{--stub:39px;padding-top:8px}
  .soba-tickets .soba-dish .soba-bowl{margin-block:2px;max-height:20dvh}
  .soba-dish strong{font-size:clamp(12px,3.55vw,18px)}
  .soba-ingredients{display:none}
  .soba-current{display:block;font-size:13px;color:#ffdbb0;text-align:center;margin-top:12px}
  .soba-price{font-size:16px;margin-top:6px}
  .soba-price i{width:21px;height:21px}
  .soba-seats{margin-block:12px}
  .soba-seats .soba-seat{font-size:13px;gap:5px}
  .soba-actions{padding-top:12px}
  .soba-actions button{font-size:14px}
}
@media(max-width:360px){
  .soba-price,.soba-kind{padding-inline:6%}
  .soba-kind b{padding-inline:3px}
  .soba-kind,.soba-kind b{font-size:11px}
  .soba-price{font-size:14px}
  .soba-current{font-size:12px}
}
@media(max-height:525px) and (min-width:480px){
  :global(.studio-sheet[data-panel=soba]>div){--pad:7px}
  :global(.studio-sheet[data-panel=soba] header){padding-block:0;border-width:2px}
  :global(.studio-sheet[data-panel=soba] h2){font-size:16px}
  .soba-caption{font-size:12px;margin-block:2px 5px}
  .soba-caption span:first-child,.soba-kind,.soba-current{display:none}
  .soba-caption span+span{display:inline;color:#ffdbb0}
  .soba-tickets .soba-dish{--stub:30px;padding-top:4px}
  .soba-tickets .soba-dish .soba-bowl{height:clamp(35px,calc(92dvh - 231px),114px)}
  .soba-price{margin-top:3px;font-size:14px}
  .soba-dish strong{font-size:13px}
  .soba-seats{margin-block:6px}
  .soba-actions{padding:0;border:none}
  .soba-actions button{min-height:44px}
}
</style>

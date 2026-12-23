<script setup>
import { computed } from 'vue';

const props=defineProps({place:Object, home:Boolean, outside:Boolean, position:Object});
defineEmits(['jump']);
const size=computed(()=>props.outside?[20,20]:props.home?[6.2,6]:[12,9.4]);
const pointer=computed(()=>{
  const {x,z,yaw}=props.position;
  return 'translate('+x+' '+z+') rotate('+(-yaw*180/Math.PI)+') scale('+(props.home ? .62 : 1)+')';
});
function pin(id){
  const [x,z]=props.place.landmarks[id];
  return {left:(50+100*x/size.value[0])+'%',top:(50+100*(z-(props.outside?2.5:0))/size.value[1])+'%'};
}
</script>

<template>
  <div class="floor-guide">
    <p>点图上的地名直接过去。<span>▲ 你的位置</span></p>
    <div class="studio-jumps" :style="{'aspect-ratio':size[0]+'/'+size[1]}">
      <svg class="studio-plan" :viewBox="outside?'-10 -7.5 20 20':home?'-3.1 -3 6.2 6':'-6 -4.7 12 9.4'" aria-hidden="true">
        <g v-if="outside" stroke="#f3cabb" stroke-width=".055" fill="#53394b">
          <path d="M-6.8 -6.6H6.8V12.4H-6.8Z" fill="#38324f"/>
          <path d="M-6.8 0H-1.8V-5.35H-6.8Z" fill="#bc5577"/>
          <path d="M6.8 0H1.8V-5.35H6.8Z" fill="#c9814f"/>
          <path d="M-9 -7H9M-9 -5.9H9" fill="none"/>
          <path v-for="n in 17" :key="n" :d="'M'+(n-9)+' -7v1.1'" stroke-width=".18"/>
          <circle cx="-4.3" cy="-2.6" r="1.75" fill="#281f33"/>
          <circle cx="-4.3" cy="-2.6" r=".61" fill="#fda5aa"/>
          <circle v-for="n in 3" :key="n" :cx="2.5+n" cy="-2.6" r=".4" fill="#b8264a"/>
          <path d="M2 .9V0H3.25V.9Z" fill="#7ce4f5"/>
          <path d="M-6.8 12H6.8V10.9H-6.8Z" fill="#793b56"/>
          <path d="M-1.5 2V10M1.5 2V10" stroke-dasharray=".7 .6"/>
        </g>
        <g v-else-if="home" stroke="#f3cabb" stroke-width=".024" fill="#5a3c51">
          <rect x="-2.9" y="-2.8" width="5.8" height="5.6" stroke-width=".045" fill="none"/>
          <rect x="-1.36" y="-2.87" width="2.72" height=".13" fill="#edb479"/>
          <rect x="-1.23" y="-2.61" width="1.88" height=".77" rx=".06"/>
          <rect x="-.82" y="-2.51" width="1.06" height=".16" fill="#f9c8ce"/>
          <circle cx="-.35" cy="-1.47" r=".24" fill="#c47894"/>
          <rect x="-2.74" y="-2.38" width="1.18" height="2.18" rx=".11" fill="#8c506a"/>
          <rect x="-2.59" y="-2.24" width=".87" height=".39" rx=".09" fill="#f9cfab"/>
          <line v-for="y in 6" :key="y" x1="-2.7" :y1="-1.85+.23*y" x2="-1.6" :y2="-1.85+.23*y" opacity=".6"/>
          <rect x="1.85" y="-1.61" width="1.02" height="2.58" rx=".06"/>
          <rect v-for="z in [-1.5,-.27]" :key="z" x="1.94" :y="z" width=".8" height="1.13" fill="#906455"/>
          <circle cx="1.16" cy="-1.85" r=".24" fill="#ca8259"/>
          <line x1="1.1" y1="-1.8" x2="1.41" y2="-2.55" stroke="#e9b881" stroke-width=".09"/>
          <rect x="-1.85" y="-.12" width="2.25" height="1.7" rx=".75" fill="#85516d" stroke-dasharray=".09 .05"/>
          <rect x="-1.31" y=".275" width="1.12" height=".73" rx=".075" fill="#c48a74"/>
          <rect x="-1" y=".39" width=".54" height=".35" transform="rotate(7 -.75 .63)" fill="#fff0c1"/>
          <rect x="-2.1" y="2.53" width="1.85" height=".2" fill="#efad83"/>
          <rect x="-.08" y="2.6" width="1.06" height=".18" fill="#bd8d69"/>
          <rect x="-2.84" y=".82" width=".51" height="1.72" />
          <rect x="1.44" y="2.11" width="1.4" height=".62" />
        </g>
        <g v-else stroke="#edc59c" stroke-width=".045" fill="#76536a">
          <rect x="-5.8" y="-4.5" width="11.6" height="9" stroke-width=".07" fill="none"/>
          <rect x="-5.75" y="-4.44" width="11.5" height="3.35" fill="#764056" fill-opacity=".72"/>
          <rect x="-2.26" y="-4.33" width="4.52" height=".18" fill="#fca2be"/>
          <circle v-for="[x,z,r] in [[0,-2.95,.58],[-.74,-3.45,.34],[.69,-3.56,.38],[-.85,-2.78,.36],[.85,-2.64,.32]]" :key="x" :cx="x" :cy="z" :r="r" fill="#f0b060"/>
          <g v-for="s in [1,-1]" :key="s">
            <rect x="3.96" y="-3.21" width=".93" height=".82" :transform="'scale('+s+' 1)'" fill="#3c2841"/>
            <rect x="2.3" y="3.53" width="2.5" height=".67" :transform="'scale('+s+' 1)'"/>
            <circle :cx="s*1.78" cy="-1.95" r=".33" :fill="s>0?'#89dbff':'#ff9fca'"/>
            <line :x1="s*1.78" y1="-1.95" :x2="s*1.45" y2="-2.98" stroke-width=".12"/>
          </g>
          <rect x="-5.73" y="-1.1" width=".15" height="3.18" fill="#8ad8dc"/>
          <rect x="-5.55" y="-.88" width="1.09" height="2.78" rx=".2" fill="#a34b70"/>
          <rect x="-3.93" y="-.68" width=".96" height="1.42" rx=".13" fill="#bd8d69"/>
          <rect x="4.43" y="-.69" width="1.14" height="2.46" rx=".08"/>
          <line v-for="i in 9" :key="i" x1="4.68" x2="5.32" :y1="i*.23-.61" :y2="i*.23-.61"/>
          <rect x="-3.57" y="1.16" width=".88" height=".8" fill="#ffcc79" transform="rotate(-8 -3.13 1.55)"/>
          <rect x="-.8" y="4.23" width="1.6" height=".24" fill="#85d9b4"/>
        </g>
      </svg>
      <svg class="studio-plan heading" :viewBox="outside?'-10 -7.5 20 20':home?'-3.1 -3 6.2 6':'-6 -4.7 12 9.4'" aria-hidden="true">
        <g v-if="position">
          <circle :cx="position.x" :cy="position.z" :r="home ? .25 : .45" fill="#fff58922" stroke="#ffde77" stroke-width=".03"/>
          <path :transform="pointer" d="M0-.38 .25.26 0 .14 -.25.26Z" fill="#ffdd68" stroke="#20142b" stroke-width=".05"/>
        </g>
      </svg>
      <button v-for="(point,id) in place.presets" :key="id" type="button" :style="pin(id)" :data-point="id" @click="$emit('jump',id)"><span>{{ point[0] }}</span></button>
    </div>
    <p>{{ outside?'在唱片行试听，去面摊歇脚。巷子尽头有电车经过。':home?'点窗切换昼夜，点雨云看雨。相机拍好的照片能挂在门边。':'点音箱开合奏，点招牌换灯光。沙发后面的街窗可以看雨。' }}</p>
    <p class="keyboard-help">WASD 移动　← → 转身　R / F 抬头低头<br>E 互动　M 导览　Esc 离开</p>
  </div>
</template>

<style>
.studio-sheet[data-panel=map]{width:min(508px,95vw);max-height:95dvh}
.studio-sheet .floor-guide p{margin:8px 0 12px}
.floor-guide p span{float:right;color:#ffde77;font-weight:bold}
.studio-jumps {position:relative;margin:8px 0 13px;isolation:isolate;
  background:linear-gradient(#ffe2a90c 1px,transparent 1px),linear-gradient(90deg,#ffe2a90c 1px,transparent 1px),#32253d;
  background-size:17px 17px;border:1px solid #76566a;border-radius:4px}
.studio-plan.heading{position:absolute;inset:0;z-index:1;pointer-events:none}
.studio-plan{display:block;width:100%;height:auto}
/* Keep centering independent of the shared button press transform. */
.studio-view .studio-jumps button{background:transparent;border:none;padding:0;position:absolute;translate:-50% -50%;color:#fff3d8}
.studio-jumps button span{display:block;padding:6px 9px;background:#23192e;border:1px solid #c79ba2;font-size:13px;line-height:1.45;border-radius:5px;box-shadow:0 3px #180f23}
.studio-jumps button:is(:hover,:focus-visible) span,.studio-jumps [data-point=tapes] span{background:var(--accent);color:#231729;border-color:#ffeead;font-weight:bold}
.studio-jumps button[data-point=start] span{color:#36263e;background:#ffedcb}
.studio-sheet .floor-guide .keyboard-help {color:#d5b6ca;margin:0;font-size:13px}
@media(max-width:400px){.studio-jumps button span{padding:5px;font-size:12px}}
@media(min-width:540px) and (max-height:540px){
  .studio-sheet[data-panel=map]{width:min(680px,96vw);max-height:96dvh}
  .studio-sheet[data-panel=map] > div{padding:5px 12px 9px;display:grid;grid-template-columns:1fr 1fr;gap:0 18px;align-items:center}
  .studio-sheet[data-panel=map] header{grid-column:2}
  .studio-sheet[data-panel=map] header h2{font-size:17px}
  .floor-guide{display:contents}
  .floor-guide p{grid-column:2;font-size:12px}
  .floor-guide p span{float:none;display:block;margin-top:6px}
  .studio-jumps{grid-area:1/1/span 4;max-height:88dvh;margin:0;justify-self:center;width:100%;max-width:90dvh}
  .studio-jumps button span{font-size:12px;padding:4px}
  .studio-sheet .floor-guide .keyboard-help {font-size:10px}
}
</style>

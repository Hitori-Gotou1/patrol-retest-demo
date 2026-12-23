<script setup>
import { computed, onBeforeUnmount, ref } from 'vue';
import { tracks, stage } from './layout.js';
import { audible, readSlot, writeSlot } from './tapes.js';

const props=defineProps({
  initialSlot:Number, current:Object, getStem:Function, running:Boolean, canPlay:Boolean,
});
const emit=defineEmits(['load','mixer','changed']);
const slots=ref(tracks.map((_,i)=>readSlot(i)));
const index=ref(props.initialSlot), confirm=ref(''), message=ref(''), busy=ref(false);
const title=ref(props.current.title);
const slot=computed(()=>slots.value[index.value]);
const stored=computed(()=>slot.value?.take);
const empty=computed(()=>slots.value.findIndex(s=>s.raw===null));
const number=i=>'0'+(i+1);
const take=computed(()=>stored.value || props.current);
const name=computed(()=>stored.value?.title || title.value.trim() || props.current.title);
const blocked=computed(()=>slots.value.every(s=>s.blocked));
const occupied=computed(()=>slot.value?.raw!=null);
const valid=computed(()=>audible(take.value));
const live=computed(()=>{
  if(!props.running||!valid.value)return false;
  if(!stored.value)return true;
  const a=props.current,b=stored.value;
  return String(a.melody)===String(b.melody) && tracks.every(({id})=>
    a.playing.includes(id)===b.playing.includes(id) && a.levels[id]===b.levels[id]);
});
const color=computed(()=>tracks[index.value]?.color||'#ffb8d0');
let disposed=false;
onBeforeUnmount(()=>{disposed=true;});
function select(i){
  index.value=i;
  confirm.value=message.value='';
}
function change(remove=false){
  const i=index.value<0?empty.value:index.value;
  if(i<0)return;
  const mode=remove?'erase':'write';
  if(slots.value[i].raw!=null&&confirm.value!==mode){
    confirm.value=mode;
    message.value='';
    return;
  }
  const error=writeSlot(i,slots.value[i].raw,remove?null:{...props.current,title:title.value.trim()||props.current.title});
  slots.value[i]=readSlot(i);
  emit('changed');
  select(i);
  message.value=error||(remove?'已清空这盘带子。':'已存到本机，包含旋律、声部、推子和舞台灯光。');
}
async function download(){
  busy.value=true;
  const settings=take.value;
  const file=name.value.replace(/[\\/:*?"<>|]/g,'_')+' · STARRY.wav';
  try {
    const {exportTake}=await import('./mixdown.js');
    if(disposed)return;
    const blob=await exportTake({...settings,getStem:props.getStem});
    if(disposed)return;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download=file;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    message.value='已生成 8 秒 WAV · '+file;
  } catch(err) {
    message.value=err.code==='EMPTY_TAKE'?err.message:'合成失败，请稍后重试。';
  } finally { busy.value=false; }
}
</script>

<template>
  <div class="tape-deck" :style="{'--shell':color}">
    <div class="tape-bank" role="group" aria-label="选择当前合奏或本机排练带">
      <button type="button" :disabled="busy" :aria-pressed="index===-1" @click="select(-1)">当前</button>
      <button v-for="(s,i) in slots" :key="i" type="button" class="tape-slot" :style="{'--shell':tracks[i].color}"
        :aria-pressed="index===i" :disabled="busy" :aria-label="number(i)+' '+(s.take?.title||(s.raw!=null?'数据异常':'空带'))" @click="select(i)">
        <b>{{ number(i) }}</b><small>{{ s.take?.title||(s.raw!=null?'异常':s.blocked?'不可用':'空带') }}</small>
      </button>
    </div>
    <div class="cassette" :class="{spinning:live}">
      <div class="sticker">
        <div class="tape-name">
          <b>{{ stored?number(index):'A' }}</b>
          <strong v-if="stored" :title="name">{{ name }}</strong>
          <input v-else v-model="title" aria-label="当前带名" maxlength="16" :disabled="busy" :placeholder="current.title" @focus="$event.target.select()">
          <em>STARRY<span>★</span></em>
        </div>
        <div class="stripe">
          <div class="window"><i></i><span></span><i></i></div>
        </div>
        <div class="tape-spec"><b>TYPE I　/　120 BPM</b><b>{{ stored?'SAVED':'MIX' }}　00:08</b></div>
      </div>
      <div class="bridge"><i></i><i></i><i></i><i></i></div>
    </div>
    <div class="tape-info">
      <div class="tape-parts"><span v-for="t in tracks" :key="t.id" :style="{color:take.playing.includes(t.id)?t.color:'#ae9cb2'}">
        {{ t.id==='mic'?(take.melody?'小样':'旋律'):t.label }} <b>{{ take.playing.includes(t.id)?take.levels[t.id]+'%':'—' }}</b>
      </span></div>
      <p>{{ stored?'已存合奏':'当前合奏' }}　·　{{ stage.modes[take.look] }}　·　四小节</p>
      <template v-if="confirm">
        <p role="alert">{{ confirm==='erase'?'清空':'用当前合奏覆盖' }} {{ number(index) }}「{{ stored?.title||'异常数据' }}」？</p>
        <div class="tape-buttons">
          <button type="button" @click="confirm=''">取消</button>
          <button type="button" class="tape-primary" @click="change(confirm==='erase')">{{ confirm==='erase'?'确认清空':'确认覆盖' }}</button>
        </div>
      </template>
      <template v-else>
        <div class="tape-buttons">
          <button v-if="stored" type="button" class="tape-primary tape-load" :disabled="busy"
            @click="emit('load',stored)">{{ canPlay?'载入并试听':'载入调音台' }}</button>
          <button v-else-if="blocked" type="button" disabled>无法存档</button>
          <button v-else-if="index===-1 && empty<0" type="button" @click="select(0)" :disabled="busy">选择旧带</button>
          <button v-else type="button" class="tape-primary tape-save" :disabled="busy||!valid||slot?.blocked" @click="change()">
            {{ occupied?'覆盖':'存入' }} {{ number(index===-1?empty:index) }}
          </button>
          <button type="button" class="tape-wav" :disabled="busy||!valid" @click="download">{{ busy?'合成中…':'下载 WAV ↓' }}</button>
        </div>
        <div class="tape-actions">
          <button type="button" class="back-mix" :disabled="busy" @click="emit('mixer')">← 调音台</button>
          <button v-if="stored" type="button" class="overwrite" :disabled="busy||!audible(current)" @click="change()">改录当前</button>
          <button v-if="occupied" type="button" class="erase" :disabled="busy" @click="change(true)">清空</button>
        </div>
        <p class="deck-message" role="status">{{ message||(blocked||slot?.blocked?'存储不可用，可下载 WAV。':occupied&&!stored?'这盘带子无法读取。可清空或确认覆盖。':
          !valid?'去调音台加入乐器，推高音量再录制。':stored?'载入会替换当前合奏，调音台可以撤销。':empty<0?'四盘已满。选一盘旧带可改录当前合奏。':'点带名可修改，选空带存到本机。只导出合成声部。') }}</p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.tape-bank,.tape-buttons,.tape-actions,.tape-parts,.tape-name,.tape-spec,.bridge,.window{display:flex;align-items:center;justify-content:space-between;gap:6px}
.tape-bank{margin:12px 0 16px}
.tape-bank button{padding:5px 3px;flex:1;min-width:0;display:grid;gap:1px;grid-template-columns:minmax(0,1fr);line-height:1.25;background:#161221;border-color:#614861}
.tape-bank button[aria-pressed=true],.tape-buttons .tape-primary{background:var(--shell);color:#21152c;font-weight:750;border-color:var(--shell)}
.tape-bank b{font:800 14px var(--mono);color:var(--shell)}
.tape-bank button[aria-pressed=true] b{color:inherit}
.tape-bank small{display:block;overflow:hidden;text-overflow:ellipsis;font-size:11px}
.cassette{position:relative;container-type:inline-size;aspect-ratio:1.69;isolation:isolate;background:linear-gradient(167deg,#514454,#2e273c 56%,#1b1723);border-radius:9px;border:2px solid #15101c;box-shadow:inset 0 0 0 2px #897b86,0 4px 0 #0c0913,0 10px 15px #100b1955}
.cassette:before{content:'';position:absolute;inset:4%;background:repeating-linear-gradient(#181221 0 1px,transparent 1px 3px);border-radius:6px}
.sticker{position:absolute;inset:6% 5% 24%;background:#f7eed6;color:#221b2d;border-radius:5px;box-shadow:0 0 0 2px #110d19;overflow:hidden}
.tape-name{height:32%;margin:0 4%;gap:3cqw}
.tape-name b{font:900 4cqw Arial,sans-serif;background:#2c2537;color:#fbf2d8;border-radius:2px;padding:.45cqw 1.4cqw}
.tape-name input,.tape-name strong{min-width:0;flex:1;width:5em;color:#432442;border:none;border-bottom:1px solid #a38e83;background:none;padding:0 1px;height:9cqw;line-height:1.5;font-size:clamp(15px,4.7cqw,21px);font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transform:rotate(-2deg)}
.tape-name input{user-select:text;touch-action:auto;font-size:max(16px,4.7cqw)}
.tape-name em{font:italic 1000 4cqw Arial,sans-serif;letter-spacing:-.05em;transform:skew(-7deg)}
.tape-name em span{color:#d44574}
.stripe{height:49%;background:linear-gradient(var(--shell) 65%,#292236 65% 72%,var(--shell) 72% 80%,#292236 80% 87%,var(--shell) 87%);display:grid;place-items:center}
.window{width:65%;height:80%;border-radius:30px;padding:0 2cqw;background:#221c2d;box-shadow:0 1px 0 #f2d3bc, inset 0 0 0 2px #100c18}
.window i{display:block;width:11cqw;aspect-ratio:1;background:radial-gradient(circle,#181122 44%,transparent 45% 57%,#fff4dc 58%),repeating-conic-gradient(#f9eacb 0deg 16deg,#171324 16deg 60deg);border-radius:50%}
.window span{height:62%;width:43%;border-radius:2px;border:2px solid #100b1c;background:radial-gradient(circle at -100% 50%,#5a3c44 71%,transparent 72%),radial-gradient(circle at 193% 50%,#5a3c44 63%,transparent 64%),repeating-linear-gradient(90deg,#aa927e 1px,#e7cbb2 1px 2cqw)}
.tape-spec{height:19%;padding-inline:5%;font:800 2.9cqw var(--mono)}
.bridge{position:absolute;bottom:0;height:19%;width:66%;left:17%;background:#514659;clip-path:polygon(5% 0,95% 0,100% 100%,0 100%);padding:3% 7% 1%;border-top:2px solid #917f8c}
.bridge i{background:#130d1b;width:4cqw;height:4cqw;border-radius:50%;box-shadow:inset 0 1px 2px black,0 1px 1px #978299}
.bridge i:nth-child(2),.bridge i:nth-child(3){border-radius:2px}
.tape-parts{margin-top:17px;gap:3px}
.tape-parts span{flex:1;text-align:center;font-size:12px;border-bottom:2px solid;padding-bottom:5px}
.tape-parts b{font:700 13px var(--mono)}
.tape-info p{margin:9px 0;font-size:13px}
.tape-buttons button{flex:1;padding:0 4px}
.tape-actions button{background:none;border:none;font-size:13px;padding:0 4px;color:#efc3c9}
.tape-actions .back-mix{margin-right:auto;color:var(--accent)}
.tape-info .deck-message{margin:0;font-size:12px;color:#dcc6cf;overflow-wrap:anywhere}
@media(prefers-reduced-motion:no-preference){
  html:not([data-motion=reduce]) .spinning .window i{animation:wind 2.8s linear infinite}
  @keyframes wind {to{transform:rotate(360deg)}}
}
@media(max-width:380px){.tape-parts b{display:block}.tape-parts span{font-size:11px}}
@media(min-width:540px) and (max-height:540px){
 .tape-deck{display:grid;grid-template-columns:1fr 1fr;column-gap:16px;align-items:center}
 .tape-bank{grid-area:1 / 1;margin:0 0 9px;gap:3px}
 .tape-info{grid-area:1 / 2 / span 2}
 .tape-parts{margin:0}.tape-parts b{display:block}
 .tape-info p{font-size:12px;margin:5px 0}
 .cassette{grid-area:2 / 1}
 .tape-buttons button,.tape-actions button{font-size:12px;padding-inline:3px}
}
</style>

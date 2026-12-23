<script setup>
import { ref, onBeforeUnmount, watch } from 'vue';

const props=defineProps({
  notes:Array, meters:Function, running:Boolean, home:Boolean, busy:Boolean,
  canPlay:Boolean, active:Boolean,
});
const emit=defineEmits(['edit','play','send','restore','mixer']);
const pitches=['休止','G','A','B','D','E'];
const beat=ref(-1), storage=ref('');
let timer;
const pulse=()=>{
  const time=props.meters()?.time;
  beat.value=time==null?-1:Math.floor(time*2)%8;
};
watch(()=>props.running,running=>{
  clearInterval(timer);
  beat.value=-1;
  if(running)timer=setInterval(pulse,64);
},{immediate:true});
onBeforeUnmount(()=>clearInterval(timer));
function edit(i,key){
  const copy=props.notes.slice();
  copy[i]=copy[i]===key?0:key;
  storage.value='';
  emit('edit',copy);
}
function save(){
  try {
    localStorage.setItem('hitori:studio:riff:1',JSON.stringify(props.notes));
    storage.value='下次打开录音桌时会读入这八拍。';
  } catch {storage.value='无法保存到本机，仍可以带到舞台。';}
}
</script>

<template>
  <div class="riff-pad">
    <p>每列一拍，点格子选音，再点一次留空。两小节循环，替换合奏的第四声部。</p>
    <div class="riff-grid" aria-label="八拍吉他旋律">
      <span>♩</span><span v-for="i in 8" :key="i" :class="{beat:beat===i-1}">{{ i }}</span>
      <template v-for="key in [5,4,3,2,1]" :key="key">
        <span>{{ pitches[key] }}</span>
        <button v-for="(note,i) in notes" :key="i" type="button" :aria-pressed="key===note"
          :aria-label="'第'+(i+1)+'拍 '+pitches[key]" :class="{beat:beat===i}" @click="edit(i,key)">
          {{ key===note ? pitches[key] : '·' }}
        </button>
      </template>
    </div>
    <div class="riff-buttons">
      <button type="button" @click="save">存到本机</button>
      <button v-if="canPlay" type="button" @click="emit('play')" :disabled="busy||(!running&&!notes.some(Boolean))">
        {{ busy?'准备中':running?'静音':active?'播放小样':'试听小样' }}
      </button>
      <button v-else type="button" @click="emit('mixer')">去调音台开声</button>
      <button type="button" class="send-riff" @click="emit('send')" :disabled="!notes.some(Boolean)">{{ home?'带去排练室 ↗':'加入合奏' }}</button>
    </div>
    <p role="status">{{ !notes.some(Boolean)?'先选一个音，再去排练吧。':storage||'只合成吉他声音，不会录音。' }}
      <button v-if="active" type="button" @click="emit('restore')">恢复原曲</button>
    </p>
  </div>
</template>

<style scoped>
.riff-grid {display:grid;grid-template-columns:18px repeat(8,1fr);gap:4px;align-items:center;text-align:center;font:bold 13px var(--mono);color:#efc6bb}
.riff-grid button {padding:0;min-width:0;min-height:clamp(35px,5.5dvh,49px);font-weight:bold;background:#3c3048;color:#cba1bc;border-color:#ffffff21}
.riff-grid button:nth-child(9n+6){border-left:2px solid #e8c18b9c}
.riff-grid button[aria-pressed=true]{color:#331a33;background:#ffadc8;border-color:#ffcbd3}
.riff-grid .beat {outline:2px solid #ffdf84;outline-offset:-2px;color:#ffe7a4}
.riff-grid span.beat,.riff-grid button.beat[aria-pressed=true]{background:#ffdf84;color:#291930}
.riff-buttons {display:flex;gap:6px;flex-wrap:wrap;margin-top:15px}
.riff-buttons button {flex:auto;padding-inline:8px;font-size:13px}
.riff-buttons .send-riff {background:var(--accent);color:#231932;font-weight:bold}
.riff-pad p button {display:inline-flex;color:#ffd986;font-size:13px;border:0;text-decoration:underline;background:none;padding:0 4px}
.riff-pad p:last-child{margin-bottom:0}
@media(max-width:370px){.riff-grid{gap:2px}.riff-buttons button{font-size:12px;padding-inline:4px}}
@media(min-width:540px) and (max-height:515px){
  .riff-pad {display:grid;grid-template-columns:minmax(0,1fr) 152px;column-gap:14px}
  .riff-grid {grid-area:1 / 1 / span 3;gap:3px}
  .riff-pad p{font-size:12px;line-height:1.4;margin:1px 0}
  .riff-grid button{min-height:clamp(29px,10dvh,40px)}
  .riff-buttons {margin:5px 0;gap:3px}
  .riff-buttons button{font-size:12px;min-height:38px;padding-inline:5px}
  .riff-pad p button{min-height:25px}
}
</style>

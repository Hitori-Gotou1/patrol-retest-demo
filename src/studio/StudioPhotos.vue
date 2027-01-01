<script setup>
import { computed, ref, watch, onBeforeUnmount } from 'vue';
import { dishes } from './sobaMenu.js';

const props=defineProps({album:Object,book:Object,shot:Object,slot:Number});
const emit=defineEmits(['compose','wall','guide']);
const {photos,temporary,busy,pin,remove}=props.album;
const selected=ref(props.slot);
const collected=ref(false),collecting=ref(false);
async function collect(){
  if(collected.value)return emit('guide');
  const frame=current.value;
  collecting.value=true;
  try{
    await props.book.add(frame);
    if(current.value===frame){
      collected.value=true;
      notice.value=props.book.temporary?'已收录，本次离开页面前请下载观测卡。':'已收入图鉴 · 仅存本机，可下载观测卡。';
    }
  }catch{
    notice.value='缩略图生成失败，仍可保存原片。';
  }finally{collecting.value=false;}
}
const showingShot=ref(!!props.shot);
const saved=ref('');
const confirm=ref(false), notice=ref('');
const clips=computed(()=>Array.from({length:6},(_,i)=>photos.value.find(item=>item.slot===i)));
const current=computed(()=>showingShot.value?props.shot:clips.value[selected.value]);
const mounted=computed(()=>photos.value.find(item=>item.stamp===saved.value));
const greeting=ref(''), ticket=ref(''), printing=ref(false);
const postcard=computed(()=>current.value?.soar||current.value?.moon||current.value?.cape||current.value?.voyage);
const ticketLabel=computed(()=>current.value?.port?'剧场票根':current.value?.soar?'云海明信片':current.value?.moon?'星海明信片':current.value?.dive?'潜航纪念券':current.value?.voyage?'观鲸明信片':current.value?.cape?'海岬明信片':current.value?.coast?'沿海一日券':current.value?.park?'游乐园票根':
  current.value?.street&&current.value.pose.seated&&dishes[current.value.meal]?'夜食纪念券':'');
let revision=0, refresh;
function clearTicket(){
  clearTimeout(refresh);
  revision++;
  if(ticket.value)URL.revokeObjectURL(ticket.value);
  ticket.value='';
  printing.value=false;
}
watch(current,shot=>{
  collected.value=false;
  clearTicket();
  greeting.value='';
  if(shot?.postcard)toggleTicket();
},{immediate:true});
// Keep the paper in place during edits. Wait for the IME to finish and
// prevent an older image from becoming the download after a later edit.
watch(greeting,()=>{
  if(!ticket.value&&!printing.value)return;
  clearTimeout(refresh);
  const token=++revision;
  printing.value=true;
  refresh=setTimeout(()=>renderTicket(token),280);
},{flush:'sync'});
onBeforeUnmount(clearTicket);
function toggleTicket(){
  if(ticket.value)return clearTicket();
  renderTicket(++revision);
}
async function renderTicket(token){
  const shot=current.value;
  printing.value=true;
  notice.value='';
  try{
    const render=shot.port?(await import('./portTicket.js')).printPortTicket:
      shot.dive?(await import('./diveTicket.js')).printDiveTicket:
      shot.soar||shot.moon||shot.cape||shot.voyage?(await import('./capeCard.js')).printPostcard:
      shot.coast?(await import('./coastTicket.js')).printCoastTicket:shot.park?(await import('./parkTicket.js')).printParkTicket:
      (await import('./sobaTicket.js')).printSobaTicket;
    const blob=await render(shot,greeting.value);
    if(token===revision){
      if(ticket.value)URL.revokeObjectURL(ticket.value);
      ticket.value=URL.createObjectURL(blob);
    }
  }catch{
    if(token===revision){
      clearTicket();
      notice.value=ticketLabel.value+'生成失败，仍可保存原图。';
    }
  }finally{
    if(token===revision)printing.value=false;
  }
}
function choose(slot,draft=false){
  notice.value='';
  confirm.value=false;
  showingShot.value=draft;
  selected.value=slot;
}
async function hang(){
  const {url,...record}=props.shot;
  const pinned=await pin(record);
  if(pinned)saved.value=pinned.stamp;
  else notice.value='照片墙已满，请先取下一张';
}
async function takeDown(){
  const ok=await remove(current.value);
  choose(-1);
  notice.value=ok?'已取下，空位可以挂新照片了':'无法取下，请检查存储或重新打开';
}
</script>

<template>
  <section class="prints" :class="{reviewing:current}">
    <template v-if="current">
      <figure :class="{souvenir:ticket}">
        <img class="snapshot" :src="ticket||current.url" :alt="ticket?ticketLabel:current.label+'的无界面照片'">
        <figcaption v-if="!ticket"><b>{{ current.label }}</b><span>{{ current.port?'时钟港':current.soar?'风铃群岛':current.moon?'星海列车':current.dive?'萤火号':current.reef?'海底回廊':current.voyage?'星砂丸':current.cape?'海岬':current.coast?'海风站':current.street?'夜街':current.home?'一里的家':'STARRY' }} · {{ current.format==='native'?'':current.format+' · ' }}{{ current.zoom.toFixed(1) }}×</span></figcaption>
      </figure>
      <div class="print-tools">
        <template v-if="confirm">
          <p>从照片墙取下后，原图和机位都会从本机删除。</p>
          <button type="button" @click="confirm=false">取消</button>
          <button type="button" class="remove-print" :disabled="busy" @click="takeDown">确认取下</button>
        </template>
        <template v-else>
          <label v-if="postcard" class="cape-note">
            写一句话
            <input v-model="greeting" maxlength="18" :placeholder="current.soar?'风穿过云海，把铃声捎给你。':current.moon?'下一站是月亮，鲸在等你。':current.voyage?'从鲸见湾，寄一片海给你。':'灯塔亮了，海上也回了一盏灯。'" @keydown.enter="!$event.isComposing&&!printing&&!ticket&&toggleTicket()">
          </label>
          <a class="studio-download" :aria-disabled="printing" :href="printing?null:ticket||current.url" :download="(ticket?ticketLabel+'-'+(postcard||current.port||current.dive||current.coast||current.park?current.label:dishes[current.meal].name):current.label)+'.png'">
            {{ printing?'正在印制…':ticket?(postcard?'保存明信片':current.port||current.park?'保存票根':'保存纪念券'):'保存照片' }} ↓
          </a>
          <button v-if="current.reef&&current.subject&&book" type="button" class="ticket-toggle add-species" :disabled="collecting" @click="collect">
            {{ collecting?'收录中…':collected?'查看图鉴':book.slots[current.subject]?'替换图鉴照片':'收入图鉴' }}
          </button>
          <button v-if="ticketLabel" class="ticket-toggle" type="button" :disabled="printing" :aria-pressed="!!ticket" @click="toggleTicket">
            {{ ticket?'返回原图':'印'+ticketLabel }}
          </button>
          <button type="button" class="reframe" @click="emit('compose',current)">{{ showingShot?'重新取景':'回到机位' }}</button>
          <template v-if="showingShot">
            <button v-if="mounted" class="pin-print" type="button" @click="emit('wall')">去照片墙 ↗</button>
            <button v-else type="button" class="pin-print" :disabled="busy||photos.length===6" @click="hang">挂到家里</button>
          </template>
          <button v-else type="button" class="remove-print" @click="confirm=true">从墙上取下</button>
          <button type="button" class="view-album" @click="choose(-1)">相册 · {{ photos.length }}/6</button>
          <p role="status">{{ notice || (current.reef&&!current.subject?'取景时选一种动物，把它放在画面中央，就能收入图鉴。':postcard?(ticket?'请下载留存题字，照片墙只保留原图和机位。':mounted?(current.soar?'原片已挂在家里。回访时会恢复飞行机位与风铃。':current.moon?'原片已挂在家里。回到机位时，列车和星鲸会停在拍照的那一刻。':'原片已挂在家里。回到机位时，船也会停在原处。'):'题字只在本机印制，最多 18 字。'):current.port?(ticket?'票根可单独保存，照片墙保留原图。':'回到机位会恢复布景和乐手灯光，保留你现在的混音。'):ticket?'纪念券可单独保存，照片墙保留原图。':showingShot?(mounted?'已挂在房门旁 · 0'+(mounted.slot+1):photos.length===6?'墙已挂满，可去相册取下一张':'可长按保存，或挂到一里的房间。'):current.dive?'回到机位，舱灯和窗外都会停在拍照的那一刻。':current.coast?'回到机位会停在这段海岸，退出取景后可继续漫游。':current.park?'回到机位会保留当时的八拍，不会改动现在的小样。':current.bay?.style?'回到机位，花火的位置和曝光方式会一起恢复。':current.meteor?'回到原机位，流星也会停在同一处。':current.projector?'回到原机位，星空灯会亮起拍照时的图案。':current.fish?'回到拍照的瞬间，保留鱼的位置和缸灯。':current.railway?'回到拍照时的机位，电车停在按下快门的那一刻。':'回到拍照时的位置、光线和天气。') }}</p>
        </template>
      </div>
    </template>
    <template v-else>
      <div class="print-grid">
        <button type="button" v-for="(pic,i) in clips" :key="i" :disabled="!pic" @click="choose(i)">
          <img v-if="pic" :src="pic.url" alt="">
          <i v-else aria-hidden="true">＋</i>
          <span><small>0{{ i+1 }}</small>{{ pic?.label||'空位' }}</span>
        </button>
      </div>
      <div class="print-footer">
        <p role="status">{{ notice || (photos.length?'点一张看原图，或回到当时的机位。':'点相机拍照，再选「挂到家里」。') }}</p>
        <button v-if="shot" type="button" @click="choose(-1,true)">回到新照片</button>
      </div>
    </template>
    <p v-if="temporary" class="print-warning" role="status">浏览器存储不可用，新照片仅本次漫游可见，请下载留存。</p>
  </section>
</template>

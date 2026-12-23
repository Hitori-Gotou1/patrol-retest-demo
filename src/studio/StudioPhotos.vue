<script setup>
import { computed, ref } from 'vue';

const props=defineProps({album:Object,shot:Object,slot:Number});
const emit=defineEmits(['compose','wall']);
const {photos,temporary,busy,pin,remove}=props.album;
const selected=ref(props.slot);
const showingShot=ref(!!props.shot);
const saved=ref('');
const confirm=ref(false), notice=ref('');
const clips=computed(()=>Array.from({length:6},(_,i)=>photos.value.find(item=>item.slot===i)));
const current=computed(()=>showingShot.value?props.shot:clips.value[selected.value]);
const mounted=computed(()=>photos.value.find(item=>item.stamp===saved.value));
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
      <figure>
        <img class="snapshot" :src="current.url" :alt="current.label+'的无界面照片'">
        <figcaption><b>{{ current.label }}</b><span>{{ current.street?'夜街':current.home?'一里的家':'STARRY' }} · {{ current.zoom.toFixed(1) }}×</span></figcaption>
      </figure>
      <div class="print-tools">
        <template v-if="confirm">
          <p>从照片墙取下后，原图和机位都会从本机删除。</p>
          <button type="button" @click="confirm=false">取消</button>
          <button type="button" class="remove-print" :disabled="busy" @click="takeDown">确认取下</button>
        </template>
        <template v-else>
          <a class="studio-download" :href="current.url" :download="current.label+'.png'">保存照片 ↓</a>
          <button type="button" class="reframe" @click="emit('compose',current)">{{ showingShot?'重新取景':'回到机位' }}</button>
          <template v-if="showingShot">
            <button v-if="mounted" class="pin-print" type="button" @click="emit('wall')">去照片墙 ↗</button>
            <button v-else type="button" class="pin-print" :disabled="busy||photos.length===6" @click="hang">挂到家里</button>
          </template>
          <button v-else type="button" class="remove-print" @click="confirm=true">从墙上取下</button>
          <button type="button" class="view-album" @click="choose(-1)">相册 · {{ photos.length }}/6</button>
          <p role="status">{{ notice || (showingShot?(mounted?'已挂在房门旁 · 0'+(mounted.slot+1):photos.length===6?'墙已挂满，可去相册取下一张':'可长按保存，或挂到一里的房间。'):'回到拍照时的位置、光线和天气。') }}</p>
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

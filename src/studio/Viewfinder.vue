<script setup>
import TrainStrip from './TrainStrip.vue';
import { formats, printSize } from './framing.js';
defineProps({train:Object,nextView:String,format:String,zoom:Number,busy:Boolean,desktop:Boolean,looking:Boolean});
defineEmits(['seek','run','view','zoom','format','close','shoot']);
const grid=defineModel('grid',{type:Boolean,required:true});
</script>

<template>
  <div class="viewfinder">
    <div class="finder-frame">
      <div v-if="grid" class="thirds" aria-hidden="true"></div>
      <span v-if="printSize(format)" class="finder-size">PNG · {{ printSize(format).join(' × ') }}</span>
    </div>
    <div class="finder-top">
      <button type="button" @click="$emit('close')">‹ 返回漫游 <kbd v-if="desktop">C</kbd></button>
      <span v-if="desktop" class="finder-mode">{{ looking?'移动鼠标转头 · Q 释放鼠标':'Q 恢复转向' }}</span>
      <button type="button" :aria-pressed="grid" @click="grid=!grid">
        <svg viewBox="0 0 24 24"><path d="M8 2v20M16 2v20M2 8h20M2 16h20"/></svg>构图线 <kbd v-if="desktop">G</kbd>
      </button>
    </div>
    <div class="finder-formats" role="group" aria-label="照片比例" aria-keyshortcuts="R">
      <button v-for="item in formats" :key="item" type="button" :data-format="item"
        :aria-pressed="format===item" @click="$emit('format',item)">{{ item==='native'?'原幅':item }}</button>
      <kbd v-if="desktop">R</kbd>
    </div>
    <TrainStrip v-if="train" :train="train" :desktop="desktop" :next-view="nextView"
      @seek="$emit('seek',$event)" @run="$emit('run')" @view="$emit('view')" />
    <div class="finder-base">
      <button type="button" aria-label="恢复一倍镜头" @click="$emit('zoom',1)">{{ zoom.toFixed(1) }}×</button>
      <label><span v-if="desktop">滚轮变焦 · 空格拍照</span><span v-else>单指转向 · 双指变焦</span>
        <input type="range" min="1" max="2.5" step=".1" aria-label="取景变焦" :aria-valuetext="zoom.toFixed(1)+' 倍'" :value="zoom" @input="$emit('zoom',+$event.target.value)">
      </label>
      <button type="button" class="shutter" :disabled="busy" aria-label="按下快门" @click="$emit('shoot')"></button>
    </div>
  </div>
</template>

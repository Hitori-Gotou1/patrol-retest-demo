<script setup>
import { fishNames } from './shoal.js';
import { specimen } from './reefLayout.js';
import TrainStrip from './TrainStrip.vue';
import { formats, printSize } from './framing.js';
defineProps({festival:Boolean,slow:Boolean,sky:Boolean,meteor:Boolean,fish:Boolean,coast:Boolean,moon:Boolean,pier:Boolean,dive:Boolean,reef:Boolean,subject:String,voyage:Boolean,train:Object,nextView:String,format:String,zoom:Number,busy:Boolean,desktop:Boolean,looking:Boolean});
defineEmits(['shutter','bloom','meteor','portrait','seek','run','view','zoom','format','close','shoot']);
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
      <button v-if="sky" class="star-shot" type="button" aria-keyshortcuts="F" :aria-pressed="meteor"
        :disabled="busy" @click="$emit('meteor')">
        <kbd v-if="desktop">F</kbd>{{ meteor?'移除流星':'定格流星' }}
      </button>
      <div v-else-if="festival" class="festival-shot" role="group" aria-label="花火取景">
        <button type="button" class="shutter-speed" :aria-pressed="slow" :disabled="busy" aria-keyshortcuts="F" @click="$emit('shutter')">
          <kbd v-if="desktop">F</kbd>慢门
        </button>
        <button type="button" class="finder-bloom" :disabled="busy" aria-keyshortcuts="V" @click="$emit('bloom')">
          <kbd v-if="desktop">V</kbd>换花样
        </button>
      </div>
      <span v-else-if="reef" class="reef-target" role="status">{{ specimen(subject)?.label||'对准动物' }}</span>
      <span v-else-if="desktop" class="finder-mode">{{ looking?'移动鼠标转头 · Q 释放鼠标':'Q 恢复转向' }}</span>
      <button type="button" :aria-pressed="grid" @click="grid=!grid">
        <svg viewBox="0 0 24 24"><path d="M8 2v20M16 2v20M2 8h20M2 16h20"/></svg>构图线 <kbd v-if="desktop">G</kbd>
      </button>
    </div>
    <div class="finder-formats" role="group" aria-label="照片比例" aria-keyshortcuts="R">
      <button v-for="item in formats" :key="item" type="button" :data-format="item"
        :aria-pressed="format===item" @click="$emit('format',item)">{{ item==='native'?'原幅':item }}</button>
      <kbd v-if="desktop">R</kbd>
    </div>
    <div v-if="fish" class="fish-portraits" role="group" aria-label="已定格 · 选择金鱼特写">
      <button v-for="(name,index) in ['全缸',...fishNames]" :key="name" type="button"
        :aria-keyshortcuts="String(index)" :disabled="busy" @click="$emit('portrait',index-1)">
        <kbd v-if="desktop">{{ index }}</kbd>
        <svg v-if="index" aria-hidden="true" viewBox="0 0 32 22">
          <path :fill="['','#ff6550','#ffbe3f','#fff5e3'][index]" d="M9 11Q5 5 1 3L2 11 1 19Q7 16 9 12Q22 26 31 11Q23 -4 9 10"/>
          <path v-if="index===3" d="M17 5Q23 1 29 8Q22 12 17 5" fill="#fa5035"/>
          <circle cx="25" cy="11" r="1.65" fill="#251225"/>
        </svg>{{ name }}
      </button>
    </div>
    <TrainStrip v-if="train" :train="train" :reef="reef" :moon="moon" :pier="pier" :dive="dive" :subject="subject" :coast="coast" :voyage="voyage" :desktop="desktop" :next-view="nextView"
      @seek="$emit('seek',$event)" @run="$emit('run')" @view="$emit('view',$event)" />
    <div class="finder-base">
      <button type="button" aria-label="恢复一倍镜头" @click="$emit('zoom',1)">{{ zoom.toFixed(1) }}×</button>
      <label><span v-if="desktop">滚轮变焦 · 空格拍照</span><span v-else>单指转向 · 双指变焦</span>
        <input type="range" min="1" max="2.5" step=".1" aria-label="取景变焦" :aria-valuetext="zoom.toFixed(1)+' 倍'" :value="zoom" @input="$emit('zoom',+$event.target.value)">
      </label>
      <button type="button" class="shutter" :disabled="busy" aria-label="按下快门" @click="$emit('shoot')"></button>
    </div>
  </div>
</template>

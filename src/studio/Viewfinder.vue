<script setup>
defineProps({zoom:Number,busy:Boolean,desktop:Boolean,looking:Boolean});
defineEmits(['zoom','close','shoot']);
const grid=defineModel('grid',{type:Boolean,required:true});
</script>

<template>
  <div class="viewfinder">
    <div v-if="grid" class="thirds" aria-hidden="true"></div>
    <div class="finder-top">
      <button type="button" @click="$emit('close')">‹ 返回漫游 <kbd v-if="desktop">C</kbd></button>
      <span v-if="desktop" class="finder-mode">{{ looking?'移动鼠标转头 · Q 释放鼠标':'Q 恢复转向' }}</span>
      <button type="button" :aria-pressed="grid" @click="grid=!grid">
        <svg viewBox="0 0 24 24"><path d="M8 2v20M16 2v20M2 8h20M2 16h20"/></svg>构图线 <kbd v-if="desktop">G</kbd>
      </button>
    </div>
    <div class="finder-base">
      <button type="button" aria-label="恢复一倍镜头" @click="$emit('zoom',1)">{{ zoom.toFixed(1) }}×</button>
      <label><span v-if="desktop">滚轮变焦 · 空格拍照</span><span v-else>拖动转向 · 滑动变焦</span>
        <input type="range" min="1" max="2.5" step=".1" aria-label="取景变焦" :aria-valuetext="zoom.toFixed(1)+' 倍'" :value="zoom" @input="$emit('zoom',+$event.target.value)">
      </label>
      <button type="button" class="shutter" :disabled="busy" aria-label="按下快门" @click="$emit('shoot')"></button>
    </div>
  </div>
</template>

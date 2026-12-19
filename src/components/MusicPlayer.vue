<script setup>
import { useMediaFocus } from '../composables/useMediaFocus.js';
import {motionPreference as createMotionQuery} from '../room/preferences.js';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useSoundPreferences } from '../composables/useSoundPreferences.js'
import { useLocalMotion } from '../composables/useLocalMotion.js'
import DemoSleeve from './DemoSleeve.vue'
import tracks from '../data/music.json'
import '../styles/music-player.css'
const claimMedia=useMediaFocus('music',pause);

const props = defineProps({ visualActive: { type: Boolean, default: true } })
const emit = defineEmits(['play', 'pause', 'energy'])
const audioElement = ref(null)
const spectrumCanvas = ref(null)
const selectedIndex = ref(0)
const isPlaying = ref(false)
const finished = ref(false)
const isLoading = ref(false)
const duration = ref(0)
const currentTime = ref(0)
const sounds = useSoundPreferences()
const volume = computed(() => sounds.preferences.music)
const effectiveVolume = sounds.effective('music')
const message = ref('')
const reducedMotion = ref(false)
const track = computed(() => tracks[selectedIndex.value])
const assetUrl = path => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
const displayedDuration = computed(() => duration.value || track.value.duration)
const progress = computed(() => displayedDuration.value > 0 ? currentTime.value / displayedDuration.value * 100 : 0)

const motion = useLocalMotion()
const list = ref(null)
const title = ref(null)
const audioFailed = ref(false)
const playback = computed(() => isLoading.value ? '加载中' : isPlaying.value ? '播放中'
  : audioFailed.value ? '读取失败' : finished.value ? '已播完' : currentTime.value ? '已暂停' : '未播放')
// Each local demo has four bars of four beats, as composed in generate-demo-audio.py.
const barStarts = [0, 3, 6, 9]
const currentBar = computed(() => finished.value ? -1 : barStarts.findLastIndex(at => currentTime.value >= at))
const practiceHint = computed(() => {
  if (message.value) return message.value
  if (isLoading.value) return '正在准备这段练习…'
  if (finished.value) return '已播完 · 再听一次，或选一小节'
  if (isPlaying.value) return '正在播放本站原创 Demo。'
  if (currentTime.value) return `停在 ${formatTime(currentTime.value)} · 按播放继续`
  return '按下播放，才让声音响起。'
})
const labels = tracks.map(({ title, subtitle }, i) => {
  const [style, name] = subtitle.split(' / ')
  const number = value => String(value).padStart(2, '0')
  return { name: `${number(i + 1)} / ${number(tracks.length)} · ${name}`, style, title: title.replace(/ · Demo$/, '') }
})

let context
let source
let analyser
let frequencyData
let animationFrame = 0
let mediaQuery
let requestId = 0
let wantsPlayback = false
let continuing = false
let disposed = false

function formatTime(seconds) {
  const value = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`
}

function stopVisualization() {
  if (animationFrame) cancelAnimationFrame(animationFrame)
  animationFrame = 0
  emit('energy', 0)
}

function drawSpectrum(live = false) {
  const canvas = spectrumCanvas.value
  const paint = canvas?.getContext('2d')
  if (!paint) return
  const { width, height } = canvas
  paint.clearRect(0, 0, width, height)
  paint.fillStyle = track.value.color
  const bars = 32
  const gap = 4
  const barWidth = (width - (bars - 1) * gap) / bars
  if (live && analyser && frequencyData) analyser.getByteFrequencyData(frequencyData)
  for (let index = 0; index < bars; index += 1) {
    // 只在实际播放时读取音频频谱；暂停/减少动态效果时显示安静的基线。
    const sample = live && frequencyData ? frequencyData[Math.floor(index * frequencyData.length / bars)] / 255 : 0
    const barHeight = Math.max(2, sample * (height - 4))
    paint.globalAlpha = live ? 0.5 + sample * 0.5 : 0.34
    paint.fillRect(index * (barWidth + gap), height - barHeight, barWidth, barHeight)
  }
  paint.globalAlpha = 1
  if (live && frequencyData) {
    const bass = frequencyData.subarray(0, 14);
    emit('energy', bass.reduce((total, sample) => total + sample, 0) / bass.length / 255)
  }
}

function startVisualization() {
  stopVisualization()
  if (isLoading.value || !analyser || reducedMotion.value || !isPlaying.value || document.hidden || !props.visualActive) {
    drawSpectrum(false)
    return
  }
  const frame = () => {
    animationFrame = 0
    if (disposed || !isPlaying.value || reducedMotion.value || document.hidden || !props.visualActive) return
    drawSpectrum(true)
    animationFrame = requestAnimationFrame(frame)
  }
  animationFrame = requestAnimationFrame(frame)
}

async function prepareAudio() {
  // AudioContext 仅由播放按钮或已播放状态下的手动切歌触发，不在挂载时创建。
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return // 不支持频谱时仍可使用浏览器原生音频播放。
  if (!context) {
    context = new AudioContextClass()
    analyser = context.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.78
    frequencyData = new Uint8Array(analyser.frequencyBinCount)
    source = context.createMediaElementSource(audioElement.value)
    source.connect(analyser)
    analyser.connect(context.destination)
  }
  if (context.state !== 'running') await context.resume()
  if (context.state !== 'running') throw new Error('Audio context is suspended')
}

async function startPlayback(token = ++requestId) {
  const audio = audioElement.value
  if (!audio || disposed) return
  wantsPlayback = true
  isLoading.value = true
  message.value = ''
  try {
    await prepareAudio()
    if (token !== requestId || disposed || !wantsPlayback) return
    audio.volume = effectiveVolume.value
    await audio.play()
    // 快速暂停、切歌或路由卸载可能使早先的 play Promise 晚到，旧请求不能更新新状态。
    if (token !== requestId || disposed) return
    isLoading.value = false
  } catch (error) {
    if (token !== requestId || disposed) return
    wantsPlayback = continuing = false
    isLoading.value = false
    isPlaying.value = false
    if (audio.error) audioFailed.value = true
    audio.pause()
    stopVisualization()
    drawSpectrum(false)
    message.value = error?.name === 'NotAllowedError'
      ? '浏览器暂未允许播放，请再点一次播放按钮。'
      : '暂时无法播放这段音频，请切换曲目或稍后再试。'
  }
}

function pause() {
  requestId += 1
  wantsPlayback = continuing = false
  isLoading.value = false
  audioElement.value?.pause()
  isPlaying.value = false
  stopVisualization()
  drawSpectrum(false)
}

defineExpose({ pause })

function togglePlayback() {
  if (isPlaying.value || (isLoading.value && wantsPlayback)) return pause()
  if (finished.value) seek(0)
  startPlayback()
}

async function selectTrack(index) {
  const nextIndex = (index + tracks.length) % tracks.length
  if (nextIndex === selectedIndex.value) return
  const previous = list.value?.querySelector('.music-tab')?.getBoundingClientRect()
  const destination = list.value?.children[nextIndex]?.querySelector('button')?.getBoundingClientRect()
  const resumeAfterChange = wantsPlayback && (isPlaying.value || continuing)
  audioFailed.value = false
  pause()
  const token = requestId
  selectedIndex.value = nextIndex
  finished.value = false
  currentTime.value = 0
  duration.value = 0
  message.value = ''
  await nextTick()
  if (token !== requestId || disposed) return
  const marker = list.value?.querySelector('.music-tab')
  if (previous && destination && marker) {
    motion.clear()
    motion.play(marker, [{ transform: `translate(${previous.x - destination.x}px,${previous.y - destination.y}px)` }, { transform: 'none' }])
    motion.play(title.value, [{ opacity: .55 }, { opacity: 1 }], 125)
  }
  audioElement.value?.load()
  drawSpectrum(false)
  // 暂停状态下换歌仍保持暂停，只有原本正在播放时才续播。
  if (resumeAfterChange) {
    continuing = true
    startPlayback(token)
  }
}

function onMetadata() {
  const value = audioElement.value?.duration
  duration.value = Number.isFinite(value) && value > 0 ? value : 0
}

function onTimeUpdate() {
  currentTime.value = audioElement.value?.currentTime || 0
}

function onPlay() {
  if (audioElement.value?.paused) return
  if (disposed || !wantsPlayback) {
    audioElement.value?.pause()
    return
  }
  claimMedia()
}

function onWaiting() {
  if (!wantsPlayback || audioElement.value?.paused) return
  isLoading.value = true
  startVisualization()
}

function onPlaying() {
  if (!wantsPlayback || audioElement.value?.paused) return
  audioFailed.value = false
  finished.value = false
  continuing = false
  isPlaying.value = true
  emit('play')
  isLoading.value = false
  startVisualization()
}

function onPause() {
  if (!audioElement.value?.paused) return
  isPlaying.value = false
  stopVisualization()
  drawSpectrum(false)
  emit('pause')
}

function onEnded() {
  if (!audioElement.value?.ended) return
  pause()
  currentTime.value = duration.value
  finished.value = true
}

function onError() {
  const audio = audioElement.value
  if (disposed || !audio?.error || audio.currentSrc !== audio.src) return
  audioFailed.value = true
  pause()
  message.value = '音频暂时无法读取，请切换曲目或稍后再试。'
}

function seek(seconds) {
  const audio = audioElement.value
  if (!audio || !duration.value || audio.readyState === 0 || audioFailed.value) return
  const target = Math.min(duration.value, Math.max(0, Number(seconds)))
  if (!Number.isFinite(target)) return
  try {
    audio.currentTime = target
    currentTime.value = target
    finished.value = target === duration.value
    message.value = ''
  } catch {
    message.value = '音频还在准备中，请稍后拖动进度。'
  }
}

function changeVolume(event) {
  sounds.update({ music: Number(event.target.value) })
  if (audioElement.value) audioElement.value.volume = effectiveVolume.value
}

watch(() => props.visualActive, active => {
  if (!active) motion.clear()
  startVisualization()
})
watch(effectiveVolume, value => { if(audioElement.value) audioElement.value.volume=value; })

function updateMotionPreference() {
  reducedMotion.value = mediaQuery.matches
  startVisualization()
}

function onPageHidden() {
  pause()
  if (context?.state === 'running') context.suspend().catch(() => {})
}

function onVisibilityChange() {
  if (document.hidden) onPageHidden()
}

onMounted(() => {
  audioElement.value.volume = effectiveVolume.value
  mediaQuery = createMotionQuery()
  updateMotionPreference()
  mediaQuery.addEventListener('change', updateMotionPreference)
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pagehide', onPageHidden)
  drawSpectrum(false)
})

onBeforeUnmount(() => {
  disposed = true
  pause()
  mediaQuery?.removeEventListener('change', updateMotionPreference)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  window.removeEventListener('pagehide', onPageHidden)
  const audio = audioElement.value
  if (audio) {
    audio.removeAttribute('src')
    audio.load()
  }
  source?.disconnect()
  analyser?.disconnect()
  if (context && context.state !== 'closed') context.close().catch(() => {})
})
</script>

<template>
  <section class="music-player" :style="{ '--track-color': track.color }" aria-labelledby="music-title">
    <div class="music-heading">
      <h3 id="music-title">练习唱片</h3>
      <span class="music-demo-note">本站原创 Demo · 非动画原曲</span>
    </div>
    <div class="music-deck">
      <div class="music-art" aria-hidden="true">
        <DemoSleeve class="music-sleeve" :track="track" />
        <div class="music-vinyl" :class="{ 'is-spinning': isPlaying && !isLoading && !reducedMotion && visualActive }"><span class="music-vinyl-label">HITORI ROOM<strong>DEMO</strong><small>{{ String(selectedIndex + 1).padStart(2, '0') }} / 03</small></span></div>
      </div>
      <div class="music-console">
        <div class="music-now">
          <div ref="title" class="music-labels" aria-live="polite" aria-atomic="true">
            <div v-for="(label, index) in labels" :key="label.name" :class="{ 'music-reserve': index !== selectedIndex }"
              :aria-hidden="index !== selectedIndex">
              <p class="music-now-label">{{ label.name }}</p>
              <h4 class="music-track-title" :aria-label="tracks[index].title">{{ label.title }}</h4>
              <p class="music-track-subtitle">{{ label.style }} · {{ playback }}</p>
            </div>
          </div>
          <div class="music-transport">
            <button type="button" class="music-skip" aria-label="上一首" @click="selectTrack(selectedIndex - 1)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14M19 5 8 12l11 7Z"/></svg></button>
            <button type="button" class="music-play" :aria-label="isPlaying || (isLoading && wantsPlayback) ? '暂停音乐' : finished ? '再听一次' : '播放音乐'" :aria-busy="isLoading" @click="togglePlayback"><svg v-if="isPlaying || isLoading" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg><svg v-else-if="finished" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5v6h6M4 11a8 8 0 1 1 1 5"/></svg><svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7Z"/></svg></button>
            <button type="button" class="music-skip" aria-label="下一首" @click="selectTrack(selectedIndex + 1)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5v14M5 5l11 7-11 7Z"/></svg></button>
          </div>
        </div>
        <canvas ref="spectrumCanvas" class="music-spectrum" width="320" height="52" aria-hidden="true"></canvas>
        <div class="music-controls">
          <div class="music-timeline">
          <label class="visually-hidden" for="music-progress">播放进度</label>
          <input id="music-progress" class="music-range" type="range" min="0" :max="displayedDuration" step="0.1" :value="currentTime" :disabled="!duration || audioFailed" :aria-valuetext="`${formatTime(currentTime)}，共 ${formatTime(displayedDuration)}`" :style="{ '--range-progress': `${progress}%` }" @input="seek($event.target.value)">
          <div class="music-time"><span>{{ formatTime(currentTime) }}</span><span>{{ formatTime(displayedDuration) }}</span></div>
          </div>
          <label class="music-volume" for="music-volume"><span>音量</span><input id="music-volume" class="music-range" type="range" min="0" max="1" step="0.01" :value="volume" :aria-valuetext="`${Math.round(volume * 100)}%`" :style="{ '--range-progress': `${volume * 100}%` }" @input="changeVolume"></label>
        </div>
      </div>
      <ol ref="list" class="music-tracklist" aria-label="原创演示曲目">
        <li v-for="(item, index) in tracks" :key="item.id" :style="{ '--sleeve': item.color }">
          <span v-if="index === selectedIndex" class="music-tab" aria-hidden="true"></span>
          <button type="button" :class="{ 'is-current': index === selectedIndex }" :aria-current="index === selectedIndex ? 'true' : undefined" @click="selectTrack(index)">
            <DemoSleeve class="music-spine" :track="item" width="32" height="46" />
            <span class="music-track-index">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="music-track-name">{{ labels[index].title }}<span class="visually-hidden"> · Demo</span><small>{{ item.subtitle }}</small></span>
            <span class="music-track-length">{{ formatTime(item.duration) }}</span>
          </button>
        </li>
      </ol>
    </div>
    <div class="practice-bars">
      <div class="practice-markers" role="group" aria-label="定位练习小节">
        <span>小节</span>
        <button v-for="(at, index) in barStarts" :key="at" type="button" :disabled="!duration || audioFailed"
          :aria-label="`定位到第 ${index + 1} 小节，${at} 秒`" :aria-current="index === currentBar ? 'true' : undefined"
          @click="seek(at)"><b>{{ index + 1 }}</b>{{ formatTime(at) }}</button>
      </div>
      <p class="music-status" role="status" aria-live="polite">{{ practiceHint }}</p>
    </div>
    <audio ref="audioElement" :src="assetUrl(track.src)" preload="metadata" @loadedmetadata="onMetadata" @durationchange="onMetadata" @timeupdate="onTimeUpdate" @play="onPlay" @playing="onPlaying" @pause="onPause" @waiting="onWaiting" @ended="onEnded" @error="onError"></audio>
  </section>
</template>

<style scoped>
.practice-bars {
  margin-top:12px; border-top:1px dashed var(--room-console-edge); padding-top:10px;
  display:flex; flex-wrap:wrap; align-items:center; gap:6px 20px;
}
.practice-markers {
  flex:1 1 320px; max-width:510px; display:grid; align-items:center;
  grid-template-columns:auto repeat(4,minmax(0,1fr)); gap:5px; color:var(--room-console-ink); font-size:.8rem;
}
.practice-markers span { margin-right:4px; }
.practice-markers button {
  display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:0 8px;
  background:#201925; color:#e5dbe3; min-height:44px; border:1px solid var(--room-console-top);
  padding:2px; font:.75rem/1.35 var(--mono);
}
.practice-markers b { color:var(--track-color); font-size:.9rem; }
.practice-markers button[aria-current] { border-color:var(--track-color); background:color-mix(in srgb,var(--track-color) 15%,#17141f); }
.practice-markers button:disabled { opacity:.55; }
.practice-bars .music-status { margin:0; }
@media(max-width:460px) {
  .practice-markers button { flex-direction:column; }
}
@media(max-width:630px) {
  .practice-bars { margin-top:6px; padding-top:6px; gap:3px; }
  .music-heading { margin-bottom:5px; }
  .music-spectrum { height:18px; }
}
@media(max-width:630px) and (min-height:781px) {
  .music-deck { gap:6px; }
  .music-controls { margin-top:3px; }
  .music-art { max-width:clamp(145px,min(45vw, 100svh - 655px),210px); }
}
@media(max-width:630px) and (max-height:670px) {
  .music-player { padding-block:6px; }
  .music-spectrum { height:12px; }
  .music-tracklist button { min-height:54px; padding-block:5px; }
}
</style>

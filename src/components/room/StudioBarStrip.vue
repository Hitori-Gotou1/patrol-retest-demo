<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { studioTracks } from '../../room/pattern.js';

const props = defineProps({
  bars: { type: Array, required: true },
  range: { type: Object, required: true },
  selected: { type: Number, required: true },
  playing: { type: Number, required: true },
  step: { type: Number, required: true },
  copiedEnd: { type: String, default: null }
});
const emit = defineEmits(['select']);
const ribbon = ref(null);
const inks = ['#ac839a', '#829eac', '#ae9479', '#8e9e83'];
const number = index => String(index + 1).padStart(2, '0');
const length = computed(() => props.range.end - props.range.start + 1);
const overviewLabel = computed(() =>
  `循环试听第 ${props.range.start + 1} 至 ${props.range.end + 1} 小节，共 ${length.value} 小节。编辑第 ${props.selected + 1} 小节，${props.bars[props.selected]?.name || ''}。`
);
function reveal(index) {
  if (index < 0) return;
  nextTick(() => {
    const strip = ribbon.value;
    const tab = strip?.children[index];
    if (!tab) return;
    const left = tab.offsetLeft, right = left + tab.offsetWidth;
    if (left < strip.scrollLeft) strip.scrollLeft = left;
    if (right > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = right - strip.clientWidth;
  });
}
watch(() => props.selected, reveal);
watch(() => props.playing, reveal);

function scoreLabel(bar) {
  return studioTracks.map((track, row) => {
    const enabled = Array.from({ length:16 }, (_, index) => index + 1)
      .filter(step => bar.masks[row] & (1 << (step - 1)));
    return `${track.label} ${enabled.join('、') || '休止'}`;
  }).join('，');
}
</script>

<template>
  <div class="studio-ribbon">
    <div class="studio-ribbon-header"><h3>小节谱带</h3><span>［ ］ 循环首尾 · 每四步一拍</span></div>
    <div class="studio-overview" role="img" :aria-label="overviewLabel">
      <div class="studio-overview-heading" aria-hidden="true">
        <strong>循环试听 {{ number(range.start) }}–{{ number(range.end) }} · {{ length }} 小节</strong>
        <span>◆ 编辑 {{ number(selected) }}</span>
      </div>
      <ol class="studio-overview-bars" aria-hidden="true" :class="{ 'has-many-bars': bars.length > 5 }"
        :style="{ '--bar-count': bars.length, '--compact-count': Math.min(bars.length, 8) }">
        <li v-for="(bar, index) in bars" :key="bar.id" :title="bar.name"
          :class="{ 'in-range': index >= range.start && index <= range.end, 'range-start': index === range.start,
            'range-end': index === range.end, 'is-editing': index === selected, 'is-extension': bar.id === copiedEnd }">
          <span class="studio-overview-number">{{ number(index) }}</span>
          <span class="studio-overview-name">{{ bar.name }}</span>
        </li>
      </ol>
    </div>
    <div ref="ribbon" class="bar-tabs" role="group" aria-label="当前编辑小节">
      <button v-for="(bar,index) in bars" :key="bar.id" type="button" class="studio-bar"
        :aria-pressed="selected === index" :aria-label="`第 ${index + 1} 小节 · ${bar.name}`" :aria-description="scoreLabel(bar)"
        :data-bar="bar.id" :data-loop-start="range.start === index" :data-loop-end="range.end === index"
        :class="{ 'bar-playing':playing === index }" @click="emit('select',index)">
        <span class="studio-bar-name"><small>{{ number(index) }}</small><span>{{ bar.name }}</span></span>
        <svg viewBox="0 0 176 62" aria-hidden="true">
          <path d="M7 3v56m40-56v56m40-56v56m40-56v56m40-56v56" fill="none" stroke="#8b7a89" stroke-width="1.5" opacity=".68"/>
          <g v-for="(mask,row) in bar.masks" :key="row" :data-track="studioTracks[row].id" :data-mask="mask" :fill="inks[row]">
            <path :d="`M7 ${11 + row * 13}h160`" stroke="#796b79" stroke-width=".6"/>
            <circle v-for="n in 16" :key="n" :cx="12 + (n-1)*10" :cy="11 + row*13"
              :r="mask & (1 << (n-1)) ? 3.15 : .8" :data-beat="Boolean(mask & (1 << (n-1)))"/>
          </g>
          <rect v-if="playing === index && step >= 0" class="studio-playline" :data-step="step + 1"
            :x="11.1 + step * 10" y="2" width="1.8" height="58"/>
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.studio-ribbon { padding: .55rem clamp(.55rem, 1.6vw, 1.15rem) .25rem; border-bottom: 1px solid var(--room-console-edge); min-width: 0; }
.studio-ribbon-header { display: flex; align-items: baseline; justify-content: space-between; gap: .15rem .75rem; flex-wrap: wrap; color: var(--room-console-muted); }
.studio-ribbon-header h3 { margin: 0; font-size: .875rem; }
.studio-ribbon-header span { font-size: .75rem; }
.studio-overview {
  --overview-ink: #783c58;
  margin: .35rem 0 .2rem; padding: .52rem .58rem .62rem;
  color: #48414a; background: #fff1d8; border: 1px solid #b89a88; border-radius: 2px;
}
.studio-overview-heading {
  display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap;
  gap: .15rem .55rem; margin-bottom: .4rem; color: #55364b;
  font-size: .8125rem; font-variant-numeric: tabular-nums;
}
.studio-overview-heading span { color: var(--overview-ink); white-space: nowrap; font-weight: 750; }
.studio-overview-bars {
  display: grid; grid-template-columns: repeat(var(--bar-count), minmax(0, 1fr));
  row-gap: .25rem; list-style: none; margin: 0; padding: 0;
}
.studio-overview-bars li {
  position: relative; display: flex; align-items: baseline; justify-content: center; gap: .28rem;
  min-width: 0; padding: .27rem .2rem .47rem;
  border-inline-start: 1px solid #9f81753b; font-size: .8125rem; line-height: 1.3;
}
.studio-overview-bars .in-range { background: #eccbd6; color: #603047; }
.studio-overview-number { font: 700 .75rem var(--mono, monospace); font-variant-numeric: tabular-nums; }
.studio-overview-name { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.studio-overview-bars .is-editing { font-weight: 750; }
.studio-overview-bars .is-editing .studio-overview-number::before { content: '◆'; color: var(--overview-ink); margin-inline-end: .18em; }
.studio-overview-bars .in-range::after {
  content: ''; position: absolute; inset: auto -1px 0 0; height: .36rem;
  border-bottom: 2px solid var(--overview-ink);
}
.studio-overview-bars .range-start::after { border-inline-start: 2px solid var(--overview-ink); }
.studio-overview-bars .range-end::after { inset-inline-end: 0; border-inline-end: 2px solid var(--overview-ink); }
@container (max-width: 560px) {
  .studio-overview-bars li { align-items: center; flex-direction: column; gap: .1rem; font-size: .6875rem; }
  .studio-overview-name { max-width: 100%; }
  .studio-overview-bars.has-many-bars { grid-template-columns: repeat(var(--compact-count), minmax(0, 1fr)); }
  .has-many-bars .studio-overview-name { display: none; }
}
@media (prefers-reduced-motion: no-preference) {
  .studio-overview-bars .is-extension.range-end::after { animation: extend-loop .12s ease-out both; }
}
:global(html[data-motion=reduce]) .studio-overview-bars .is-extension.range-end::after { animation: none; }
@keyframes extend-loop {
  from { clip-path: inset(0 100% 0 0); }
  to { clip-path: inset(0); }
}
.studio-ribbon .bar-tabs { position: relative; display: flex; gap: .42rem; overflow-x: auto; margin: 0; padding: .3rem .15rem .42rem; scrollbar-width: thin; }
.studio-ribbon .studio-bar { position: relative; flex: 0 0 clamp(7.5rem, 15%, 9.5rem); min-width: 0; display: grid; justify-items: stretch; color: var(--room-console-muted); background: #302a35; border: 1px solid var(--room-console-top); padding: .25rem .38rem; text-align: start; gap: 1px; }
.studio-ribbon .studio-bar[aria-pressed='true'] { color: var(--room-console-ink); background: #4c3e4d; border-color: #ae94a9; }
.studio-ribbon .studio-bar:focus-visible { outline-offset: -2px; }
.studio-bar-name { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: baseline; gap: .3rem; font-weight: 700; padding-inline: .24rem; line-height: 1.3; overflow-wrap: anywhere; }
.studio-bar-name small { font: .6875rem var(--mono, monospace); font-variant-numeric: tabular-nums; }
.studio-ribbon .studio-bar svg { display:block; width:100%; height:auto; }
.studio-bar[data-loop-start=true]::before,.studio-bar[data-loop-end=true]::after { content:""; position:absolute; top:19px; bottom:5px; width:6px; border:1px solid #ab91a5; pointer-events:none; }
.studio-bar[data-loop-start=true]::before { left:3px; border-right:0; }
.studio-bar[data-loop-end=true]::after { right:3px; border-left:0; }
.studio-playline { fill: var(--room-berry-light); }
.studio-ribbon .studio-bar.bar-playing { border-color: var(--room-berry-light); }
</style>

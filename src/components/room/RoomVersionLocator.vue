<script setup>
import { computed } from 'vue';
import { roomObjectBounds, roomPlacement, roomSize, roomViewBox } from '../../room/playroom.js';
import { roomMarkerPositions } from '../../room/roomVersions.js';

const props = defineProps({
  versions: { type: Array, required: true },
  changes: { type: Array, required: true },
  change: { type: Object, required: true },
  version: { type: String, required: true },
  formatDate: { type: Function, required: true }
});
const emit = defineEmits(['select-change', 'select-version', 'preview-error']);
const shown = computed(() => props.versions.find(slot => slot.letter === props.version));
const markers = computed(() => roomMarkerPositions(props.change.objects).map(({ x, y }, index) => ({
  letter: props.versions[index].letter,
  item: props.change.objects[index],
  style: { '--marker-x': `${x / roomSize.width * 100}%`, '--marker-y': `${y / roomSize.height * 100}%` }
})));
</script>

<template>
  <section class="room-locator" aria-labelledby="room-locator-title">
    <h4 id="room-locator-title">房间变更定位</h4>
    <figure class="room-locator-stage">
      <img :src="shown.work.preview" :alt="`版本 ${shown.letter} · ${shown.work.title}的房间照片`"
        :width="roomSize.width" :height="roomSize.height" @error="emit('preview-error')">
      <svg :viewBox="roomViewBox" preserveAspectRatio="none" aria-hidden="true">
        <g v-for="marker in markers" :key="marker.letter" :data-side="marker.letter" :transform="roomPlacement(marker.item)">
          <rect class="locator-outline-base" v-bind="roomObjectBounds(marker.item)" vector-effect="non-scaling-stroke"/>
          <rect class="locator-outline" v-bind="roomObjectBounds(marker.item)" vector-effect="non-scaling-stroke"/>
        </g>
      </svg>
      <span v-for="marker in markers" :key="marker.letter" class="locator-marker" :data-side="marker.letter"
        :style="marker.style" aria-hidden="true">{{ marker.letter }}</span>
    </figure>
    <div class="room-locator-details">
      <ul class="location-changes" aria-label="物件位置变化">
        <li v-for="entry in changes" :key="entry.path">
          <button type="button" :aria-pressed="entry.path === change.path" @click="emit('select-change', entry.path)">
            <strong>{{ entry.label }}</strong>
            <span>{{ entry.movement }}</span>
            <span class="location-values">A {{ entry.before }} → B {{ entry.after }}</span>
          </button>
        </li>
      </ul>
      <div class="location-versions" role="group" aria-label="房间照片版本">
        <button v-for="slot in versions" :key="slot.letter" type="button" :aria-pressed="version === slot.letter"
          @click="emit('select-version', slot.letter)">看版本 {{ slot.letter }}</button>
      </div>
    </div>
    <dl class="location-captions">
      <div v-for="{ work, letter } in versions" :key="letter">
        <dt><span :data-side="letter">版本 {{ letter }}</span> {{ work.title }}</dt>
        <dd><time :datetime="new Date(work.at).toISOString()">{{ formatDate(work.at) }}</time></dd>
      </div>
    </dl>
  </section>
</template>

<style scoped>
.room-locator {
  display:grid; grid-template-columns:minmax(0, 2fr) minmax(230px, 1fr); align-items:start; gap:.65rem 1rem;
  --marker-a:#873c61; --marker-b:#31584a; --marker-base:#fff2df;
}
.room-locator h4 { grid-column:1/-1; margin:0; color:#58384b; font-size:1rem; }
.room-locator-stage { margin:0; position:relative; min-width:0; outline:1px solid #b89b87; outline-offset:-1px; }
.room-locator-stage img { display:block; width:100%; height:auto; }
.room-locator-stage svg { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
.locator-outline-base { fill:none; stroke:var(--marker-base); stroke-width:4px; }
.locator-outline { fill:none; stroke:var(--marker-b); stroke-width:2px; }
[data-side='A'] .locator-outline { stroke:var(--marker-a); stroke-dasharray:5px 3px; }
.locator-marker {
  position:absolute; left:clamp(12px, var(--marker-x), 100% - 12px); top:clamp(12px, var(--marker-y), 100% - 12px);
  transform:translate(-50%, -50%); display:grid; place-items:center; width:21px; height:21px;
  background:#e1eadf; color:var(--marker-b); border:1px solid currentColor; border-radius:50%;
  font:700 .75rem/1 var(--mono, monospace); box-shadow:0 0 0 1px var(--marker-base); pointer-events:none;
}
.locator-marker[data-side='A'] { border-radius:2px; color:var(--marker-a); background:#f4dde7; }
.room-locator-details { grid-row:2 / span 2; grid-column:2; min-width:0; }
.location-changes { list-style:none; display:grid; gap:6px; padding:0; margin:0 0 .6rem; }
.location-changes button {
  width:100%; padding:.65rem .75rem; display:grid; justify-content:stretch; justify-items:start;
  gap:.22rem; min-height:44px; text-align:start;
  color:#4c3543; background:#fff9ec; border:1px solid #bda38e; font-size:.875rem; transition:none;
}
.location-changes button[aria-pressed='true'] { background:#f4e4dd; border-inline-start:4px solid #874c68; }
.location-values { font:700 .85rem/1.45 var(--mono, monospace); font-variant-numeric:tabular-nums; }
.location-versions { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.45rem; }
.location-versions button { min-height:44px; padding:.35rem .4rem; transition:none; }
.location-versions button[aria-pressed='true'] { font-weight:750; box-shadow:inset 0 -3px #805570; }
.location-captions { grid-column:1; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.45rem; margin:0; }
.location-captions div { border-top:1px solid #c7ad98; padding:.35rem .2rem; font-size:.8rem; overflow-wrap:anywhere; }
.location-captions dt { font:700 .8rem/1.5 system-ui, sans-serif; color:#503648; letter-spacing:normal; }
.location-captions dt span { color:var(--marker-b); display:inline-block; margin-inline-end:.2em; }
.location-captions dt [data-side='A'] { color:var(--marker-a); }
.location-captions dd { color:#6e515a; margin:0; font-size:.75rem; }
@media (max-width:760px) {
  .room-locator { grid-template-columns:minmax(0, 1fr); }
  .room-locator-details { grid-column:auto; grid-row:auto; }
}
</style>

<script setup>
import { computed, ref } from 'vue';
import { cast, walkPlaces } from '../../data/playroom.js';
import { validateWalk } from '../../room/playroom.js';
import { recordActivity } from '../../room/activityLog.js';
import { useLocalDraft } from '../../composables/useLocalDraft.js';
import { downloadStage } from '../../room/exportImage.js';
import WalkStamp from './WalkStamp.vue';

const { state, saved } = useLocalDraft('hitori-room:walk:v1', { visited: [], selected: 'station' }, validateWalk);
const inks = { station: '#994b49', shop: '#8b5269', vending: '#465c83', park: '#4d7159', bridge: '#3d6974', starry: '#906038' };
const stage = ref(null);
const message = ref('先选一个街角。每次抵达，都会留下一枚印章。');
const busy = ref(false);
const undo = ref(null);
const freshStamp = ref('');
const places = Object.fromEntries(walkPlaces.map(place => [place.id, place]));
const selected = computed(() => places[state.value.selected]);
const person = computed(() => cast.find(member => member.id === selected.value.member));
const total = walkPlaces.length;
const stamps = computed(() => state.value.visited.map((id, index) => ({
  place: places[id],
  number: index < (state.value.unorderedCount ?? 0) ? '' : String(index + 1).padStart(2, '0')
})));
const numbers = computed(() => Object.fromEntries(stamps.value.map(({ place, number }) => [place.id, number])));
const complete = computed(() => stamps.value.length === total);
const visited = place => Object.hasOwn(numbers.value, place.id);
const asset = path => `${import.meta.env.BASE_URL}${path}`;

// Bend these links away from the vending-machine stamp on the original map.
const waypoints = { 'park-starry': [555, 223], 'bridge-shop': [577, 221] };
const segments = computed(() => {
  const ordered = stamps.value.filter(stamp => stamp.number);
  return ordered.slice(1).map(({ place: to }, index) => {
    const from = ordered[index].place;
    const pair = [from.id, to.id].sort().join('-');
    const [x, y] = waypoints[pair] ?? [from.x + (to.x - from.x) * .625, from.y + (to.y - from.y) * .625];
    return { key: `${from.id}-${to.id}`, path: `M${from.x} ${from.y} L${x} ${y} ${to.x} ${to.y}` };
  });
});

function placeLabel(place) {
  const number = numbers.value[place.id];
  return `${place.name}${number ? `，已盖章，第 ${Number(number)} 站` : visited(place) ? '，已盖章' : ''}`;
}

function visit(place) {
  state.value.selected = place.id;
  if (visited(place)) {
    freshStamp.value = '';
    message.value = `又回到了${place.name}，故事还留在这里。`;
    return;
  }
  state.value.visited.push(place.id);
  freshStamp.value = place.id;
  message.value = place.detail;
  if (complete.value) recordActivity('walk', '六个街角，都去过了', 'all-six');
}
function next() {
  const place = walkPlaces.find(place => !visited(place));
  if (place) visit(place);
}
function reset() {
  undo.value = structuredClone(validateWalk(state.value));
  state.value = { visited: [], selected: 'station' };
  freshStamp.value = '';
  message.value = '新的一次散步，可以从任何地方开始。';
}
function restore() {
  state.value = undo.value;
  undo.value = null;
  freshStamp.value = '';
  message.value = '刚才的散步手帐已翻回来。';
}
async function souvenir() {
  if (busy.value) return;
  busy.value = true;
  try {
    const page = stage.value.cloneNode(true);
    page.setAttribute('viewBox', '0 0 960 650');
    await downloadStage(page, 'shimokita-walk-stamps.png');
    message.value = '散步手帐已生成，把路上的小片刻带回去吧。';
  } catch (error) {
    message.value = error.message;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="room-panel walk-room" aria-labelledby="walk-title">
    <header class="activity-title">
      <p class="play-eyebrow">下北泽散步手帐</p>
      <h2 id="walk-title">今天，走到下一个路口。</h2>
      <p class="room-intro">点一个街角，读一段原创相遇，盖下一枚章。</p>
    </header>
    <div class="walk-spread">
      <div class="walk-sheet">
        <svg ref="stage" viewBox="0 0 960 550" overflow="hidden" role="group" aria-labelledby="walk-map-title">
          <title id="walk-map-title">有六个可探索街角的原创散步地图</title>
          <defs>
            <pattern id="walk-paper-fibres" width="56" height="38" patternUnits="userSpaceOnUse">
              <path d="M6 7l8 1m21 14 7-1M20 32l3 1" stroke="#75654d" opacity=".13" fill="none"/>
            </pattern>
            <marker id="walk-route-arrow" viewBox="0 0 24 20" refX="12" refY="10" markerWidth="24"
              markerHeight="20" markerUnits="userSpaceOnUse" orient="auto">
              <path d="M3 2 21 10 3 18 7 10Z" fill="#884957" stroke="#fff8eb" stroke-width="1.5"/>
            </marker>
          </defs>
          <rect width="960" height="650" fill="#f8f0dd"/>
          <rect width="960" height="650" fill="url(#walk-paper-fibres)"/>
          <rect x="20" y="20" width="920" height="521" fill="none" stroke="#bbad8c"/>
          <path d="M468 21v519h13V21M21 293h918" fill="#c9b99b" fill-opacity=".14" stroke="#c7b89a" stroke-dasharray="2 5"/>
          <path d="M20 425q246-116 538-84t382 101v27q-144-80-388-100T20 454Z" fill="#b7d4cb"/>
          <path d="M20 438q246-116 538-84t382 101" fill="none" stroke="#ecf5e7" stroke-width="3"/>
          <g fill="#e8e0cb" stroke="#d8cfb7" stroke-width="2">
            <path d="M63 143h105v82H63zM114 235h93v43h-93zM241 76h56v108h-56zM393 115h60v72h-60zM560 119h66v96h-66zM798 144h96v87h-96zM615 234h79v52h-79zM428 399h97v64h-97zM81 455h117v48H81z"/>
            <path d="M666 91h113v83H666z" fill="#cfddc2"/>
          </g>
          <g fill="none" stroke="#fffff1" stroke-width="17">
            <path d="M26 310 207 296 233 54M216 287l168-53 168 30 211-62L938 235M389 63l-8 170L342 497M640 65l-13 177-25 72M807 487l-36-93 38-181"/>
          </g>
          <g class="walk-route" aria-hidden="true" fill="none" stroke="#884957" stroke-width="5"
            stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="11 8">
            <path v-for="segment in segments" :key="segment.key" :d="segment.path" marker-mid="url(#walk-route-arrow)"/>
          </g>
          <text x="45" y="62" fill="#534537" font-family="sans-serif" font-size="32" font-weight="700">下北泽散步手帐</text>
          <text x="911" y="61" text-anchor="end" fill="#5f5645" font-family="monospace" font-size="15" letter-spacing="1">SHIMOKITA / 想象地图</text>
          <g v-for="place in walkPlaces" :key="place.id" :transform="`translate(${place.x},${place.y})`"
             class="walk-marker" role="button" tabindex="0" :aria-label="placeLabel(place)"
             :aria-pressed="state.selected === place.id" @click="visit(place)"
             @keydown.enter.prevent="visit(place)" @keydown.space.prevent="visit(place)">
            <rect class="walk-target" x="-62" y="-54" width="124" height="99" rx="20" fill="transparent"/>
            <circle v-if="state.selected === place.id" r="46" fill="none" stroke="#533a45" stroke-width="3.5"/>
            <circle :fill="visited(place) ? '#fffbef' : '#f8f0dd'" :stroke="inks[place.id]"
              stroke-width="1.5" :stroke-dasharray="visited(place) ? null : '2 5'" r="40"/>
            <g :class="{ 'walk-fresh-ink': freshStamp === place.id }" @animationend="freshStamp === place.id && (freshStamp = '')">
              <WalkStamp :place="place.id" :ink="inks[place.id]" :pressed="visited(place)"/>
            </g>
            <g v-if="numbers[place.id]" class="walk-order-number" transform="translate(42,-34)" aria-hidden="true">
              <rect x="-23" y="-17" width="46" height="34" rx="8" :fill="inks[place.id]" stroke="#fff8eb" stroke-width="2"/>
              <text y="8" text-anchor="middle" fill="#fffdf3" font-family="monospace" font-size="25" font-weight="700">{{ numbers[place.id] }}</text>
            </g>
            <rect x="-85" y="47" width="170" height="34" rx="2" fill="#fff9ec"/>
            <text y="71" text-anchor="middle" fill="#514235" font-family="sans-serif" font-size="22" font-weight="650">{{ place.name }}</text>
          </g>
          <!-- The PNG extends the same map's view box to include these printable tickets. -->
          <g class="walk-print-journal" aria-hidden="true">
            <path d="M39 550H921" stroke="#b3a17c" stroke-dasharray="3 5"/>
            <text x="41" y="572" fill="#554634" font-family="sans-serif" font-size="19" font-weight="700">我的盖章顺序</text>
            <text v-if="state.unorderedCount" x="184" y="572" fill="#6d5c4d" font-family="sans-serif" font-size="15">旧章顺序未记录</text>
            <text x="917" y="572" text-anchor="end" fill="#554634" font-family="monospace" font-size="18">{{ stamps.length }} / {{ total }}</text>
            <g v-for="({ place, number }, index) in stamps" :key="place.id"
              :transform="`translate(${41 + (index % 3) * 296},${580 + Math.floor(index / 3) * 33})`">
              <rect width="284" height="30" rx="3" :stroke="inks[place.id]" fill="#fffaed"/>
              <text v-if="number" x="10" y="21" :fill="inks[place.id]" font-family="monospace" font-size="17" font-weight="700">{{ number }}</text>
              <g transform="translate(49 15) scale(.38)">
                <WalkStamp :place="place.id" :ink="inks[place.id]" pressed/>
              </g>
              <text x="72" y="21" fill="#514235" font-family="sans-serif" font-size="17"><tspan :fill="inks[place.id]" font-weight="700">{{ place.stamp }}</tspan> ／ {{ place.name }}</text>
            </g>
          </g>
        </svg>
        <section class="walk-journal" aria-labelledby="walk-journal-title">
          <div class="walk-journal-heading">
            <h3 id="walk-journal-title">我的盖章顺序</h3>
            <span class="walk-journal-progress"><span class="visually-hidden">散步印章 </span>{{ stamps.length }} / {{ total }}</span>
          </div>
          <p v-if="state.unorderedCount" class="walk-journal-note">旧章顺序未记录</p>
          <ul v-if="stamps.length" class="walk-tickets" role="list">
            <li v-for="{ place, number } in stamps" :key="place.id" class="walk-ticket" :style="{ '--stamp-ink': inks[place.id] }">
              <div class="walk-ticket-stamp">
                <span v-if="number" class="walk-ticket-number">{{ number }}</span>
                <svg viewBox="-38 -36 76 72" aria-hidden="true"><WalkStamp :place="place.id" :ink="inks[place.id]" pressed/></svg>
                <strong>{{ place.stamp }}</strong>
              </div>
              <span class="walk-ticket-place">{{ place.name }}</span>
            </li>
          </ul>
          <p v-else class="walk-journal-note">尚未盖章</p>
        </section>
      </div>
      <div class="walk-page">
        <div class="walk-place-buttons" role="group" aria-label="选择散步地点">
          <button v-for="place in walkPlaces" :key="place.id" type="button" :aria-pressed="state.selected === place.id"
            :aria-label="placeLabel(place)" @click="visit(place)">
            <svg viewBox="-38 -36 76 72" aria-hidden="true"><WalkStamp :place="place.id" :ink="inks[place.id]" :pressed="visited(place)"/></svg>
            <span>{{ place.name }}</span>
          </button>
        </div>
        <article class="walk-story" :style="{ '--story-ink': inks[selected.id] }">
          <div>
            <p class="play-eyebrow">{{ person.name }} · {{ selected.name }}</p>
            <h3>{{ selected.title }}</h3>
            <p>{{ selected.text }}</p>
          </div>
          <img :src="asset(person.image)" :alt="person.name" width="106" height="122">
        </article>
        <div class="room-actions">
          <button v-if="!complete" type="button" class="primary" @click="next">去下一个街角 →</button>
          <button type="button" :disabled="busy" @click="souvenir">{{ busy ? '制作中…' : complete ? '保存完整散步手帐 ↓' : '保存当前散步手帐 ↓' }}</button>
          <button type="button" @click="reset">开始新的散步</button>
          <button v-if="undo" type="button" @click="restore">撤销重置</button>
        </div>
        <p class="room-status" role="status">{{ message }}</p>
        <p class="play-footer-note">{{ saved ? '印章会保存在这台设备。' : '可以下载手帐图片。' }}</p>
        <p v-if="complete" class="play-badge">六个街角，都去过了</p>
      </div>
    </div>
    <p class="walk-map-note">街角位置是想象地图。真实取景地址可以在<RouterLink to="/room/pilgrimage">巡礼取景册</RouterLink>里找到。</p>
  </section>
</template>

<style scoped>
.walk-spread { display:grid; grid-template-columns:minmax(0, 1.62fr) minmax(280px, 1fr); align-items:start; gap:clamp(14px, 3vw, 40px); }
.walk-sheet { min-width:0; box-shadow:0 8px 18px #593e3222; }
.walk-sheet>svg { display:block; width:100%; height:auto; }
.walk-marker { cursor:pointer; outline:none; }
.walk-marker:focus-visible .walk-target { stroke:#3b2240; stroke-width:4; }
.walk-journal { padding:9px clamp(9px,1.4vw,17px) 12px; border-top:1px dashed #b2a183; background:#f8f0dd; color:#4e3e32; font-size:calc(.875rem * var(--reader-scale,1)); }
.walk-journal-heading { display:flex; align-items:baseline; justify-content:space-between; flex-wrap:wrap; gap:3px 12px; }
.walk-journal-heading h3 { margin:0; font-size:1.1em; line-height:1.35; }
.walk-journal-progress { font-variant-numeric:tabular-nums; font-weight:700; color:#63523f; }
.walk-journal-note { margin:5px 0 0; color:#665648; font-size:.875em; }
.walk-tickets { --ticket-gap:6px; display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,max(6.75em,calc((100% - 2 * var(--ticket-gap)) / 3))),1fr)); gap:var(--ticket-gap); margin:8px 0 0; padding:0; list-style:none; }
.walk-ticket { min-width:0; padding:4px 6px 6px; border:1px solid #cbb79d; border-radius:3px; background:#fffaee; }
.walk-ticket-stamp { display:flex; align-items:center; flex-wrap:wrap; gap:3px 5px; color:var(--stamp-ink); line-height:1.25; }
.walk-ticket-stamp svg { flex:none; width:1.75em; height:1.65em; }
.walk-ticket-number { border-radius:2px; padding:1px 3px; background:var(--stamp-ink); color:#fffdf3; font:700 .8em/1.35 monospace; }
.walk-ticket-place { display:block; margin:3px 0 0; color:#4e3e32; font-size:.875em; line-height:1.35; overflow-wrap:anywhere; }
.walk-map-note { color:#63544c; margin:14px 0 0; font-size:12px; }
.walk-map-note a { margin-inline:3px; text-decoration:underline; text-underline-offset:3px; }
.walk-place-buttons { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; }
.walk-place-buttons button { display:grid; justify-items:center; align-content:start; min-height:70px; padding:6px 3px; border:1px solid #c3ae98; border-radius:3px; background:#fbf4e6; color:#513f38; font-size:12px; }
.walk-place-buttons button[aria-pressed=true] { background:#f1dfc9; border-color:#86634d; box-shadow:inset 0 -3px #86634d; }
.walk-place-buttons svg { width:37px; height:34px; }
.walk-story { display:flex; align-items:end; min-height:132px; gap:10px; margin:16px 0; background:#fff8eb; border-left:3px solid var(--story-ink); padding:15px 12px 15px 16px; }
.walk-story .play-eyebrow { color:var(--story-ink); margin:0; }
.walk-story h3 { margin:6px 0; color:#4a383d; font-size:clamp(17px, 2vw, 23px); }
.walk-story p { font-size:14px; line-height:1.7; margin:0; }
.walk-story img { width:clamp(55px,8vw,102px); height:auto; max-height:140px; object-fit:contain; }
.walk-fresh-ink { transform-box:fill-box; transform-origin:center; animation:walk-ink .34s ease-out both; }
@keyframes walk-ink { from { opacity:.2; transform:scale(1.12); } 68% { opacity:1; transform:scale(.94); } to { opacity:1; transform:scale(1); } }
@media(max-width:800px) { .walk-spread { grid-template-columns:minmax(0,1fr); } .walk-story { min-height:0; } }
@media(prefers-reduced-motion:reduce) { .walk-fresh-ink { animation:none; } }
</style>

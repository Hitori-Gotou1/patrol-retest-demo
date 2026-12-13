<script setup>
import { computed, ref, onBeforeUnmount, watch } from 'vue';
import { seatComic } from '../../room/comicSeats.js';
import { reducedMotion } from '../../room/preferences.js';
import ComicPanel from './ComicPanel.vue';
import EditorWorkspace from '../tools/EditorWorkspace.vue';
import TemplateLibrary from '../tools/TemplateLibrary.vue';
import { cast } from '../../data/playroom.js';
import { newComic, validateComic, comicLayouts, comicScenes } from '../../room/creativeTools.js';
import { useLocalDraft } from '../../composables/useLocalDraft.js';
import { useStageEditor } from '../../composables/useStageEditor.js';
import { downloadStage } from '../../room/exportImage.js';
import { recordActivity } from '../../room/activityLog.js';

const { state, saved } = useLocalDraft('hitori-room:comic:v1', newComic(), validateComic);
const view = ref('edit');
const panelIndex = ref(0);
const activeArt = ref(null);
const proof = ref(null);
const exporting = ref(false);
const message = ref('选中一格，再拖动角色、调整场景，写下这一刻的话。');
const panel = computed(() => state.value.panels[panelIndex.value]);
const objects = computed(() => panel.value.objects);
const coordinates = computed(() => activeArt.value?.$el);
const editor = useStageEditor(coordinates, objects, { width:600, height:360, minY:190, maxY:325 });
const selected = computed(() => objects.value.find(item => item.key === editor.selectedKey.value));
const speaker = computed(() => objects.value.find(item => item.key === panel.value.speaker));
const person = id => cast.find(member => member.id === id);
const isGrid = computed(() => state.value.layout === 'grid');
const dimensions = computed(() => isGrid.value ? { w:1260, h:870 } : { w:640, h:1670 });
let castKey = 0;
const lineup = computed(() => [...objects.value].sort((a,b) => a.x - b.x));
const shortName = { hitori:'一里', nijika:'虹夏', ryo:'凉', kita:'喜多' };
const undoSeats = ref(null), motion = ref(null);
const preview = computed(() => motion.value ? { ...panel.value, objects:motion.value } : panel.value);
let frame;
function stopMove() {
  cancelAnimationFrame(frame);
  motion.value = null;
}
function manual(actor) {
  stopMove();
  undoSeats.value = null;
  if (actor) delete actor.autoSeat;
}
function handleActor(action, event, actor) {
  const item = objects.value.find(o => o.key === actor.key);
  stopMove();
  action(event,item);
  if (event.key?.startsWith('Arrow')) manual(item);
}
function drag(event) {
  const actor = selected.value, x = actor?.x, y = actor?.y;
  editor.move(event);
  if (actor && (actor.x !== x || actor.y !== y)) manual(actor);
}
watch([panel,view], () => manual());
onBeforeUnmount(stopMove);

function positionActors(seats, newcomer) {
  const previous = new Map(preview.value.objects.map(o => [o.key, {x:o.x,y:o.y}]));
  stopMove();
  if (newcomer) objects.value.push(newcomer);
  for (const actor of objects.value) {
    const point = seats.get(actor.key);
    if (point) Object.assign(actor, point, {autoSeat:true});
  }
  if (reducedMotion()) return;
  // Only interpolate the editor. Saving or exporting always sees final coordinates.
  const start = performance.now();
  function draw(now) {
    const remaining = Math.max(0, 1 - (now-start)/160) ** 3;
    if (!remaining) { motion.value = null; return; }
    motion.value = objects.value.map(actor => {
      const from = previous.get(actor.key) || {x:actor.x,y:actor.y+16};
      return { ...actor, x:actor.x+(from.x-actor.x)*remaining, y:actor.y+(from.y-actor.y)*remaining };
    });
    frame = requestAnimationFrame(draw);
  }
  draw(start);
}
function tidy() {
  const seats = seatComic(objects.value, null, true);
  if (!seats) { message.value = '角色太大，请缩小后再整理。'; return; }
  undoSeats.value = objects.value.map(actor => ({...actor}));
  positionActors(seats);
  message.value = '已整理本格，可撤销。';
}
function undo() {
  stopMove();
  panel.value.objects = undoSeats.value;
  undoSeats.value = null;
  message.value = '已还原本格站位。';
}

function selectPanel(index) {
  if (index !== panelIndex.value) editor.selectedKey.value = '';
  panelIndex.value = index;
  view.value = 'edit';
}
function replaceDraft(draft) {
  state.value = draft;
  editor.selectedKey.value = '';
  selectPanel(0);
}
function removeCharacter() {
  manual();
  if (selected.value?.key === panel.value.speaker) delete panel.value.speaker;
  editor.remove();
}
function add(id) {
  if (objects.value.length >= 4) {
    message.value = '每格最多四位角色，先移走一位再邀请新的伙伴。';
    return;
  }
  const item = { key:'cast-' + Date.now() + '-' + ++castKey, id, scale:1, autoSeat:true };
  const seats = seatComic(objects.value, item);
  if (!seats) {
    message.value = '没有足够的空位，请先整理本格或缩小角色。';
    return;
  }
  undoSeats.value = null;
  positionActors(seats, item);
  message.value = person(id).name + '加入了这一格。';
  editor.selectedKey.value = item.key;
}
async function exportComic() {
  exporting.value = true;
  try {
    await downloadStage(proof.value, 'hitori-four-panels.png', { scale:1 });
    recordActivity('comic', state.value.title);
    message.value = '四格漫画已导出。';
  } catch {
    message.value = '导出没能完成，请再试一次。';
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <section class="room-panel comic-room" aria-labelledby="comic-title">
    <header class="activity-title">
      <p class="pg-kicker">小屋四格漫画工坊</p>
      <h2 id="comic-title">四个画面，装下今天的小故事。</h2>
      <p class="room-intro">选一格摆好角色，把一句话交给这一格里的人。</p>
    </header>
    <div class="pg-toolbar comic-draft-fields">
      <label>标题 <input v-model="state.title" maxlength="40"></label>
      <label for="comic-layout">版式
        <select id="comic-layout" v-model="state.layout">
          <option v-for="layout in comicLayouts" :key="layout.id" :value="layout.id">{{ layout.label }}</option>
        </select>
      </label>
    </div>
    <EditorWorkspace title="四格漫画编辑" save-id="comic-export" save-label="导出整张漫画 PNG"
      :class="{ 'comic-proof-mode': view === 'proof' }" :saving="exporting" @save="exportComic">
      <template #canvas>
        <div class="comic-view-switch" role="group" aria-label="漫画视图">
          <button type="button" :aria-pressed="view === 'edit'" @click="view = 'edit'">单格编辑</button>
          <button type="button" :aria-pressed="view === 'proof'" @click="view = 'proof'">整页校样</button>
        </div>
        <div class="comic-panel-strip" role="group" aria-label="选择编辑格">
          <button v-for="(item, index) in state.panels" :key="index" type="button" :aria-pressed="panelIndex === index"
            @click="selectPanel(index)">
            <ComicPanel :panel="item" :number="index + 1" aria-hidden="true"/>
            <span>第 {{ index + 1 }} 格 <b v-if="panelIndex === index" aria-hidden="true">✓</b></span>
          </button>
        </div>
        <div v-show="view === 'edit'" class="comic-edit">
          <div class="pg-board comic-preview">
            <ComicPanel ref="activeArt" :panel="preview" :number="panelIndex + 1" editable :selected-key="editor.selectedKey.value"
              role="group" :aria-label="'第 ' + (panelIndex + 1) + ' 格画面'"
              @character-down="(e,actor) => handleActor(editor.down,e,actor)" @character-key="(e,actor) => handleActor(editor.key,e,actor)"
              @pointermove="drag" @pointerup="editor.up" @pointercancel="editor.up" @lostpointercapture="editor.up"/>
          </div>
          <div class="comic-seats" role="group" aria-label="按站位选中角色">
            <button v-for="actor in lineup" :key="actor.key" type="button" :data-person="actor.id"
              :class="{ speaking: actor === speaker }" :aria-pressed="actor === selected"
              :aria-label="(objects.indexOf(actor)+1) + ' / ' + person(actor.id).name + (actor === speaker ? '，对白' : '')"
              @click="editor.selectedKey.value = actor.key">
              {{ shortName[actor.id] }}<small v-if="objects.filter(o => o.id === actor.id).length > 1"> {{ objects.indexOf(actor)+1 }}</small>
              <span v-if="actor === speaker"> · 对白</span><span v-else-if="actor === selected"> · 选中</span>
            </button>
          </div>
          <label class="comic-dialogue-field">
            <span class="comic-dialogue-label">
              <strong>对白（{{ panel.dialogue.length }} / 60）</strong>
              <span>{{ speaker ? '说话人 · ' + person(speaker.id).name : '无人指定 · 对白框' }}</span>
            </span>
            <textarea v-model="panel.dialogue" maxlength="60" rows="2" aria-label="对白"/>
          </label>
        </div>
        <div v-show="view === 'proof'" class="pg-board comic-preview comic-proof"
          :style="{ '--proof-aspect': dimensions.w / dimensions.h }">
          <svg ref="proof" :viewBox="'0 0 ' + dimensions.w + ' ' + dimensions.h" data-work-preview
            role="img" aria-label="四格漫画整页校样">
            <rect :width="dimensions.w" :height="dimensions.h" fill="#f4e9d9"/>
            <text :x="dimensions.w / 2" y="49" text-anchor="middle" fill="#5a3d57"
              font-family="sans-serif" :font-size="!isGrid && state.title.length > 22 ? 15 : 27">{{ state.title }}</text>
            <ComicPanel v-for="(item, index) in state.panels" :key="index" :panel="item" :number="index + 1"
              :x="20 + (isGrid ? index % 2 * 620 : 0)" :y="80 + (isGrid ? Math.floor(index / 2) * 380 : index * 390)"/>
          </svg>
        </div>
      </template>
      <template #tools>
        <div v-show="view === 'edit'" class="pg-settings">
          <label for="comic-speaker">这句对白由谁说
            <select id="comic-speaker" :value="panel.speaker || ''" @change="panel.speaker = $event.target.value">
              <option value="">无人指定 · 对白框</option>
              <option v-for="(character, index) in objects" :key="character.key" :value="character.key">{{ index + 1 }} / {{ person(character.id).name }}</option>
            </select>
          </label>
          <label>这一格的场景
            <select v-model="panel.scene">
              <option v-for="scene in comicScenes" :key="scene.id" :value="scene.id">{{ scene.label }}</option>
            </select>
          </label>
          <label>旁白 <input v-model="panel.caption" maxlength="40"></label>
          <div>
            <p class="pg-small">邀请一位角色（每格最多四位）</p>
            <div class="pg-toolbar comic-cast">
              <button v-for="member in cast" :key="member.id" type="button" @click="add(member.id)">{{ member.name }}</button>
            </div>
          </div>
          <label for="comic-character">选中角色
            <select id="comic-character" :value="editor.selectedKey.value" @change="editor.selectedKey.value = $event.target.value">
              <option value="">请选择</option>
              <option v-for="item in objects" :key="item.key" :value="item.key">{{ person(item.id).name }}</option>
            </select>
          </label>
          <template v-if="selected">
            <label>横向位置 <input v-model.number="selected.x" @input="manual(selected)" type="range" min="35" max="565"></label>
            <label>上下位置 <input v-model.number="selected.y" @input="manual(selected)" type="range" min="190" max="325"></label>
            <label>角色大小 <input v-model.number="selected.scale" @input="manual(selected)" type="range" min=".6" max="1.5" step=".05"></label>
            <button type="button" @click="removeCharacter">移走这位角色</button>
          </template>
          <button type="button" :disabled="!objects.length" @click="undoSeats ? undo() : tidy()">{{ undoSeats ? '撤销整理' : '整理本格' }}</button>
          <button type="button" @click="replaceDraft(newComic())">恢复最初的四格</button>
        </div>
      </template>
    </EditorWorkspace>
    <TemplateLibrary tool="comic" :current="state" @apply="replaceDraft"/>
    <p class="pg-status" role="status">{{ message }}</p>
    <p class="pg-small">{{ saved ? '四格内容自动保存在本机。' : '本机存档暂不可用。' }}</p>
  </section>
</template>

<style scoped>
.comic-draft-fields label { font-size:.8125rem; }
.comic-draft-fields input { max-width:220px; }
.comic-view-switch { display:flex; gap:6px; margin-bottom:10px; }
.comic-room :is(.comic-view-switch,.comic-panel-strip) button { transform:none; transition:none; }
.comic-room .comic-view-switch button[aria-pressed="true"] { background:#5e3b59; color:#fff7eb; border-color:#5e3b59; }
.comic-panel-strip { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; margin-bottom:10px; }
.comic-room .comic-panel-strip button {
  display:grid; gap:4px; align-content:start; min-width:0; min-height:44px; padding:3px;
  border:2px solid #c3a5b3; background:#f1e2d7; color:#583e54; font-size:.75rem;
}
.comic-room .comic-panel-strip button[aria-pressed="true"] { border-color:#623b60; background:#e9d1e2; }
.comic-panel-strip b { color:#50294d; }
.comic-room .comic-panel-strip svg,.comic-room .comic-preview > svg { display:block; width:100%; height:auto; max-height:none; }
.comic-room .comic-preview { padding:0; border:1px solid #82647a; background:#594251; }
.comic-room .comic-proof > svg { width:min(100%,calc(66dvh * var(--proof-aspect))); margin-inline:auto; }
.comic-dialogue-field { display:grid; gap:6px; margin-top:10px; }
.comic-dialogue-label { display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:3px 12px; font-size:.875rem; }
.comic-dialogue-label span { color:#674760; }
.comic-room .comic-dialogue-field textarea { display:block; width:100%; min-height:52px; font-size:1rem; line-height:1.45; resize:vertical; }
.comic-seats { display:flex; gap:3px; padding:3px; background:#fff9ef; }
.comic-room .comic-seats button { flex:1; min-width:0; min-height:44px; padding:3px 0; border:0; background:none; color:var(--ink); font-size:.8rem; font-weight:bold; }
.comic-seats [data-person=hitori] { --ink:#923f60; --tag:#f8d9e2; }
.comic-seats [data-person=nijika] { --ink:#865316; --tag:#f9e7b9; }
.comic-seats [data-person=ryo] { --ink:#315a7f; --tag:#deebf0; }
.comic-seats [data-person=kita] { --ink:#98343e; --tag:#f9dcdb; }
.comic-room .comic-seats button.speaking { background:var(--tag); }
.comic-room .comic-seats button[aria-pressed=true] { border:1px dashed currentColor; }
.comic-cast { margin:5px 0 0; }
.comic-cast button { min-height:44px; }
.pg-settings p { margin:0; color:#684e61; }
.comic-proof-mode :deep(.editor-workspace-body) { grid-template-columns:minmax(0,1fr); }
.comic-proof-mode :deep(.editor-workspace-tools),.comic-room :deep(.editor-mobile-footer) { display:none; }
@media (max-width:760px) {
  .comic-draft-fields { gap:6px; }
  .comic-draft-fields label { flex:1 1 min(100%,135px); }
  .comic-draft-fields input { max-width:none; font-size:1rem; }
  .comic-room :deep(.editor-workspace-canvas) { position:static; box-shadow:none; }
  .comic-room :deep(.editor-workspace-tools) { max-height:none; overflow:visible; }
  .comic-room :deep(.is-fullscreen .editor-workspace-body) { display:block; overflow:auto; }
  .comic-room :deep(.is-fullscreen .editor-workspace-canvas) { max-height:none; overflow:visible; }
  .comic-room :deep(.is-fullscreen .editor-workspace-tools) { margin-top:12px; }
}
</style>

<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import { relaySeeds } from '../../data/playground.js';
import { relayCommunity, validateRelayWall, validateRelayDraft, relaySubmissionUrl } from '../../room/relayStory.js';
import { validateRelayProgress } from '../../room/relayDrafts.js';
import { useLocalDraft } from '../../composables/useLocalDraft.js';
import { recordActivity } from '../../room/activityLog.js';

const { state, saved, persist } = useLocalDraft('hitori-room:relay:v1', validateRelayProgress({ version: 2 }), validateRelayProgress);
const wall = ref(null), ready = ref(false), loading = ref(false), consent = ref(false);
const message = ref(''), fetchMessage = ref('');
const writingArea = ref(null), lineInput = ref(null);
const unfurl = ref(false);
const selection = computed(() => state.value.selection);
const seed = computed(() => relaySeeds.find(item => item.id === selection.value.storyId));
const localMode = computed(() => selection.value.mode === 'local');
const publicStory = computed(() => wall.value?.stories.find(story => story.id === seed.value.id));
const local = computed(() => state.value.local[seed.value.id]);
const count = computed(() => localMode.value ? local.value.length : (publicStory.value?.count ?? 0));
const lastPart = computed(() => localMode.value ? local.value.at(-1) : null);
const last = computed(() => (localMode.value ? lastPart.value?.line : publicStory.value?.lastLine) || seed.value.opening);
const parts = computed(() => localMode.value ? local.value : publicStory.value?.parts);
const drafts = computed(() => state.value.drafts[selection.value.mode]);
const draft = computed(() => drafts.value[seed.value.id]);
const draftMoved = computed(() => !localMode.value && ready.value && draft.value && (
  draft.value.chapter !== count.value + 1 || draft.value.parentIssue !== publicStory.value.lastIssue
));
function currentDraft(line) {
  const result = { line, chapter: count.value + 1 };
  if (!localMode.value) result.parentIssue = publicStory.value?.lastIssue ?? null;
  return result;
}
const line = computed({
  get: () => draft.value?.line ?? '',
  set(value) {
    if (value) drafts.value[seed.value.id] = draft.value ? { ...draft.value, line: value } : currentDraft(value);
    else delete drafts.value[seed.value.id];
  }
});
const url = computed(() => {
  if (!ready.value || !consent.value || count.value >= 6 || localMode.value || draftMoved.value) return '';
  try {
    return relaySubmissionUrl(validateRelayDraft({
      storyId:seed.value.id, chapter:count.value+1, parentIssue:publicStory.value.lastIssue,
      nickname:state.value.nickname, line:line.value
    }));
  } catch { return ''; }
});

let controller, timeout;
async function refresh() {
  if (loading.value) return;
  const request = new AbortController();
  controller = request;
  timeout = setTimeout(() => request.abort(),8000);
  loading.value = true;
  ready.value = false;
  fetchMessage.value = '正在读取已审核的接龙…';
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}community/relay-stories.json?t=${Date.now()}`, { signal:request.signal, cache:'no-store' });
    if (!response.ok) throw new Error();
    wall.value = validateRelayWall(await response.json());
    ready.value = true;
    if (draftMoved.value) consent.value = false;
    fetchMessage.value = '已读取审核后的故事。';
  } catch {
    fetchMessage.value = '公开接龙暂时无法读取。稍后可刷新，也可以先玩本机练习。';
  } finally {
    loading.value = false;
    clearTimeout(timeout);
  }
}
function chooseView(mode, storyId = seed.value.id) {
  state.value.selection = { mode, storyId };
  consent.value = false;
  unfurl.value = false;
  message.value = '';
  persist();
}
function chooseSeed(storyId, button) {
  chooseView(selection.value.mode, storyId);
  button.focus({ preventScroll: true });
}
function handleSeedKey(event, index) {
  const lastIndex = relaySeeds.length - 1;
  const indices = { ArrowLeft: index > 0 ? index - 1 : lastIndex, ArrowRight: index < lastIndex ? index + 1 : 0, Home: 0, End: lastIndex };
  const next = indices[event.key];
  if (next === undefined) return;
  event.preventDefault();
  chooseSeed(relaySeeds[next].id, event.currentTarget.parentElement.children[next]);
}
function reviewDraft() {
  drafts.value[seed.value.id] = currentDraft(line.value);
  consent.value = false;
  persist();
}
function restoreLegacyDraft() {
  if (draft.value || count.value === 6) return;
  line.value = state.value.unassigned;
  state.value.unassigned = '';
  persist();
}
function practice() {
  try {
    const part = validateRelayDraft({
      storyId:seed.value.id, chapter:local.value.length+1, parentIssue:local.value.length,
      nickname:state.value.nickname, line:line.value
    });
    local.value.push({ line: part.line, nickname: part.nickname });
    line.value = '';
    persist();
    if (local.value.length === 6) {
      unfurl.value = true;
      recordActivity('relay',`本机练习完成 · ${seed.value.title}`,local.value.map(part => part.line).join('|'));
      message.value = '六句写好了，整张故事纸已展开。';
    } else {
      message.value = `第 ${count.value} 句已折好，下一位可以接着写。`;
    }
  } catch (error) { message.value = error.message; }
}
function reset() {
  state.value.local[seed.value.id] = [];
  line.value = '';
  unfurl.value = false;
  message.value = '';
  persist();
}
function keepWritingVisible() {
  const viewport = window.visualViewport;
  if (!viewport || viewport.scale !== 1 || document.activeElement !== lineInput.value || !writingArea.value) return;
  const bounds = writingArea.value.getBoundingClientRect();
  const headerBottom = document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0;
  const top = Math.max(headerBottom, viewport.offsetTop) + 8;
  const bottom = viewport.offsetTop + viewport.height - 8;
  if (bottom - top < bounds.height) return;
  const shift = bounds.top < top ? bounds.top - top : Math.max(0, bounds.bottom - bottom);
  if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
}
onMounted(() => {
  refresh();
  window.visualViewport?.addEventListener('resize', keepWritingVisible);
});
onBeforeUnmount(() => {
  controller?.abort();
  clearTimeout(timeout);
  window.visualViewport?.removeEventListener('resize', keepWritingVisible);
});
</script>

<template>
  <section class="room-panel relay-room" aria-labelledby="relay-title">
    <header class="activity-title">
      <p class="pg-kicker">创作室 · 六折接龙</p>
      <h2 id="relay-title">上一句之后，会发生什么？</h2>
      <p class="room-intro">接着眼前这一句写。第六句落笔后，整张故事纸一起展开。</p>
    </header>
    <div class="pg-toolbar">
      <button :aria-pressed="!localMode" @click="chooseView('public')">公开接龙 · 站主审核</button>
      <button :aria-pressed="localMode" @click="chooseView('local')">本机练习</button>
      <button :disabled="loading" @click="refresh">{{ loading ? '读取中…' : '刷新公开接续' }}</button>
    </div>
    <p v-if="!localMode && !ready" class="relay-notice" role="status">{{ fetchMessage }}</p>
    <div class="relay-seeds" role="tablist" aria-label="选择故事">
      <button v-for="(item, index) in relaySeeds" :id="`relay-seed-${item.id}`" :key="item.id" type="button"
        class="relay-seed" :class="`ink-${item.id}`" role="tab" :aria-selected="seed.id === item.id"
        :tabindex="seed.id === item.id ? 0 : -1" aria-controls="relay-story"
        @click="chooseSeed(item.id, $event.currentTarget)" @keydown="handleSeedKey($event, index)">
        <span class="relay-seed-title">{{ item.title }}</span>
        <span v-if="seed.id === item.id" class="relay-seed-status">正在续写</span>
        <span v-else-if="drafts[item.id]" class="relay-seed-status">第 {{ drafts[item.id].chapter }} 句 · 草稿</span>
      </button>
    </div>
    <div id="relay-story" class="relay-spread" role="tabpanel" :aria-labelledby="`relay-seed-${seed.id}`"
      :class="[`ink-${seed.id}`, { 'is-complete': count === 6 && (localMode || !draft) }]"
      :tabindex="count === 6 && (localMode || !draft) ? 0 : undefined">
      <article class="relay-paper" :class="{ 'is-local':localMode, 'is-printed':!localMode }" :data-fold-count="count">
        <header><h3>{{ seed.title }}</h3><span>{{ localMode ? '本机练习' : '公开审核稿' }} · {{ count }} / 6</span></header>
        <div v-if="count < 6" class="relay-pocket">
          <span v-for="fold in Math.max(0,count-1)" :key="fold" class="relay-closed-fold" aria-hidden="true"></span>
          <div class="relay-current-fold" aria-live="polite">
            <small>{{ count ? '第 ' + count + ' 句' : '故事种子' }}</small>
            <blockquote>{{ last }}</blockquote>
            <p v-if="lastPart?.nickname" class="relay-signature">{{ lastPart.nickname }}</p>
          </div>
        </div>
        <div v-else class="relay-complete" :class="{ 'relay-unfurl':unfurl }" @animationend="unfurl = false">
          <p class="relay-opening">{{ seed.opening }}</p>
          <ol class="relay-open-folds">
            <li v-for="(part,i) in parts" :key="i">
              <p class="relay-fold-number">第 {{ i+1 }} 句</p>
              <p class="relay-fold-text">{{ part.line }}</p>
              <small v-if="part.nickname" class="relay-signature">{{ part.nickname }}</small>
              <a v-if="part.issue" :href="`https://github.com/${relayCommunity.repository}/issues/${part.issue}`" target="_blank" rel="noopener noreferrer">原投稿 ↗</a>
            </li>
          </ol>
        </div>
      </article>
      <form v-if="count < 6 || (!localMode && draft)" class="pg-settings relay-form" aria-labelledby="relay-write-title" @submit.prevent="localMode ? practice() : null">
        <div ref="writingArea" class="relay-writing">
          <div class="relay-writing-head">
            <h3 id="relay-write-title"><label for="relay-next-line">续写《{{ seed.title }}》</label></h3>
            <p class="relay-writing-meta">
              <span id="relay-chapter">第 {{ count < 6 ? count + 1 : draft.chapter }} 句</span>
              <span id="relay-count">{{ line.length }} / 100 字</span>
            </p>
          </div>
          <textarea id="relay-next-line" ref="lineInput" v-model="line" maxlength="100" rows="3" :readonly="count === 6"
            :aria-describedby="draftMoved ? 'relay-chapter relay-count relay-draft-update' : 'relay-chapter relay-count'"
            placeholder="接过上一句，写一个小小的转折。"></textarea>
        </div>
        <div v-if="draftMoved" class="relay-notice relay-review">
          <p id="relay-draft-update" role="status">{{ count === 6
            ? '公开故事已经写完。第 ' + draft.chapter + ' 句的草稿仍在这里，可以复制留存。'
            : '公开接续位置有更新。草稿原为第 ' + draft.chapter + ' 句，请对照最新一句再决定。' }}</p>
          <button v-if="count < 6" type="button" @click="reviewDraft">确认按第 {{ count + 1 }} 句接续</button>
        </div>
        <div v-if="count < 6" class="relay-entry-actions" :class="{ 'relay-approval': !localMode }">
          <label class="relay-nickname">你的昵称（可不填）<input v-model="state.nickname" maxlength="40"></label>
          <button v-if="localMode" id="relay-practice" type="submit" class="primary">折好纸条，交给下一位 →</button>
          <template v-else>
            <label class="relay-consent"><input v-model="consent" type="checkbox" :disabled="Boolean(draftMoved)"> 我知道内容会公开，且需要站主审核。</label>
            <a v-if="url" id="relay-submit" class="room-button primary" :href="url" target="_blank" rel="noopener noreferrer">打开 GitHub，核对并提交 →</a>
            <button v-else type="button" disabled>{{ !ready ? '先读取公开接续' : '填写一句并确认公开说明' }}</button>
          </template>
        </div>
        <p v-if="!localMode && count < 6" class="pg-small relay-public-note">投稿需要登录 GitHub 并确认公开提交，站主审核后才会展示。多人同时接同一句时，请刷新后核对接续位置。</p>
      </form>
    </div>
    <details v-if="state.unassigned" class="relay-notice relay-legacy">
      <summary>一份待归入故事的旧草稿</summary>
      <p>{{ state.unassigned }}</p>
      <button type="button" :disabled="Boolean(draft) || count === 6" @click="restoreLegacyDraft">
        归入{{ localMode ? '本机练习' : '公开接龙' }}《{{ seed.title }}》
      </button>
    </details>
    <button v-if="localMode && count === 6" type="button" @click="reset">开始新的本机接龙</button>
    <p class="pg-status" role="status">{{ message }}</p>
    <p class="pg-small">{{ saved ? '本机练习和未投稿的草稿保存在当前浏览器。' : '本机存档暂不可用。' }}</p>
  </section>
</template>

<style scoped>
.relay-room .pg-toolbar button { min-height:44px; }
.ink-before-show { --relay-ink:#884c66; --relay-tab:#f0d9df; --relay-active:#edbdcd; }
.ink-rainy-road { --relay-ink:#80612b; --relay-tab:#f6eccf; --relay-active:#f1dda2; }
.ink-lost-pick { --relay-ink:#66527b; --relay-tab:#e9e0ef; --relay-active:#ddd0e9; }
.relay-seeds { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:clamp(3px,1vw,9px); margin:13px 0 0; position:relative; z-index:1; }
.relay-room .relay-seed {
  display:grid; align-content:center; justify-items:start; gap:3px;
  min-height:60px; min-width:0; padding:6px clamp(4px,1.4vw,18px);
  border:1px solid #b69d87; border-bottom:4px solid #b69d87; border-radius:4px 4px 0 0;
  background:var(--relay-tab); color:#4c3043; text-align:start; line-height:1.35;
  white-space:normal; transition:none;
}
.relay-room .relay-seed[aria-selected='true'] { background:var(--relay-active); border-bottom-color:var(--relay-ink); }
.relay-seed-title { font-size:clamp(.8125rem,1.7vw,1rem); font-weight:750; }
.relay-seed-status { color:var(--relay-ink); font-size:.75rem; font-weight:750; }
.relay-spread { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); margin:0 0 18px; border:1px solid #b69d87; border-top:0; background:#f2e4cf; box-shadow:2px 3px 0 #cdb59e; }
.relay-spread.is-complete { grid-template-columns:minmax(0,1fr); }
.relay-paper { --fold-edge:#9f8a7d; --fold-face:#fff7e5; min-width:0; padding:clamp(10px,2.1vw,24px); margin:0; }
.relay-paper.is-local { --fold-edge:#997781; --fold-face:#fffaed; }
.relay-paper.is-printed { --fold-edge:#8a5e72; --fold-face:#fbedd9; }
.relay-paper>header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:baseline; gap:5px 12px; border-bottom:1px solid #c4aa90; margin:0 0 11px; padding-bottom:7px; }
.relay-paper>header h3 { margin:0; font-size:clamp(16px,3vw,24px); color:#503449; }
.relay-paper>header span { color:#6c4d53; font-size:12px; }
.relay-notice { background:#efd7ce; color:#694153; border-left:3px solid #a86b79; padding:6px 10px; font-size:12px; }
.relay-pocket { display:flex; align-items:stretch; min-height:128px; margin:2px 0 3px; }
.relay-closed-fold { background:linear-gradient(93deg,#b39a85,#eddcc3 35%,#b39a85 95%); flex:0 0 clamp(8px,1.3vw,18px); border-block:1px solid #b89c82; }
.relay-closed-fold:nth-child(2n) { background:linear-gradient(91deg,#e6cdb4,#b29a82); }
.relay-current-fold { flex:1; min-width:0; padding:clamp(10px,2.7vw,25px); border:1px solid var(--fold-edge); background:var(--fold-face); }
.is-local .relay-current-fold,.is-local .relay-open-folds li { border-left:3px dashed var(--relay-ink); }
.is-printed .relay-current-fold,.is-printed .relay-open-folds li { border-left:4px double var(--relay-ink); }
.relay-current-fold small,.relay-fold-number { color:#785459; font-size:12px; font-weight:700; }
.relay-current-fold blockquote { font-size:clamp(16px,2.7vw,22px); line-height:1.9; color:#50364a; margin:8px 0 0; overflow-wrap:anywhere; }
.relay-signature { display:block; text-align:right; color:#684655; font-size:12px; margin:5px 0 0; }
.relay-opening { color:#61464d; font-size:14px; margin:0 0 8px; }
.relay-open-folds { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); list-style:none; padding:0; margin:0; gap:2px; }
.relay-open-folds li { padding:9px; background:var(--fold-face); border:1px solid var(--fold-edge); box-shadow:inset -4px 0 #aa816511; min-width:0; overflow-wrap:anywhere; }
.relay-open-folds li:nth-child(even) { background:#f3e3cc; }
.relay-fold-number { margin:0 0 5px; }
.relay-fold-text { color:#4e3b47; font-size:14px; margin:0; }
.relay-open-folds a { display:inline-flex; align-items:center; min-height:44px; font-size:12px; text-underline-offset:4px; color:#71435e; }
.relay-form { min-width:0; align-content:start; gap:10px; padding:clamp(10px,2.1vw,24px); background:#fbf1df; color:#4c3443; border-inline-start:1px dashed #b69d87; }
.relay-writing { min-width:0; padding-top:7px; border-top:3px solid var(--relay-ink); }
.relay-writing-head { color:#6e4d5e; margin-bottom:5px; }
.relay-writing-head h3 { margin:0; color:#4c3043; font-size:clamp(1rem,2vw,1.25rem); line-height:1.4; }
.relay-writing-head label { font:inherit; }
.relay-writing-meta { display:flex; flex-wrap:wrap; justify-content:space-between; gap:3px 10px; margin:3px 0 0; font-size:.8125rem; }
#relay-count { white-space:nowrap; font-variant-numeric:tabular-nums; }
.relay-form textarea {
  display:block; width:100%; min-height:5rem; padding:8px; border:1px solid #cbad98; border-bottom:2px solid #926878;
  background:repeating-linear-gradient(to bottom,transparent 0 calc(1lh - 1px),#d9c4af calc(1lh - 1px) 1lh) #fffdf4;
  background-origin:content-box; background-attachment:local;
  color:#422c39; font-size:1rem; line-height:1.55; resize:vertical; scroll-margin-block-start:8.5rem;
}
.relay-form textarea::placeholder { color:#7a6569; }
.relay-entry-actions { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:end; gap:7px 12px; }
.relay-entry-actions > :is(button,a) { min-height:44px; text-align:center; white-space:normal; }
.relay-approval { display:grid; grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr); }
.relay-approval > :is(button,a) { grid-column:1/-1; justify-self:start; }
.relay-form .relay-nickname { flex:1 1 8rem; gap:3px; min-width:0; max-width:13rem; }
.relay-nickname input { width:100%; min-width:0; min-height:44px; font-size:1rem; }
.relay-form .relay-consent { display:flex; gap:8px; align-items:center; min-height:44px; font-size:.8125rem; line-height:1.5; }
.relay-consent input { flex:none; }
.relay-public-note { margin:0; }
.relay-review,.relay-legacy { margin:0; }
.relay-review p,.relay-legacy p { margin:.25rem 0; overflow-wrap:anywhere; }
.relay-review button,.relay-legacy button,.relay-legacy summary { min-height:44px; }
.relay-legacy summary { align-content:center; cursor:pointer; }
.relay-room > .pg-status:empty { display:none; }
.relay-unfurl { animation:relay-unfold .34s ease-out both; transform-origin:top left; }
@keyframes relay-unfold { from { transform:scale(.985); opacity:.65; } to { transform:scale(1); opacity:1; } }
@media(max-width:1000px) { .relay-open-folds { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media(max-width:750px) {
  .relay-spread { grid-template-columns:minmax(0,1fr); }
  .relay-form { border-inline-start:0; border-block-start:1px dashed #b69d87; }
}
@media(max-width:600px) {
  .relay-open-folds { grid-template-columns:minmax(0,1fr); }
  .relay-open-folds li { min-height:92px; }
  .relay-room .relay-seed { align-content:start; padding-block:6px; }
  .relay-pocket { min-height:0; }
  .relay-entry-actions:not(.relay-approval) .relay-nickname { flex-basis:100%; max-width:none; }
  #relay-practice { flex-basis:100%; }
}
@media(prefers-reduced-motion:reduce) { .relay-unfurl { animation:none; } }
</style>

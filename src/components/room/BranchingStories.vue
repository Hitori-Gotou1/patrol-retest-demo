<script setup>
import '../../styles/review-folio.css';
import StoryFrame from './StoryFrame.vue';
import { useLocalMotion } from '../../composables/useLocalMotion.js';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { roomStories } from '../../data/roomStories.js';
import { storyNode, storyEndings, validateStoryProgress } from '../../room/story.js';
import { loadLocal, saveLocal } from '../../room/storage.js';
const key = 'hitori-room:stories:v1';
const empty = validateStoryProgress({ version: 1, progress: {} }, roomStories);
const saved = ref(loadLocal(key, empty, value => validateStoryProgress(value, roomStories)));
const selected = ref(saved.value.lastStory), note = ref(''), heading = ref(null);
const newEnding = ref(false), saveFailed = ref(false);
const showReturningBookmarks = ref(false);
const saveFailure = '当前浏览器无法保存，进度仅本次有效。';
const story = computed(() => roomStories.find(item => item.id === selected.value));
const progress = computed(() => saved.value.progress[story.value.id]);
const node = computed(() => storyNode(story.value, progress.value.path));
const choices = computed(() => node.value.choices?.map((choice, index) => {
  const seen = progress.value.footprints.some(step => step.from === node.value.id && step.index === index);
  return { ...choice, seen: seen ? story.value.nodes[choice.next] : null };
}));
const total = computed(() => roomStories.reduce((sum, story) => sum + storyEndings(story).length, 0));
const unlocked = computed(() => Object.values(saved.value.progress).reduce((sum, item) => sum + item.endings.length, 0));
const reader = ref(null), stage = ref(null);
const motion = useLocalMotion();
const ticket = computed(() => {
  const path = progress.value.path;
  if (!node.value.ending || !path.length) return null;
  const from = storyNode(story.value, path.slice(0, -1));
  return { from, line: from.choices[path.at(-1)].text };
});
let revision = 0, observer;
function resetSpace() {
  reader.value?.style.removeProperty('min-height');
  stage.value?.querySelector('.story-ticket')?.style.removeProperty('min-height');
}
function typography() {
  const style = document.documentElement.style;
  return [style.getPropertyValue('--reader-scale'), style.getPropertyValue('--reader-line')].join('/');
}
let font = typography();
function checkFont() {
  const current = typography();
  if (font !== current) resetSpace();
  font = current;
}
onMounted(() => {
  let width = reader.value.offsetWidth;
  observer = new ResizeObserver(() => {
    const next = reader.value.offsetWidth;
    if (width !== next) resetSpace();
    width = next;
  });
  observer.observe(reader.value);
  window.addEventListener('hitori:preferences', checkFont);
});
onBeforeUnmount(() => {
  revision++;
  observer?.disconnect();
  window.removeEventListener('hitori:preferences', checkFont);
});

async function update(path, { footprints = progress.value.footprints, returning = false } = {}) {
  const current = storyNode(story.value, path);
  const token = ++revision;
  let choiceBottom;
  motion.clear();
  if (current.ending) {
    // Reserve both the whole reading area (scroll clamp) and the actual
    // tapped rectangle, which can include a returning reader's bookmark.
    const button = stage.value.querySelectorAll('.story-choice')[path.at(-1)];
    const bottom = button.getBoundingClientRect().bottom;
    const top = stage.value.querySelector('.story-copy').getBoundingClientRect().top;
    reader.value.style.minHeight = reader.value.offsetHeight + 'px';
    choiceBottom = Math.ceil(bottom - top);
  } else resetSpace();
  showReturningBookmarks.value = returning;
  newEnding.value = !!current.ending && !progress.value.endings.includes(current.ending);
  const endings = [...new Set([...progress.value.endings, ...(current.ending ? [current.ending] : [])])];
  saved.value = { version: 1, lastStory: selected.value, progress: { ...saved.value.progress, [story.value.id]: { path, endings, footprints } } };
  saveFailed.value = !saveLocal(key, saved.value);
  if (saveFailed.value) note.value = newEnding.value ? `本次已读到新结局。${saveFailure}` : saveFailure;
  else note.value = newEnding.value ? '已解锁这个结局，进度已保存。' : '剧情进度已保存。';
  await nextTick();
  if (token !== revision) return;
  if (current.ending) {
    const ticket = stage.value.querySelector('.story-ticket');
    const gap = choiceBottom - ticket.offsetTop;
    ticket.style.minHeight = Math.max(94, gap) + 'px';
  }
  heading.value?.focus({ preventScroll: true });
  const paper = stage.value.querySelector('.story-ticket, .story-choices');
  motion.play(paper, [{ opacity: .55, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], 180);
  motion.play(stage.value.querySelector(':scope > .story-frame'), [{ opacity: .72 }, { opacity: 1 }], 145);
}

function choose(index) {
  const choice = choices.value[index];
  const footprints = choice.seen ? progress.value.footprints
    : [...progress.value.footprints, { from: node.value.id, index, to: choice.next }];
  return update([...progress.value.path, index], { footprints });
}

function previous() {
  return update(progress.value.path.slice(0, -1), { returning: true });
}

watch(selected, () => {
  revision++;
  resetSpace();
  motion.clear();
  newEnding.value = false;
  showReturningBookmarks.value = false;
  saved.value.lastStory = selected.value;
  saveFailed.value = !saveLocal(key, saved.value);
  note.value = saveFailed.value ? saveFailure : '';
});
</script>
<template>
  <section ref="reader" class="room-panel review-folio stories-room" aria-labelledby="stories-title"><h2 id="stories-title">把故事，接下去。</h2><p class="room-intro">三篇本站原创同人短篇。选一条路，看看今天会走到哪个结局。</p>
    <div class="room-actions" role="group" aria-label="选择短篇"><button v-for="item in roomStories" :key="item.id" type="button" :aria-pressed="selected === item.id" @click="selected = item.id">{{ item.title }}</button></div>
    <p class="room-hint">{{ story.intro }} · 已解锁 {{ unlocked }} / {{ total }} 个结局</p>
    <article ref="stage" class="story-stage" :class="{ 'is-ending': node.ending }">
      <StoryFrame :story="story.id" :node="node.id" />
      <div class="story-copy">
        <div class="story-speaker">
          <p class="room-kicker">{{ node.speaker }}</p>
          <span v-if="node.ending && progress.endings.includes(node.ending)" class="story-ending-stamp" :class="{ 'is-new': newEnding }">{{ newEnding ? '新解锁' : '已解锁' }}</span>
        </div>
        <h3 ref="heading" tabindex="-1">{{ node.ending || story.title }}</h3>
        <p class="room-prose">{{ node.text }}</p>
        <div v-if="choices" :key="node.id" class="story-choices" :class="{ 'is-returning': showReturningBookmarks }">
          <button v-for="(choice, index) in choices" :key="index" type="button" class="story-choice"
            :class="{ 'has-bookmark': choice.seen }" @click="choose(index)">
            <span class="story-choice-line"><span>{{ choice.text }}</span><span aria-hidden="true">↗</span></span>
            <span v-if="choice.seen" class="story-bookmark">
              <StoryFrame :story="story.id" :node="choice.next" decorative />
              <span class="story-bookmark-copy">
                <span class="story-bookmark-status"><span aria-hidden="true">✓</span> 已走过</span>
                <strong v-if="choice.seen.ending">{{ choice.seen.ending }}</strong>
              </span>
            </span>
          </button>
        </div>
        <div v-else-if="ticket" class="story-ticket">
          <StoryFrame :story="story.id" :node="ticket.from.id" decorative />
          <div><small>上一幕　/　{{ ticket.from.speaker }}</small><strong>{{ ticket.line }}</strong></div>
        </div>
        <div v-if="node.ending" class="room-actions story-ending-actions">
          <button type="button" @click="previous">回到上一幕</button>
          <button type="button" @click="update([])">从头再读</button>
        </div>
      </div>
    </article>
    <div v-if="choices" class="room-actions"><button type="button" :disabled="!progress.path.length" @click="previous">回到上一幕</button><button type="button" @click="update([])">从头再读</button></div>
    <div class="story-endings">
      <h3>这一篇的结局手帐</h3>
      <ul>
        <li v-for="ending in storyEndings(story)" :key="ending" :aria-current="ending === node.ending ? 'true' : undefined">
          <span>{{ progress.endings.includes(ending) ? `✓ ${ending}` : '○ 尚未解锁' }}</span>
          <span v-if="ending === node.ending" class="story-current">本次读到</span>
        </li>
      </ul>
    </div>
    <p class="room-status" :class="{ 'visually-hidden': !note || (node.ending && !saveFailed) }" role="status">{{ note }}</p>
  </section>
</template>
<style scoped>
.story-stage { display:grid; grid-template-columns:minmax(0,1.3fr) minmax(0,1fr); gap:clamp(10px,2.4vw,24px); padding:12px; margin-top:14px; border:1px solid #b79a9e; background:#f3e2d2; }
.story-copy { position:relative; min-width:0; display:grid; grid-template-rows:auto auto minmax(113px,auto) minmax(103px,auto); align-content:start; min-height:255px; }
.story-stage.is-ending { background:#f7e9d9; border-block-end:2px solid #b79a9e; }

.is-ending .story-copy { display:flex; flex-direction:column; min-height:0; }
.is-ending .story-ending-actions { margin-top:12px; }
.story-ticket { display:grid; grid-template-columns:minmax(64px,32%) minmax(0,1fr); align-items:center; gap:12px;
  margin-top:12px; padding:12px; min-height:94px; border:1px dashed #ad8584;
  background:linear-gradient(90deg,#eb9aba 25%,#ecc668 25% 50%,#83b8cf 50% 75%,#df787d 75%) top/100% 4px no-repeat,
    repeating-linear-gradient(transparent 0 23px,#90635d18 23px 24px),#fff8ea;
  overflow-wrap:anywhere; font-size:calc(.88rem * var(--reader-scale,1)); line-height:1.65; }
.story-ticket small { display:block; color:#75445f; }
.story-ticket .story-frame { align-self:center; border-width:2px; }
.stories-room { overflow-anchor:none; }
.story-speaker { display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:4px 10px; }
.is-ending .story-speaker { justify-content:flex-start; }
.story-copy h3,.story-copy p { margin:0; }
.story-copy h3 { font-size:clamp(19px,3vw,26px); line-height:1.35; }
.is-ending .story-copy h3 { font-family:var(--room-serif,serif); font-size:clamp(1.375rem,3vw,1.75rem); }
.story-copy .room-kicker { color:#815a6e; font-size:12px; margin-bottom:4px; }
.story-copy > .room-prose { margin-top:8px; padding-bottom:9px; line-height:var(--reader-line, 2.1); }
.is-ending .story-copy > .room-prose { padding-bottom:0; }
.story-choices { display:grid; align-content:end; gap:6px; }
.story-choices .story-choice { display:grid; grid-template-columns:minmax(0,1fr); align-content:center; min-width:0; text-align:left; white-space:normal; font-size:calc(.8125rem * var(--reader-scale,1)); }
.story-choice-line { display:flex; justify-content:space-between; align-items:baseline; gap:8px; overflow-wrap:anywhere; }
.story-choice.has-bookmark { padding-block:10px; border-color:#ab828a; background:#fcf3e7; }
.story-bookmark { display:grid; grid-template-columns:minmax(0, clamp(72px,35%,122px)) minmax(0,1fr); align-items:center; gap:10px; margin-top:8px; padding-top:8px; border-top:1px dashed #b89995; }
.story-bookmark .story-frame { border-width:2px; align-self:center; }
.story-bookmark-copy { display:grid; gap:2px; color:#603b52; line-height:1.45; overflow-wrap:anywhere; }
.story-bookmark-status { font-size:.92em; color:#6b495c; }
.story-ending-stamp { padding:2px 7px; margin-bottom:4px; border:1px solid #9f7887; border-radius:2px; color:#714e63; font-size:.75rem; font-weight:700; }
.story-ending-stamp.is-new { border-color:#945579; color:#773b60; background:#f2d9e5; }
.story-ending-actions { margin:12px 0 0; gap:6px 8px; }
.story-endings { padding:10px 12px; margin-top:14px; border-top:1px solid #c5aca5; }
.story-endings ul { list-style:none; padding:0; margin:7px 0 0; line-height:1.7; font-size:.875rem; }
.story-endings li { display:flex; align-items:baseline; flex-wrap:wrap; gap:2px 10px; padding:4px 8px; }
.story-endings li[aria-current] { border-inline-start:2px solid #925a77; background:#eed9d5; }
.story-current { margin-inline-start:auto; color:#71425e; font-size:.75rem; font-weight:700; }
@media(max-width:750px) {
  .story-stage { grid-template-columns:minmax(0,1fr); padding:7px; }
  .story-copy { padding:3px 4px; grid-template-rows:auto auto minmax(127px,auto) minmax(100px,auto); }
}
@media (min-width:751px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) {
  .is-returning .story-bookmark { animation:show-bookmark .16s ease-out; }
}
@keyframes show-bookmark { from { opacity:.55; } to { opacity:1; } }
</style>

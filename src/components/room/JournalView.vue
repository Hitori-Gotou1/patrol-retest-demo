<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { journalEntry, rememberArticle } from '../../services/journalHistory.js';
import { cast } from '../../data/playroom.js';
import { journalNotes } from '../../data/journal.js';
import { articleCover, articleUrl } from '../../services/articlePage.js';
import { journalStartId, songCardLocation, songForNote, songNoteLocation, songSectionId } from '../../services/listeningNavigation.js';
import { loadLocal, saveLocal } from '../../room/storage.js';
import '../../styles/journal-reading.css';
const share = ref('');
const route = useRoute(), router = useRouter();
const savedRow = journalEntry(route);
const query = ref(savedRow?.query ?? ''), category = ref(savedRow?.category ?? 'all'), message = ref('');
const bookmark = ref(savedRow?.slug);
const portraits = new Map(cast.map(member => [member.id, import.meta.env.BASE_URL + member.thumbnail]));
const noteLink = slug => ({ path:'/room/notes/' + slug, state:{ fromJournal:true } });
function returnToList(event) {
  if (!history.state?.fromJournal || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  router.back();
}
watch([query,category], () => {
  bookmark.value = null;
  if (journalEntry(route)) history.replaceState({ ...history.state, journalEntry:null }, '');
});
const song = computed(() => songForNote(route));
const copyState = ref('idle'), manual = ref(false);
let request = 0, waiting, restore, feedback = 0;
function clearCopy() {
  request++;
  clearTimeout(waiting);
  clearTimeout(restore);
  copyState.value = 'idle';
}
function resetArticle() {
  clearCopy();
  share.value = message.value = '';
  manual.value = false;
}
function visibilityChanged() {
  if (!document.hidden) return;
  clearTimeout(waiting);
  if (copyState.value === 'copied') clearCopy();
}
onMounted(() => document.addEventListener('visibilitychange', visibilityChanged));
onBeforeUnmount(() => {
  clearCopy();
  document.removeEventListener('visibilitychange', visibilityChanged);
});
async function shareArticle() {
  if (!article.value) return;
  clearCopy();
  const token = request, notice = ++feedback;
  manual.value = false;
  message.value = '';
  share.value = song.value ? new URL(router.resolve(songNoteLocation(song.value)).href, location.href).href : articleUrl(article.value.slug);
  waiting = setTimeout(() => { if (token === request) copyState.value = 'pending'; }, 150);
  try {
    await navigator.clipboard.writeText(share.value);
    if (token !== request) return;
    clearTimeout(waiting);
    if (notice === feedback) message.value = song.value ? '札记链接已复制。' : '文章链接已复制。';
    if (document.hidden) { copyState.value = 'idle'; return; }
    copyState.value = 'copied';
    restore = setTimeout(() => {
      if (token === request) copyState.value = 'idle';
    }, 1500);
  } catch {
    if (token !== request) return;
    clearTimeout(waiting);
    copyState.value = 'idle';
    manual.value = true;
    message.value = matchMedia('(pointer:coarse)').matches ? '请长按下方地址复制。' : '选中并复制下方地址。';
  }
}
const read = ref(loadLocal('hitori-room:journal-read:v1', [], value => {
  if (!Array.isArray(value)) throw new Error();
  return value.filter(slug => journalNotes.some(note => note.slug === slug));
}));
const categories = [...new Set(journalNotes.map(note => note.category))];
const article = computed(() => journalNotes.find(note => note.slug === route.params.slug));
watch([article, song], resetArticle, { flush: 'sync' });
const cover = computed(() => articleCover(article.value));
const coverSrc = computed(() => cover.value ? import.meta.env.BASE_URL + cover.value.src : '');
const categoryInk = { '角色小记': '#87495a', '听歌札记': '#42647d', '收藏专题': '#5d6748', '观后随笔': '#7a563f', '小屋更新': '#694961' };
watch(article, note => { if(note)document.title=`${note.title} · 一里小屋`; }, {immediate:true});
const notes = computed(() => journalNotes.filter(note => (category.value === 'all' || note.category === category.value)
  && `${note.title} ${note.summary} ${note.sections.map(section => section.text).join(' ')}`.toLowerCase().includes(query.value.trim().toLowerCase())));
const readingTime = note => Math.max(1,Math.ceil(note.sections.reduce((sum,section) => sum + section.text.length,0)/400));
function markRead() {
  if (!article.value) return;
  read.value = read.value.includes(article.value.slug) ? read.value.filter(slug => slug !== article.value.slug) : [...read.value,article.value.slug];
  feedback++;
  const result = saveLocal('hitori-room:journal-read:v1',read.value) ? '阅读标记已保存。' : '当前浏览器无法保存阅读标记。';
  message.value = manual.value ? result + ' 请复制下方地址。' : result;
}
</script>
<template>
  <section v-if="!route.params.slug" class="room-panel journal-index" aria-labelledby="notes-title">
    <header class="activity-title">
      <p class="play-eyebrow">小屋手记 · 本期目录</p>
      <h2 id="notes-title">写在小屋里的几页。</h2>
      <p class="room-intro">翻翻角色小记、听歌札记和收藏专题，给喜欢多留一点时间。</p>
    </header>
    <div class="room-fields journal-filters">
      <label class="room-field" for="journal-search">查找手记<input id="journal-search" v-model="query" type="search" maxlength="100" placeholder="搜索标题或正文"></label>
      <label class="room-field" for="journal-category">分类<select id="journal-category" v-model="category"><option value="all">全部手记</option><option v-for="item in categories" :key="item">{{ item }}</option></select></label>
    </div>
    <div v-if="notes.length" class="journal-list">
      <article v-for="note in notes" :key="note.slug" class="journal-entry" :id="'journal-' + note.slug"
        @click.capture="rememberArticle($event,route,note.slug,category,query)"
        :class="{ 'journal-has-read': read.includes(note.slug), 'journal-current': bookmark === note.slug }"
        :style="{ '--journal-ink': note.category === '角色小记' ? 'var(--member-ink,#87495a)' : categoryInk[note.category] || '#664957' }">
        <div class="journal-tab">
          <img v-if="note.category === '角色小记' && portraits.has(note.slug.split('-')[0])" :src="portraits.get(note.slug.split('-')[0])" width="32" height="32" alt="">
          <span class="journal-tag">{{ note.category }}</span>
        </div>
        <div class="journal-entry-copy">
          <p class="journal-entry-meta"><time :datetime="note.date">{{ note.date }}</time> · {{ note.readingLabel || `约 ${readingTime(note)} 分钟` }} <span v-if="read.includes(note.slug)" class="journal-read-tag">已读</span></p>
          <h3><RouterLink :to="noteLink(note.slug)">{{ note.title }}</RouterLink></h3>
          <p class="journal-summary">{{ note.summary }}</p>
        </div>
        <span v-if="bookmark === note.slug" class="journal-bookmark">刚读到这里</span>
        <RouterLink :to="noteLink(note.slug)" class="journal-open" :aria-label="'翻开《' + note.title + '》'">翻开这页 <span aria-hidden="true">→</span></RouterLink>
      </article>
    </div>
    <p v-else class="journal-empty" role="status">没有找到这篇手记，试试别的关键词。</p>
  </section>
  <section v-else-if="article" class="journal-reading">
    <article class="journal-sheet">
      <RouterLink to="/room/notes" class="journal-back" @click.capture="returnToList">← 返回手记列表</RouterLink>
      <header :id="journalStartId" tabindex="-1" aria-labelledby="journal-headline">
        <p class="journal-byline">{{ article.category }} · <time :datetime="article.date">{{ article.date }}</time> · {{ article.author }}</p>
        <h2 id="journal-headline" class="journal-headline">{{ article.title }}</h2>
        <p class="journal-lede">{{ article.summary }}</p>
      </header>
      <figure v-if="cover" class="journal-cover">
        <img :src="coverSrc" :alt="cover.alt" fetchpriority="high">
        <figcaption>《{{ cover.title }}》 · {{ cover.credit }}</figcaption>
      </figure>
      <p v-if="article.notice" class="journal-notice">{{ article.notice }}</p>
      <section v-for="section in article.sections" :id="section.id && songSectionId(section.id)" :key="section.heading"
        :tabindex="song && song.section === section.id ? -1 : undefined" :aria-labelledby="section.id && songSectionId(section.id) + '-heading'">
        <div v-if="song && song.section === section.id" class="journal-song-insert" :style="{ '--song-color': song.color }">
          <nav aria-label="听歌札记导航">
            <RouterLink :to="songCardLocation(song)">← 回到第 {{ song.number }} 张歌卡</RouterLink>
            <RouterLink :to="{ ...songNoteLocation(song), hash: '#' + journalStartId }">读全文开头 ↑</RouterLink>
          </nav>
          <div class="journal-song-label">
            <span class="journal-song-number" :aria-label="`导听第 ${song.number} 首`">{{ song.number }}</span>
            <div><strong lang="ja">{{ song.title }}</strong><p>这一遍，听听{{ song.focus }}</p></div>
          </div>
        </div>
        <h3 :id="section.id && songSectionId(section.id) + '-heading'" class="journal-section-heading">{{ section.heading }}</h3>
        <p class="journal-text">{{ section.text }}</p>
      </section>
      <section v-if="article.sources?.length" class="journal-reference">
        <h3 class="journal-section-heading">参考资料</h3>
        <ul><li v-for="source in article.sources" :key="source.url"><a :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.label }} ↗</a></li></ul>
      </section>
      <section v-if="article.gallery?.length" class="journal-reference">
        <h3 class="journal-section-heading">关联作品</h3>
        <ul><li v-for="image in article.gallery" :key="image.id"><RouterLink :to="{ path:'/', query:{ image:image.id }, hash:'#gallery' }">{{ image.label }} ↗</RouterLink></li></ul>
      </section>
      <div class="journal-actions">
        <button type="button" class="journal-copy" aria-label="复制文章分享链接" :data-state="copyState" @click="shareArticle">
          <span aria-hidden="true" :key="copyState">{{ copyState === 'copied' ? '✓ 已复制' : copyState === 'pending' ? '正在复制' : '复制文章分享链接' }}</span>
        </button>
        <a :href="articleUrl(article.slug)">打开独立阅读页 ↗</a>
        <button type="button" :aria-pressed="read.includes(article.slug)" @click="markRead">{{ read.includes(article.slug) ? '取消已读标记' : '标为已读' }}</button>
        <RouterLink v-if="article.activity" :to="`/room/${article.activity}`">把灵感带去活动室 ↗</RouterLink>
      </div>
      <p class="room-status" role="status">{{ message }}</p>
      <input v-if="manual" :value="share" readonly aria-label="文章分享地址" @focus="$event.target.select()">
      <section v-if="article.related" class="journal-reference">
        <h3 class="journal-section-heading">下一页，也许会喜欢</h3>
        <ul><template v-for="slug in article.related" :key="slug">
          <li v-if="journalNotes.find(note => note.slug === slug)"><RouterLink :to="`/room/notes/${slug}`">{{ journalNotes.find(note => note.slug === slug).title }} →</RouterLink></li>
        </template></ul>
      </section>
    </article>
  </section>
  <section v-else class="room-panel">
    <h2>这一页还没写下。</h2>
    <p class="room-intro">手记地址可能已更新，可以回列表继续翻阅。</p>
    <RouterLink to="/room/notes" class="room-button">返回手记列表</RouterLink>
  </section>
</template>

<style scoped>
.journal-filters { max-width:650px; margin:0 0 13px; gap:9px; }
.journal-list { border-top:2px solid #907666; }
.journal-entry { display:grid; grid-template-columns:86px minmax(0,1fr) auto auto; align-items:center; gap:8px 17px; position:relative; min-height:108px; padding:13px 16px 13px 0; border-bottom:1px solid #c9b6a1; background:#fffaed; }
.journal-entry:nth-child(even) { background:#f6ead8; }
.journal-entry-copy { min-width:0; }
.journal-tab { display:flex; align-items:center; justify-content:center; gap:4px; flex-direction:column; }
.journal-tab img { border-radius:50%; object-fit:cover; border:2px solid #fff8eb; outline:1px solid var(--journal-ink); }
.journal-current { box-shadow:inset 4px 0 var(--journal-ink); }
.journal-current h3 { color:var(--journal-ink); }

.journal-entry[id^=journal-ryo-] { --member-ink:#345f81; }
.journal-entry[id^=journal-kita-] { --member-ink:#903742; }
.journal-entry[id^=journal-hitori-] { --member-ink:#873e5a; }
.journal-entry[id^=journal-nijika-] { --member-ink:#815325; }
.journal-bookmark { display:inline-flex; align-items:center; gap:5px; color:var(--journal-ink); font-weight:600; font-size:13px; }
@media(prefers-reduced-motion:no-preference) {
  :global(html[data-motion=normal] .journal-bookmark) { animation:journal-mark-in .12s ease-out; }
}
@keyframes journal-mark-in { from { opacity:.55; } }
.journal-bookmark::before { content:""; width:11px; height:16px; background:currentColor; clip-path:polygon(0 0,100% 0,100% 100%,50% 75%,0 100%); }
.journal-open { grid-column:4; }
.journal-tag { align-self:center; color:#fff8ed; background:var(--journal-ink); font-size:11px; margin:3px 0 0; padding:4px 9px 4px 8px; clip-path:polygon(0 0,100% 0,93% 50%,100% 100%,0 100%); }
.journal-entry-meta { color:#694f4c; font-size:11px; margin:0 0 2px; }
.journal-entry h3 { color:#43313c; font-size:clamp(17px,2.5vw,22px); margin:0; line-height:1.36; overflow-wrap:anywhere; }
.journal-entry h3 a { text-decoration:none; }
.journal-entry h3 a:hover { text-decoration:underline; text-underline-offset:4px; }
.journal-summary { margin:5px 0 0; font-size:13px; color:#654e51; }
.journal-open { font-size:13px; color:#6c3c55; min-height:44px; padding-inline:8px; text-decoration:none; white-space:nowrap; border-bottom:1px solid #a2737b; display:inline-flex; align-items:center; gap:4px; }
.journal-read-tag { margin-inline-start:7px; font-size:11px; color:#6f4157; }
.journal-has-read::after { content:""; position:absolute; top:0; right:0; width:20px; height:20px; background:linear-gradient(225deg,#cba990 49%,#e9d7bd 50%,#fff8e6 60%); pointer-events:none; }
.journal-empty { color:#634652; background:#fff9eb; padding:16px; border:1px solid #c9b6a1; }
.journal-actions button { min-height:44px; }
.journal-sheet .room-status { color:#59404b; min-height:24px; line-height:24px; }
.journal-copy { display:grid; place-items:center; transition:none; }
.journal-copy::before { content:'复制文章分享链接'; visibility:hidden; grid-area:1/1; }
.journal-copy span { grid-area:1/1; }
.journal-actions button:active { transition:none; box-shadow:inset 0 0 0 2px currentColor; }
.journal-actions .journal-copy[data-state=copied] { color:#fffaf0; background:#36584e; border-color:#36584e; }
@media(prefers-reduced-motion:no-preference) {
  :global(html[data-motion=normal] .journal-copy[data-state=copied] span) { animation:copy-in 140ms ease-out; }
}
@keyframes copy-in { from { opacity:.55; } to { opacity:1; } }
.journal-sheet>input { width:100%; }
.journal-song-insert { margin-top:1.35em; }
.journal-song-insert nav { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0 10px; }
.journal-song-insert nav a { display:inline-flex; align-items:center; min-height:44px; font-size:.88em; text-decoration:underline; }
.journal-song-label { display:grid; grid-template-columns:auto minmax(0,1fr); gap:.75em; align-items:center; padding:.7em .85em; border:1px solid #b5a199; border-inline-start:5px solid var(--song-color); background:#f7ecdb; color:#382d35; }
.journal-song-number { display:grid; place-items:center; min-inline-size:2.45em; min-block-size:2em; background:var(--song-color); color:#302333; font:750 1.08em var(--mono,monospace); }
.journal-song-label strong { font-size:1.05em; overflow-wrap:anywhere; }
.journal-song-label p { margin:.2em 0 0; font-size:.88em; line-height:1.5; }
.journal-song-insert + .journal-section-heading { margin-top:.72em; }
.journal-sheet [tabindex='-1']:focus-visible { outline:2px solid #914c71; outline-offset:4px; }
@media(max-width:760px) {
  .journal-filters { display:grid; grid-template-columns:1.2fr minmax(112px,1fr); }
  .journal-filters .room-field { margin:0; }
  .journal-entry { grid-template-columns:minmax(0,1fr) auto; gap:5px 8px; min-height:0; padding:12px 12px 5px; }
  .journal-tab { flex-direction:row; justify-content:start; gap:8px; flex-wrap:wrap; grid-column:1/-1; }
  .journal-tag { clip-path:none; margin:0; padding:2px 6px; font-size:12px; }
  .journal-entry-copy { grid-column:1/-1; }
  .journal-summary { font-size:14px; line-height:1.65; }
  .journal-open { grid-column:1; grid-row:3; justify-self:start; border:none; min-height:44px; padding-inline:0; }
  .journal-bookmark { grid-column:2; grid-row:3; }
  .journal-has-read::after { width:15px; height:15px; }
}
</style>

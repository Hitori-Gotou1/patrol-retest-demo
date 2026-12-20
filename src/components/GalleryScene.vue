<script setup>
import {motionPreference as createMotionQuery} from '../room/preferences.js';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import GalleryLightbox from './GalleryLightbox.vue';
import GalleryFlowIndex from './gallery/GalleryFlowIndex.vue';
import { useGalleryFavorites } from '../composables/useGalleryFavorites.js';
import {withAttribution} from '../data/galleryAttributions.js';
import { galleryImages } from '../data/gallery.js';
import { cloudConfigured, loadCloudGalleryPage, findCloudGalleryImage, galleryMetadataCacheKey } from '../services/galleryCloud.js';
import { createGalleryPager, clearGalleryMetadataCache } from '../services/galleryPager.js';

import { useSceneMotion } from '../composables/useSceneMotion.js';
import SceneAtmosphere from './motion/SceneAtmosphere.vue';
import SmoothFold from './motion/SmoothFold.vue';
import FluidPanel from './motion/FluidPanel.vue';

import { cloudServiceMessage } from '../services/cloudConnection.js';

import { filterGallery, galleryCharacters, maxBackupBytes, createFavoritesBackup, parseFavoritesBackup, mergeFavorites } from '../services/galleryDiscovery.js';
const pagedImages = ref([]);
const locatedImages = ref([]);
const remoteImages = computed(() => [...new Map([...locatedImages.value, ...pagedImages.value].map(item => [item.id, item])).values()]);
const cloudError = ref('');
const cloudLoading = ref(false);
const cloudHasMore = ref(cloudConfigured);
const cloudComplete = ref(!cloudConfigured);
const cloudUpdatedAt = ref(0);
const allImages = computed(() => [...new Map(
  [...remoteImages.value, ...galleryImages].map(item => [item.id, item])
).values()].map(withAttribution));
const creator=ref('all');
const creators=computed(()=>[...new Set(allImages.value.map(i=>i.creator).filter(Boolean))]);
const cloudPager = createGalleryPager({ fetchPage: loadCloudGalleryPage, cacheKey: galleryMetadataCacheKey, onChange: state => {
  if (!mounted) return;
  pagedImages.value = state.items;
  cloudLoading.value = state.loading;
  cloudHasMore.value = state.hasMore;
  cloudComplete.value = state.complete;
  cloudUpdatedAt.value = state.updatedAt;
  cloudError.value = state.error ? `云端收藏暂时无法继续读取，已加载的内容仍可浏览。${cloudServiceMessage(state.error)}` : '';
} });
const locating = new Map();
async function locateCloudImage(id) {
  if (!cloudConfigured) return null;
  if (locating.has(id)) return locating.get(id).promise;
  const controller = new AbortController();
  const promise = findCloudGalleryImage(id, controller.signal).then(item => { if (mounted && item) locatedImages.value = [...locatedImages.value.filter(entry => entry.id !== item.id), item]; return item; }).catch(error => {
    if (mounted && error.name !== 'AbortError') cloudError.value = `分享图片暂时无法定位。${cloudServiceMessage(error)}`;
    throw error;
  }).finally(() => locating.delete(id));
  locating.set(id, { controller, promise });
  return promise;
}
async function refreshCloud() {
  if (!cloudConfigured || cloudLoading.value) return;
  await cloudPager.refresh();
  if (hasFilters.value) await cloudPager.ensureComplete();
  retryLink();
}
async function retryCloud() {
  if (!cloudConfigured || cloudLoading.value) return;
  await cloudPager.loadMore();
  if (hasFilters.value) await cloudPager.ensureComplete();
  retryLink();
}
function reconnectCloud() { if (cloudError.value) retryCloud(); }
function invalidateCloud() { clearGalleryMetadataCache(galleryMetadataCacheKey); refreshCloud(); }
import '../styles/gallery-enhancements.css';
import '../styles/gallery-discovery.css';

const section = ref(null);
useSceneMotion(section);
const filtersOpen = ref(false), toolsOpen = ref(false);
const viewer = ref(null);
const dialogOpen = computed(() => viewer.value?.dialogOpen);
const bookmark = ref(null);
let entryTop;
function openImage(item, event) {
  entryTop = event.currentTarget.getBoundingClientRect().top;
  viewer.value?.openImage(item, event);
}
function retryLink() { viewer.value?.retryLink(); }
const activeFilter = ref('all');
const query = ref('');
const character = ref('all');
const favoritesOnly = ref(false);
const mode = ref('wall');
const paused = ref(false);
const reducedMotion = ref(false);
const inView = ref(false);
const pageVisible = ref(true);

const { favorites, status, toggleFavorite, saveFavorites, favoriteLabel } = useGalleryFavorites();

const wallPageSize = 9;
const wallLimit = ref(wallPageSize);
const filters = [{ id: 'all', label: '全部' }, { id: 'collection', label: '站主收藏' }, { id: 'illustration', label: '同人插画' }, { id: 'poster', label: '设计海报' }];
// This order also sets the priority for a single-condition rescue.
const fields = [
  { key: 'query', name: '关键词', model: query, empty: '', label: value => `“${value}”` },
  { key: 'character', name: '角色', model: character, empty: 'all',
    label: value => galleryCharacters.find(c => c.id === value)?.label || '未标注角色' },
  { key: 'creator', name: '画师', model: creator, empty: 'all',
    label: value => value === 'pending' ? '原作者待确认' : value },
  { key: 'category', name: '分类', model: activeFilter, empty: 'all',
    label: value => filters.find(f => f.id === value)?.label },
  { key: 'favoritesOnly', name: '我的收藏', model: favoritesOnly, empty: false, label: () => '我的收藏' }
];
const filterOptions = computed(() => Object.fromEntries(fields.map(({ key, model }) =>
  [key, key === 'query' ? model.value.trim() : model.value])));
const filterChips = computed(() => fields.filter(f => filterOptions.value[f.key] !== f.empty));
const hasFilters = computed(() => filterChips.value.length > 0);
const matches = options => filterGallery(allImages.value, options, favorites.value);
const images = computed(() => matches(filterOptions.value));
const complete = computed(() => cloudComplete.value && !cloudLoading.value && !cloudError.value);
const noResults = computed(() => complete.value && !images.value.length);
const suggestion = computed(() => {
  if (!noResults.value) return null;
  for (const field of filterChips.value) {
    const items = matches({ ...filterOptions.value, [field.key]: field.empty });
    if (items.length) return { field, count: items.length, samples: items.slice(0, 3) };
  }
  return null;
});
const resultCount = ref(null);
async function removeFilters(...conditions) {
  for (const field of conditions) field.model.value = field.empty;
  await nextTick();
  resultCount.value?.focus();
}
// Keep an undo slip only for the action that emptied this filtered view.
// A new search, view, import or another tab's edit retires it.
const removedId = ref('');
const undoSlip = ref(null);
const removedPrint = computed(() => removedId.value && !images.value.length
  ? allImages.value.find(item => item.id === removedId.value) : null);
watch([mode, filterOptions, favorites], () => { removedId.value = ''; }, { flush:'sync' });
function changeFavorite(item, event) {
  const last = favoritesOnly.value && images.value.length === 1 && images.value[0].id === item.id;
  toggleFavorite(item, event);
  if (last && !favorites.value.has(item.id)) removedId.value = item.id;
}
watch([undoSlip, dialogOpen], ([slip, open], [, wasOpen]) => {
  if (!slip || open) return;
  if (!wasOpen) slip.querySelector('.undo-favorite').focus({ preventScroll:true });
  const bounds = slip.getBoundingClientRect();
  const safe = (document.querySelector('.site-navigation-header')?.getBoundingClientRect().bottom || 0) + 24;
  if (bounds.top >= safe && bounds.bottom <= innerHeight - 12) return;
  const sectionTop = section.value.getBoundingClientRect().top;
  window.scrollBy({ top:bounds.bottom - sectionTop <= innerHeight - 12 ? sectionTop : bounds.top - safe, behavior:'instant' });
}, { flush:'post' });
async function restoreFavorite() {
  const item = removedPrint.value;
  if (!item || favorites.value.has(item.id)) return;
  toggleFavorite(item);
  await nextTick();
  if (mode.value === 'wall') focusCard(item.id);
  else section.value?.querySelector('.gallery-flow-view [data-preview-id]')?.focus();
}
const knownFavoriteCount = computed(() => allImages.value.filter(item => favorites.value.has(item.id)).length);
const visibleImages = computed(() => images.value.slice(0, wallLimit.value));
const positionOf = id => images.value.findIndex(item => item.id === id);
watch([mode, filterOptions], () => { bookmark.value = null; });
watch(images, () => {
  if (!bookmark.value) return;
  const index = positionOf(bookmark.value.id);
  if (index < 0) bookmark.value = null;
  else if (index >= wallLimit.value) wallLimit.value = Math.ceil((index+1)/wallPageSize)*wallPageSize;
});
function focusCard(id, top) {
  const grid = section.value?.querySelector('#gallery-grid');
  if (!grid || mode.value !== 'wall' || dialogOpen.value) return;
  const button = [...grid.querySelectorAll('.gallery-image-button')].find(el => el.dataset.photoId === id);
  const target = button || section.value.querySelector('#gallery-title');
  const safe = (document.querySelector('.site-navigation-header')?.getBoundingClientRect().bottom || 0) + 14;
  const rect = (button?.closest('article') || target).getBoundingClientRect();
  const strip = grid.querySelector('.wall-bookmark');
  const start = strip ? strip.getBoundingClientRect().top : rect.top;
  if (top != null || start < safe || rect.bottom > innerHeight) {
    window.scrollBy({ top:start - (top == null ? safe : Math.max(safe,top)), behavior:'instant' });
  }
  target.focus({ preventScroll:true });
}
async function resumeWall(origin, id) {
  if (mode.value !== 'wall') return;
  const start = origin.dataset.photoId;
  const index = positionOf(id);
  if (index < 0) {
    status.value = '刚看的作品已经不在当前筛选中。';
    bookmark.value = null;
    await nextTick();
    focusCard(start, entryTop);
    return;
  }
  bookmark.value = {id,start,top:entryTop};
  wallLimit.value = Math.max(wallLimit.value, Math.ceil((index+1)/wallPageSize)*wallPageSize);
  status.value = '刚刚看到「' + images.value[index].title + '」';
  await nextTick();
  if (bookmark.value?.id === id) focusCard(id);
}
async function backToEntry() {
  const {start,top} = bookmark.value;
  bookmark.value = null;
  await nextTick();
  focusCard(start,top);
}
const backupInput = ref(null);
const importing = ref(false);
const backupMessage = ref('');
const backupError = ref(false);
let importRevision = 0;

const readingResults = computed(() => cloudLoading.value || (hasFilters.value && !cloudComplete.value && !cloudError.value));
const flowDisplay = computed(previous => {
  const options = filterOptions.value;
  const favoritesFilter = options.favoritesOnly ? favorites.value : null;
  const matches = images.value;
  if (!readingResults.value) {
    return { options, favoritesFilter, layout: matches.length > 3 ? 'tracks' : 'exhibits', items: matches };
  }
  // Keep a settled display during a refresh. An unfinished search can expose its
  // loaded matches as links without repeatedly changing the artwork layout.
  if (previous?.options === options && previous.favoritesFilter === favoritesFilter && previous.layout !== 'pending') return previous;
  return { options, favoritesFilter, layout: 'pending', items: matches };
});
const showTracks = computed(() => flowDisplay.value.layout === 'tracks');
const showExhibits = computed(() => flowDisplay.value.layout === 'exhibits');
const flowing = computed(() => mode.value === 'flow' && showTracks.value && !paused.value && !reducedMotion.value && inView.value && pageVisible.value && !dialogOpen.value);
const rows = computed(() => [0, 1, 2].map(offset => {
  // 三行分担素材，只复制一组用于首尾衔接，避免每行重复加载整份收藏。
  const group = flowDisplay.value.items.filter((_, index) => index % 3 === offset);
  if (!group.length) return [];
  const length = Math.max(4, group.length);
  return Array.from({ length }, (_, index) => group[index % group.length]);
}));
const asset = path => path.startsWith('https://') ? path : `${import.meta.env.BASE_URL}${path}`;
const isSmallImage = item => Number.isFinite(item.width) && Number.isFinite(item.height) && Math.max(item.width, item.height) <= 300;
const imageStyle = item => isSmallImage(item) ? { '--gallery-image-width': `${item.width}px`, '--gallery-image-height': `${item.height}px` } : undefined;
const exhibitSource = item => asset(item.cloudManaged ? item.preview || item.thumbnail || item.src : item.src);
const exhibitCategory = item => filters.find(filter => filter.id === item.category)?.label || item.tag;
const frameMeasurements = ref({});
const framesWithoutCors = ref(new Set());

function retryFrameWithoutCors(item) {
  if (item.cloudManaged) framesWithoutCors.value.add(item.id);
}
function measureFrame(item, event) {
  const image = event.target;
  const source = item.thumbnail || item.src;
  if (!image.naturalWidth || !image.naturalHeight || frameMeasurements.value[item.id]?.source === source) return;
  let transparent = false;
  // The visible derivative can preserve alpha even when its extension is WebP.
  // Images on servers without canvas access still get a neutral backing.
  try {
    const sample = document.createElement('canvas');
    sample.width = sample.height = 32;
    const paint = sample.getContext('2d');
    paint.drawImage(image, 0, 0, sample.width, sample.height);
    const pixels = paint.getImageData(0, 0, sample.width, sample.height).data;
    transparent = pixels.some((value, index) => index % 4 === 3 && value < 240);
  } catch {
    transparent = /\.(png|svg|webp)(?:$|[?#])/i.test(source);
  }
  frameMeasurements.value[item.id] = { source, ratio: image.naturalWidth / image.naturalHeight, transparent };
}
function frameRatio(item) {
  if (item.width > 0 && item.height > 0) return item.width / item.height;
  const measured = frameMeasurements.value[item.id];
  return measured?.source === (item.thumbnail || item.src) ? measured.ratio : 1;
}
function frameShape(ratio) {
  if (ratio >= 1.48) return 'landscape';
  return ratio <= .83 ? 'portrait' : 'square';
}
const narrowWall = window.matchMedia('(max-width:22rem)');
const singleColumn = ref(narrowWall.matches);
function syncColumns() { singleColumn.value = narrowWall.matches; }
const wallCards = computed(() => {
  const cards = visibleImages.value.map((item, index) => {
    const ratio = frameRatio(item);
    return { item, index, ratio, shape: frameShape(ratio), full: false };
  });
  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    const next = cards[index + 1];
    if (card.shape === 'landscape' || !next || next.shape === 'landscape') card.full = true;
    else {
      if (!singleColumn.value) next.second = true;
      index += 1;
    }
  }
  if (bookmark.value) {
    const index = cards.findIndex(card => card.item.id === bookmark.value.id);
    if (index >= 0) {
      cards[index].marked = true;
      cards.splice(cards[index].second ? index-1 : index, 0, { marker:true, item:{id:'wall-marker'} });
    }
  }
  return cards;
});
function hasMat(item) {
  const measured = frameMeasurements.value[item.id];
  return measured?.source === (item.thumbnail || item.src) && measured.transparent;
}
// Reserve identical widths in both halves of the loop before lazy images arrive.
function flowRatio(item) {
  const { width, height } = item.vectorViewBox || item;
  return width && height ? width / height : frameMeasurements.value[item.id]?.ratio || 16 / 9;
}
const flowDuration = (length, index) => `${([47, 57, 39][index] * length / 3).toFixed(1)}s`;
let observer;
let motionQuery;
let filterTimer;
let mounted = false;

watch([activeFilter, query, character, creator, favoritesOnly], () => {
  wallLimit.value = wallPageSize;
  status.value = complete.value ? `找到 ${images.value.length} 张` : '筛选会检索全部云端收藏，读取完成前结果可能继续增加。';
  clearTimeout(filterTimer);
  if (cloudConfigured && hasFilters.value && !cloudComplete.value) filterTimer = setTimeout(() => cloudPager.ensureComplete(), 180);
});

watch(flowDisplay, async () => {
  if (mode.value !== 'flow') return;
  const entry = document.activeElement;
  const id = entry?.dataset.previewId;
  if (!id || !section.value?.contains(entry)) return;
  await nextTick();
  if (document.activeElement === document.body) {
    section.value?.querySelector(`.gallery-flow-view [data-preview-id="${id}"]`)?.focus({ preventScroll: true });
  }
});

function setFilter(id) {
  activeFilter.value = id;
}
function openExhibitArt(item) {
  section.value?.querySelector(`.gallery-exhibit [data-preview-id="${item.id}"]`)?.click();
}
async function loadMore() {
  const firstNewIndex = visibleImages.value.length;
  if (visibleImages.value.length + wallPageSize > images.value.length && cloudHasMore.value) await cloudPager.loadMore();
  wallLimit.value += wallPageSize;
  status.value = `已展示 ${visibleImages.value.length} / ${images.value.length} 张`;
  await nextTick();
  // 加载按钮被新增照片向下推移时，将键盘焦点交给第一张新照片。
  if (mounted) section.value?.querySelectorAll('#gallery-grid .gallery-image-button')[firstNewIndex]?.focus({ preventScroll: true });
}
function exportFavorites() {
  backupError.value = false;
  try {
    const blob = new Blob([createFavoritesBackup(favorites.value)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hitori-room-favorites-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    backupMessage.value = '收藏备份已生成，包含收藏编号，不包含图片文件。';
  } catch (error) { backupError.value = true; backupMessage.value = error.message; }
}
async function importFavorites(event) {
  const file = event.target.files?.[0];
  if (!file || importing.value) return;
  const revision = ++importRevision;
  importing.value = true;
  backupError.value = false;
  backupMessage.value = '';
  try {
    if (file.size > maxBackupBytes) throw new Error('收藏备份不能超过 1 MiB。');
    const incoming = parseFavoritesBackup(await file.text());
    if (!mounted || revision !== importRevision) return;
    const merged = mergeFavorites(favorites.value, incoming);
    const saved = saveFavorites(merged);
    backupMessage.value = `已合并 ${merged.size} 条收藏记录。${saved ? '' : '当前浏览器无法保存，刷新后可能丢失，请导出备份。'}`;
  } catch (error) {
    if (mounted && revision === importRevision) { backupError.value = true; backupMessage.value = error.message; }
  } finally {
    if (mounted && revision === importRevision) { importing.value = false; event.target.value = ''; }
  }
}
function syncMotion() { reducedMotion.value = motionQuery.matches; }
function syncVisibility() { pageVisible.value = document.visibilityState === 'visible'; }

onMounted(() => {
  mounted = true;
  narrowWall.addEventListener('change', syncColumns);
  if (cloudConfigured) cloudPager.start();
  window.addEventListener('online', reconnectCloud);
  window.addEventListener('hitori:gallery-changed', invalidateCloud);
  motionQuery = createMotionQuery();
  syncMotion();
  syncVisibility();
  motionQuery.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncVisibility);
  observer = new IntersectionObserver(([entry]) => { inView.value = entry.isIntersecting; }, { threshold: 0.05 });
  observer.observe(section.value);
});
onBeforeUnmount(() => {
  mounted = false;
  narrowWall.removeEventListener('change', syncColumns);
  importRevision++;
  cloudPager.dispose();
  clearTimeout(filterTimer);
  for (const request of locating.values()) request.controller.abort();
  observer?.disconnect();
  motionQuery?.removeEventListener('change', syncMotion);
  document.removeEventListener('visibilitychange', syncVisibility);

  window.removeEventListener('online', reconnectCloud);
  window.removeEventListener('hitori:gallery-changed', invalidateCloud);
});
</script>

<template>
  <section id="gallery" ref="section" class="gallery-section scene" data-scene-name="心动收藏" aria-labelledby="gallery-title"
    :data-gallery-loading="cloudLoading ? '' : undefined">
    <SceneAtmosphere kind="gallery" />
    <div class="scene-inner">
      <div class="section-label"><span>04 / 把喜欢贴在墙上</span><span>把喜欢，认真收藏。</span></div>
      <div class="section-heading" data-arrive="0">
        <div><h2 id="gallery-title" tabindex="-1">心动，有迹可循<span class="pink-period">.</span></h2><p>像收集票根一样，收集每一次舍不得划走的瞬间。</p></div>
        <div class="filters" role="group" aria-label="筛选收藏">
          <button v-for="filter in filters" :key="filter.id" type="button" class="filter" :class="{ active: activeFilter === filter.id }" :data-filter="filter.id" :aria-pressed="activeFilter === filter.id" @click="setFilter(filter.id)">{{ filter.label }}<span v-if="filter.id === 'all'">{{ String(allImages.length).padStart(2, '0') }}</span></button>
        </div>
      </div>
      <div class="gallery-discovery" role="search" aria-label="查找收藏图片">
        <label class="gallery-search-field" for="gallery-search"><span>找一份心动</span><input id="gallery-search" v-model="query" type="search" maxlength="200" placeholder="搜索标题、描述或作者 / 来源"></label>
        <button type="button" class="gallery-favorites-only" :aria-pressed="favoritesOnly" @click="favoritesOnly = !favoritesOnly">♥ 我的收藏 <span>{{ knownFavoriteCount }}</span></button>
        <button type="button" class="gallery-filter-toggle" :aria-expanded="filtersOpen" aria-controls="gallery-advanced" @click="filtersOpen=!filtersOpen">筛选 <span v-if="character!=='all'||creator!=='all'" class="filter-dot" aria-label="已启用高级筛选">●</span><span aria-hidden="true">{{filtersOpen?'−':'＋'}}</span></button>
      </div>
      <SmoothFold id="gallery-advanced" :open="filtersOpen"><div class="gallery-advanced-fields">        <label class="gallery-character-field" for="gallery-character"><span>角色</span><select id="gallery-character" v-model="character" aria-describedby="gallery-character-hint"><option value="all">全部角色</option><option v-for="member in galleryCharacters" :key="member.id" :value="member.id">{{ member.label }}</option><option value="unmarked">未标注角色</option></select></label>
        <label class="gallery-character-field" for="gallery-creator"><span>画师 / 来源</span><select id="gallery-creator" v-model="creator"><option value="all">全部画师与来源</option><option v-for="name in creators" :key="name" :value="name">{{name}}</option><option value="pending">原作者待确认</option></select></label>
<p id="gallery-character-hint" class="gallery-character-hint">优先使用站主标注的角色；旧图片沿用标题和画面描述识别。</p></div></SmoothFold>
      <div v-if="hasFilters" class="gallery-filter-chips" aria-label="已启用的筛选">
        <button v-for="field in filterChips" :key="field.key" type="button" class="filter-chip"
          :aria-label="`移除${field.name} ${field.label(filterOptions[field.key])}`" @click="removeFilters(field)">
          <span>{{ field.label(filterOptions[field.key]) }}</span><b aria-hidden="true">×</b>
        </button>
        <button v-if="filterChips.length > 1" type="button" class="gallery-reset-filters" @click="removeFilters(...fields)">清除全部 ×</button>
      </div>
      <div v-if="removedPrint" ref="undoSlip" class="undo-slip">
        <div class="undo-photo"><img :src="asset(removedPrint.thumbnail || removedPrint.src)" alt=""></div>
        <div class="undo-caption" role="status">
          刚从「我的收藏」移出
          <strong>{{ removedPrint.title }}</strong>
        </div>
        <div class="undo-options">
          <button type="button" class="undo-favorite" @click="restoreFavorite"><span aria-hidden="true">↶</span> 撤销移除</button>
          <button type="button" class="leave-favorites" @click="removeFilters(fields.find(field => field.key === 'favoritesOnly'))">看其他作品 →</button>
        </div>
      </div>
      <div v-else-if="suggestion" class="gallery-empty gallery-suggestion">
        <div class="sample-prints" aria-hidden="true">
          <img v-for="item in suggestion.samples" :key="item.id" :data-photo-id="item.id"
            :src="asset(item.thumbnail || item.src)" alt="">
        </div>
        <span>没有符合全部条件的图片</span>
        <button type="button" @click="removeFilters(suggestion.field)">
          移除{{ suggestion.field.name }}，查看 {{ suggestion.count }} 张
        </button>
      </div>
      <p v-else-if="noResults" class="gallery-empty">{{ hasFilters ? '没有符合当前条件的图片，试试调整搜索或筛选。' : '这一页还在等待新的心动。' }}</p>
      <div class="gallery-discovery-tools">
        <span class="gallery-result-count" ref="resultCount" tabindex="-1" aria-live="polite">{{ complete ? `找到 ${images.length} / ${allImages.length} 张` : `已读取 ${allImages.length} 张，当前符合 ${images.length} 张` }}</span><span v-if="hasFilters && !complete" class="gallery-search-coverage" role="status">{{ cloudError ? '全部收藏尚未检索完，请重试读取。' : '正在检索全部云端收藏，结果会继续补充…' }}</span>
      </div>
      <div class="gallery-view-bar">
        <div class="gallery-view-switch" role="group" aria-label="相册展示方式">
          <button type="button" :aria-pressed="mode === 'wall'" @click="mode = 'wall'"><span aria-hidden="true">▤</span> 收藏墙</button>
          <button type="button" :aria-pressed="mode === 'flow'" @click="mode = 'flow'"><span aria-hidden="true">≋</span> 流动视图</button>
        </div>
        <button v-if="mode === 'flow' && showTracks" type="button" class="gallery-motion-toggle" :disabled="reducedMotion" :aria-pressed="paused || reducedMotion" @click="paused = !paused">{{ reducedMotion ? '已减少动态效果' : paused ? '继续流动 ▶' : '暂停流动 Ⅱ' }}</button>
        <button type="button" class="gallery-tools-toggle" :aria-expanded="toolsOpen" aria-controls="gallery-tools" @click="toolsOpen=!toolsOpen">备份与工具 {{toolsOpen?'−':'＋'}}</button>
      </div>
      <p v-if="cloudLoading || cloudError" class="gallery-cloud-status" :class="{'has-error':cloudError,'gallery-cloud-notice':cloudError}" role="status">{{cloudError || '正在补齐云端收藏，已载入的图片可继续翻阅…'}}<button v-if="cloudError" type="button" :disabled="cloudLoading" @click="retryCloud">重试读取</button></p>
      <SmoothFold id="gallery-tools" :open="toolsOpen"><div class="gallery-tools-panel">        <details class="gallery-backup">
          <summary>收藏备份</summary>
          <div class="gallery-backup-panel" :aria-busy="importing">
            <p>备份收藏编号，换设备后可导入。导入会与本机记录合并，保留已有收藏；图片文件不包含在备份中。</p>
            <div><button type="button" @click="exportFavorites">导出收藏</button><button type="button" :disabled="importing" @click="backupInput.click()">{{ importing ? '正在导入…' : '导入收藏' }}</button></div>
            <input ref="backupInput" type="file" accept=".json,application/json" hidden aria-label="选择收藏备份文件" @change="importFavorites">
            <p v-if="backupMessage" class="gallery-backup-message" :role="backupError ? 'alert' : 'status'">{{ backupMessage }}</p>
          </div>
        </details>      <div v-if="cloudConfigured" class="gallery-cloud-controls"><span>{{ cloudComplete ? '云端收藏已全部读取' : `云端已读取 ${remoteImages.length} 张 · 可继续翻阅` }}</span><button type="button" :disabled="cloudLoading" @click="refreshCloud">刷新云端收藏</button><span v-if="cloudUpdatedAt">本次数据缓存在页面间保留 5 分钟</span></div>
<RouterLink to="/manage-gallery" class="gallery-upload-link">站主上传与管理 ↗</RouterLink></div></SmoothFold>
      <p v-if="viewer?.linkNotice" class="gallery-link-notice" role="status">{{ viewer.linkNotice }} <button type="button" @click="viewer.clearLink">清除图片定位</button></p>
      <FluidPanel :instant="!!bookmark || !inView"><Transition name="gallery-mode"><div v-if="mode === 'wall'" key="wall" class="gallery-wall-panel" data-arrive="1"><TransitionGroup tag="div" :css="!bookmark" name="photo-card" id="gallery-grid" class="gallery-grid">
        <template v-for="{ item, index, ratio, shape, full, marker, marked } in wallCards" :key="item.id">
          <div v-if="marker" class="wall-bookmark">
            <strong>刚刚看到　{{ positionOf(bookmark.id)+1 }} / {{ images.length }}</strong>
            <button v-if="positionOf(bookmark.start) >= 0" type="button" @click="backToEntry">回到第 {{ positionOf(bookmark.start)+1 }} 幅 ↑</button>
          </div>
          <article v-else class="gallery-card" :class="{'is-resume':marked}" :data-category="item.category"
            :data-frame="shape" :data-full-row="full" :data-mat="hasMat(item)" :style="{ '--frame-ratio': ratio }">
            <div class="gallery-mount">
              <button type="button" class="gallery-image-button" :data-photo-id="item.id" :aria-label="`放大图片：${item.title}`" @click="openImage(item, $event)">
                <img :src="asset(item.thumbnail || item.src)" :alt="item.alt" :class="{ 'is-small-image': isSmallImage(item) }"
                  :crossorigin="item.cloudManaged && !framesWithoutCors.has(item.id) ? 'anonymous' : undefined"
                  :style="imageStyle(item)" loading="lazy" decoding="async" :width="item.width || 600" :height="item.height || 620"
                  @load="measureFrame(item, $event)" @error="retryFrameWithoutCors(item)">
              </button>
            </div>
            <div class="gallery-card-caption">
              <div>
                <span v-if="full && shape !== 'landscape'" class="print-number">NO. {{ String(index+1).padStart(2,'0') }}　/　{{ images.length }}</span>
                <h3>{{ item.title }}</h3>
                <p v-if="full && shape !== 'landscape' && item.alt && item.alt !== item.title" class="print-detail">{{ item.alt }}</p>
                <small>{{ item.creator || item.credit || item.subtitle }}</small>
              </div>
              <button type="button" class="favorite" :aria-label="favoriteLabel(item)" :aria-pressed="favorites.has(item.id)" @click="changeFavorite(item, $event)">{{ favorites.has(item.id) ? '♥' : '♡' }}</button>
            </div>
          </article>
        </template>
      </TransitionGroup></div>
      <div v-else key="flow" class="gallery-flow-view" :data-playing="flowing">
        <div v-if="showTracks" class="gallery-flow-wall" aria-hidden="true">
          <div v-for="(row, rowIndex) in rows" :key="`${activeFilter}-${rowIndex}`" class="gallery-flow-row" :class="{ 'is-reversed': rowIndex % 2 }" :style="{ '--flow-duration': flowDuration(row.length, rowIndex), '--slots': row.length }">
            <div class="gallery-flow-track">
              <div v-for="copy in 2" :key="copy" class="gallery-flow-group">
                <button v-for="(item, index) in row" :key="`${copy}-${item.id}-${index}`" type="button" tabindex="-1" class="gallery-flow-photo"
                  :style="{ '--print-ratio': flowRatio(item) }" :data-photo-id="item.id" :data-category="item.category" @click="openImage(item, $event)">
                  <img :src="asset(item.thumbnail || item.src)" :class="{ 'is-small-image': isSmallImage(item) }" :style="imageStyle(item)" alt="" loading="lazy" decoding="async" :width="item.width || item.vectorViewBox?.width" :height="item.height || item.vectorViewBox?.height">
                  <span>{{ item.title }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
        <GalleryFlowIndex v-if="!showExhibits && flowDisplay.items.length" :items="flowDisplay.items" @open="openImage">
          <template #thumbnail="{ item }">
            <img :src="asset(item.thumbnail || item.src)" alt="" loading="lazy" decoding="async">
          </template>
        </GalleryFlowIndex>
        <div v-else-if="showExhibits && flowDisplay.items.length" class="gallery-exhibits"
          :data-single="flowDisplay.items.length === 1" role="group" aria-label="选择作品预览">
          <div v-for="item in flowDisplay.items" :key="item.id" class="gallery-exhibit">
            <div class="gallery-exhibit-mount" @click="openExhibitArt(item)">
              <img :src="exhibitSource(item)" alt="" decoding="async"
                :width="item.width || item.vectorViewBox?.width" :height="item.height || item.vectorViewBox?.height"
                :class="{ 'is-small-image': isSmallImage(item) }" :style="imageStyle(item)">
            </div>
            <div class="gallery-exhibit-caption">
              <span class="gallery-exhibit-category">{{ exhibitCategory(item) }}</span>
              <h3>{{ item.title }}</h3>
              <p v-if="item.alt && item.alt !== item.title">{{ item.alt }}</p>
              <button type="button" class="gallery-exhibit-open" :data-preview-id="item.id"
                :aria-label="`打开作品：${item.title}`" @click="openImage(item, $event)">
                打开作品 <span aria-hidden="true">↗</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      </Transition></FluidPanel>
      <div v-if="mode === 'wall' && images.length" class="gallery-pagination">
        <span>已展示 {{ visibleImages.length }} / {{ images.length }} 张</span>
        <button v-if="visibleImages.length < images.length || cloudHasMore" type="button" class="gallery-load-more" :disabled="cloudLoading" @click="loadMore">{{ cloudLoading ? '正在读取…' : visibleImages.length < images.length ? `再翻 ${Math.min(wallPageSize, images.length - visibleImages.length)} 张` : '读取更多云端收藏' }} <span aria-hidden="true">↓</span></button><span v-else>已经翻到最后一张</span>
      </div>
      <div v-if="mode === 'flow' && cloudHasMore" class="gallery-pagination"><button type="button" class="gallery-load-more" :disabled="cloudLoading" @click="cloudPager.loadMore()">{{ cloudLoading ? '正在读取…' : '继续读取云端收藏' }}</button></div>
      <RouterLink to="/manage-gallery" class="gallery-manage-link">站主管理收藏 ↗</RouterLink>
      <p class="gallery-note"><span aria-hidden="true">↗</span> 点击图片放大 · 左右滑动预览 · 收藏留在这台设备 <span id="gallery-status" role="status" aria-live="polite">{{ status }}</span></p>
      <div v-if="mode === 'wall'" class="gallery-stamp" aria-hidden="true">KEEP<br>THE FEELING.</div>
    </div>
    <GalleryLightbox ref="viewer" :section="section" :all-images="allImages" :images="images"
      :loading="cloudLoading" :find-image="locateCloudImage" :favorites="favorites"
      :favorite-label="favoriteLabel" @resume="resumeWall" @favorite="changeFavorite" />
  </section>
</template>

<style scoped>
.gallery-filter-chips button.filter-chip {
  display: inline-flex; align-items: center; gap: .55em; max-width: 100%;
  padding: .4em .7em; background: #f4e4e1; border: 1px solid #b58a99;
  font-size: .8rem; text-decoration: none; color: #5b364d;
}
.filter-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.filter-chip b { font-size: 1rem; }
.gallery-filter-chips button.filter-chip:hover { background: #ffcedc; }
.gallery-result-count:focus-visible { outline: 2px solid var(--room-berry); outline-offset: 3px; }
.undo-slip {
  display:grid; grid-template-columns:auto minmax(0,1fr) auto; align-items:center; gap:1.5rem;
  margin:.75rem 0; padding:1rem 1.5rem;
  color:#57344a; background:repeating-linear-gradient(transparent 0 26px,#cfaaaf42 26px 27px), #fbe9df;
  border-block:1px solid #ca9fa8;
}
.undo-photo {
  position:relative; width:clamp(5rem, 23vw, 8rem);
  padding:5px 5px 12px; background:#fffcf6; box-shadow:0 2px 5px #65304635; transform:rotate(-4deg);
}
.undo-photo::before {
  content:''; position:absolute; width:48%; height:.9rem; left:26%; top:-.4rem;
  background:#ebce72bf; transform:rotate(7deg);
}
.undo-photo img { display:block; width:100%; aspect-ratio:1; object-fit:contain; background:#f5ece6; }
.undo-caption { font-size:.85rem; line-height:1.6; color:#804261; overflow-wrap:anywhere; }
.undo-caption strong {
  display:block; margin-top:.3em; color:#482f42;
  font:700 clamp(1rem,3vw,1.65rem)/1.4 var(--room-serif,serif);
}
.undo-options { display:flex; align-items:center; gap:.5rem; padding-left:1.4rem; border-left:1px dashed #bc8a94; }
.undo-options button { min-height:44px; padding:.4rem .8rem; border:0; font-size:.85rem; }
.undo-favorite { background:#793555; color:#fff; font-weight:700; }
.undo-favorite:hover { background:#54233d; }
.undo-favorite span { font:700 1.1rem var(--font); }
.leave-favorites { background:none; color:#653046; }
.leave-favorites:hover { text-decoration:underline; }
@media (max-width:760px) {
  .undo-slip { grid-template-columns:auto minmax(0,1fr); padding:1rem .9rem .65rem; gap:.85rem 1rem; }
  .undo-options {
    grid-column:1/-1; justify-content:space-between; padding:.55rem 0 0;
    border:0; border-top:1px dashed #bc8a94;
  }
  .undo-options button { flex:1; padding-inline:0; }
}
.gallery-section .gallery-suggestion {
  display: flex; align-items: center; gap: 1rem;
  margin: .5rem 0; padding: .65rem 1rem;
  color: #57344a; background: #f5e6df; border-block: 1px solid #cdacac; font-size: .9rem;
}
.sample-prints { display: flex; padding: 3px 0; }
.sample-prints img {
  width: clamp(37px, 9vw, 60px); aspect-ratio: 4/5; object-fit: cover;
  border: 3px solid white; border-bottom-width: 7px; background: white;
  box-shadow: 0 1px 4px #56304b42; transform: rotate(-6deg);
}
.sample-prints img + img { margin-left: -9px; transform: rotate(5deg); }
.sample-prints img:nth-child(3) { transform: rotate(-2deg); }
.gallery-suggestion button {
  margin-left: auto; min-height: 44px; padding: .55em .9em;
  color: white; background: #723455; border: none; font-weight: 700;
}
.gallery-suggestion button:hover { background: #54233d; }
@media (max-width: 760px) {
  .gallery-section .gallery-suggestion {
    display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 4px 10px;
    padding: .55rem; font-size: .8rem;
  }
  .sample-prints { grid-row: 1/3; }
  .gallery-suggestion button { width: 100%; padding-inline: .25rem; }
}

.gallery-grid {
  --narrow-art-height: clamp(11.5rem, 56vw, 28rem);
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(.9rem, 2.15vw, 1.85rem);
  padding: .45rem 3px 1.1rem;
  align-items: start;
}
.gallery-section .gallery-card {
  --frame-paper: #ece5db;
  --frame-padding: .45rem;
  grid-column: auto;
  justify-self: center;
  width: min(100%, calc(var(--frame-ratio) * var(--narrow-art-height) + 2 * var(--frame-padding) + 2px));
  min-width: 0;
  padding: 0;
  border: 1px solid var(--room-paper-edge);
  border-radius: 0;
  background: var(--room-paper);
  box-shadow: var(--room-paper-shadow);
  transform: none;
}
.gallery-section .gallery-card::before { display: none; }
.gallery-section .gallery-card[data-full-row="true"] { grid-column: 1 / -1; }
.gallery-section .gallery-card[data-frame="landscape"] { width: 100%; }
.gallery-section .gallery-card[data-mat="true"] { --frame-paper: #e6dfd5; --frame-padding: .7rem; }
.gallery-section .gallery-card .gallery-image-button {
  display: grid;
  place-items: center;
  width: 100%;
  min-height: 44px;
  height: auto;
  aspect-ratio: auto;
  padding: var(--frame-padding);
  border: 0;
  border-radius: 0;
  background: var(--frame-paper);
  box-shadow: none;
}
.gallery-section .gallery-card .gallery-image-button img {
  display: block;
  height: auto;
  max-width: 100%;
  aspect-ratio: var(--frame-ratio);
  object-position: center;
  object-fit: contain;
  background: transparent;
  transition: none;
}
.gallery-section .gallery-card .gallery-image-button:hover img { transform: none; }
.gallery-section .gallery-card .gallery-image-button:hover { background: #e1d7cb; }
.gallery-section .gallery-card-caption {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: .25rem;
  margin: 0;
  padding: .34rem .25rem .34rem .65rem;
  border-top: 1px solid var(--room-paper-edge);
  color: var(--room-ink);
}
.gallery-section .gallery-card h3 {
  font-size: calc(.9375rem * var(--reader-scale, 1));
  font-weight: 700;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.gallery-section .gallery-card small { font: .75rem/1.45 var(--font); color: var(--room-ink-muted); margin-top: .15rem; overflow-wrap: anywhere; }
.gallery-section .gallery-card .favorite { width: 44px; min-width: 44px; min-height: 44px; color: var(--room-ink-muted); }
.gallery-section .gallery-card .favorite[aria-pressed="true"] { color: var(--room-berry); }
.gallery-section .gallery-card :is(.favorite, .gallery-image-button):focus-visible { outline: 3px solid var(--room-berry); outline-offset: -3px; }
@media (max-width: 22rem) {
  .gallery-grid { grid-template-columns: minmax(0, 1fr); }
}

.wall-bookmark { grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0 6px;padding:0 8px;border-bottom:1px dashed #b88e80;color:var(--room-berry);font-size:13px;line-height:1.5 }
.wall-bookmark strong::before { content:'';display:inline-block;width:11px;height:19px;vertical-align:middle;background:currentColor;clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%);margin-right:6px }
.wall-bookmark button { color:inherit;min-height:44px;background:none;border:none;font-size:13px }
#gallery-grid article.is-resume { outline:2px solid var(--room-berry);outline-offset:1px }
@media (max-width:700px) {
  #gallery-grid .gallery-card-caption > div { display:contents }
  #gallery-grid .gallery-card-caption h3 { grid-column:1/-1;text-wrap:balance }
  .wall-bookmark { margin-bottom:-5px }
}
@media(prefers-reduced-motion:no-preference) {
  html[data-motion=normal] .wall-bookmark { animation:bookmark-arrive .14s ease-out }
}
@keyframes bookmark-arrive { from {opacity:0;transform:translateY(-3px)} }

.print-number,.print-detail { display:none; }
@media(min-width: 48rem) {
  #gallery-grid .gallery-card[data-full-row="true"]:not([data-frame="landscape"]) {
    display:grid;
    grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);
    align-items:center;
    width:min(100%,49rem);
    padding:clamp(10px,1.4vw,20px);
    gap:clamp(16px,3vw,40px);
  }
  .gallery-card[data-full-row="true"] .print-number {
    display:block; font: .85rem var(--mono); color:var(--room-berry);
    border-bottom:1px solid var(--room-paper-edge); padding-bottom:12px;
  }
  .gallery-card[data-full-row="true"] .print-detail {
    display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:4; overflow:hidden;
    font-size:1rem; line-height:1.7; color:var(--room-ink-muted); margin:0 0 18px; overflow-wrap:anywhere;
  }
  .gallery-card[data-full-row="true"]:not([data-frame="landscape"]) .gallery-card-caption {
    grid-template-columns:minmax(0,1fr); border:0; padding:0 .6rem 0 0; gap:1rem;
  }
  .gallery-card[data-full-row="true"]:not([data-frame="landscape"]) h3 {
    margin:16px 0 8px; font:700 1.6rem/1.4 var(--room-serif);
  }
  .gallery-card[data-full-row="true"]:not([data-frame="landscape"]) .favorite { border:1px solid var(--room-paper-edge); }
  .gallery-card[data-full-row="true"]:not([data-frame="landscape"]) .gallery-image-button img { max-height: min(46vh,30rem); }
}
@media(max-width: 47.99rem) {
  .gallery-section .section-label { margin-bottom:6px; }
  .gallery-section .section-heading { margin-bottom:10px; gap:10px; }
  .gallery-section .gallery-view-bar { margin:0 0 4px; }
  .gallery-section .gallery-discovery-tools { margin-bottom:2px; }
  .gallery-grid { --narrow-art-height:clamp(13rem,71vw,22rem); }
  #gallery-grid .gallery-card[data-full-row="true"]:not([data-frame="landscape"]) .gallery-card-caption > div { display:block; }
  #gallery-grid .gallery-card[data-full-row="true"]:not([data-frame="landscape"]) .gallery-card-caption h3 { margin:0; }
}
</style>

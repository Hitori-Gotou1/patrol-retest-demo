<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, toRefs, watch } from 'vue';
import { galleryImageLocation } from '../services/galleryDiscovery.js';
import { motionPreference } from '../room/preferences.js';
import { useLocalMotion } from '../composables/useLocalMotion.js';
import '../styles/gallery-discovery.css';
import { useRouter } from 'vue-router';
import { usePhotoMotion } from '../composables/usePhotoMotion.js';
import { useGalleryZoom } from '../composables/useGalleryZoom.js';
import { createProgressiveImage } from '../services/progressiveImage.js';
import { useGalleryPreview } from '../composables/useGalleryPreview.js';

const props = defineProps({
  album: Object, section: HTMLElement, allImages: Array, images: Array,
  loading: Boolean, findImage: Function, favorites: Set, favoriteLabel: Function
});
const emit = defineEmits(['favorite', 'resume']);
let lastShown = '';
const { section, allImages, images, loading } = toRefs(props);
const asset = path => path.startsWith('https://') ? path : `${import.meta.env.BASE_URL}${path}`;
let mounted = false;
const preference = motionPreference();
const reducedMotion = ref(preference.matches), pageVisible = ref(!document.hidden);
function syncMotion() { reducedMotion.value = preference.matches; }
function syncVisibility() { pageVisible.value = !document.hidden; }
const lightbox = ref(null);
const zoomSurface = ref(null);
const imageState = ref({ source: '', status: 'idle', unavailable: false });
const shareLink = ref('');
const shareInput = ref(null);
const shareMessage = ref('');
let shareRevision = 0;
const photoMotion = usePhotoMotion({ lightbox, section });
const { selectedImage, imageCounter, dialogOpen, previewImages, linkNotice, openImage, closeImage, stepImage, showImage, onDialogClose, clearLink, retryLink } = useGalleryPreview({ allImages, images, section, lightbox, loading, findImage: props.findImage, album: props.album, motion: photoMotion,
  restoreWall(origin) {
    if (!lastShown || origin.dataset.photoId === lastShown) return false;
    emit('resume', origin, lastShown);
    return true;
  }
});
const zoom = useGalleryZoom({ selectedImage, dialogOpen, surface: zoomSurface, stepImage, section, previewImages, reducedMotion, pageVisible, motion: photoMotion });
const { track, neighbors, hint } = zoom.swipe;
// Chromium can suppress the synthetic click immediately after a fast touch drag.
// Fit is idempotent. Keep click for keyboard and mouse, and handle a clean touch release.
let fitContact;
function startFit(event) {
  fitContact = event.isPrimary && event.pointerType === 'touch' ? event : null;
}
function finishFit(event) {
  const down = fitContact;
  fitContact = null;
  if (down?.pointerId === event.pointerId &&
      Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) < 9 &&
      event.currentTarget.contains(document.elementFromPoint(event.clientX,event.clientY))) zoom.fit();
}
const lightboxTags = computed(() => {
  const image = selectedImage.value;
  return image ? [...new Set([image.tag, ...(image.tags || [])].filter(Boolean))] : [];
});
const lightboxAttribution = computed(() => {
  const image = selectedImage.value;
  return image ? [...new Set([image.creator || '原作者待确认', image.method].filter(Boolean))].join(' · ') : '';
});
const router = useRouter();
const displayedId = ref('');
const displayedImage = ref(null);
const progressiveImage = createProgressiveImage({ onChange: state => { imageState.value = state; } });
function onImageEvent(event) {
  // A detached image can still finish after Escape or a fast page change.
  const image = event.currentTarget;
  const item = selectedImage.value;
  if (!item || image !== displayedImage.value || image.dataset.imageId !== item.id) return;
  const source = image.getAttribute('src');
  if (source !== imageState.value.source) return;
  if (event.type === 'error') {
    progressiveImage.displayError(source);
    return;
  }
  lastShown = displayedId.value = item.id;
  zoom.imageLoaded(event);
}
watch(selectedImage, item => {
  if (!item) lastShown = '';
  displayedId.value = '';
  if (item) progressiveImage.load(asset(item.preview || item.src || item.thumbnail), item.thumbnail ? asset(item.thumbnail) : undefined);
  else progressiveImage.clear();
}, { flush: 'sync' });
watch(selectedImage, () => { shareRevision++; shareLink.value = ''; shareMessage.value = ''; });
async function copyShareLink() {
  if (!selectedImage.value) return;
  const revision = ++shareRevision;
  const url = new URL(router.resolve(galleryImageLocation(selectedImage.value.id)).href, window.location.href).href;
  shareLink.value = url;
  try {
    if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
    await navigator.clipboard.writeText(url);
    if (mounted && revision === shareRevision) shareMessage.value = '分享链接已复制。';
  } catch {
    if (!mounted || revision !== shareRevision) return;
    shareMessage.value = '请选中下方链接复制，或在手机上长按复制。';
    await nextTick();
    shareInput.value?.focus();
    shareInput.value?.select();
  }
}
function dialogKeydown(event) {
  if (event.target.closest('input, textarea, select, [contenteditable="true"]') || event.ctrlKey || event.metaKey || event.altKey) return;
  if (zoom.panKeyboard(event)) return;
  if (event.key === '+' || event.key === '=') { event.preventDefault(); zoom.setZoom(zoom.scale.value * 1.4); return; }
  if (event.key === '-') { event.preventDefault(); zoom.setZoom(zoom.scale.value / 1.4); return; }
  if (event.key === '0') { event.preventDefault(); zoom.fit(); return; }
  if (event.key === '1') { event.preventDefault(); zoom.oneToOne(); return; }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    stepImage(event.key === 'ArrowLeft' ? -1 : 1);
  }
}
function dialogBackdrop(event) {
  if (event.target !== lightbox.value) return;
  const bounds = lightbox.value.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeImage();
}

const strip = ref(null);
const contactOpen = ref(false);
const stripOpen = computed(() => !!props.album || contactOpen.value);
// Jump within the existing preview. Keep the film's order and frame numbers intact.
const savedFrames = computed(() => contactOpen.value
  ? previewImages.value.flatMap((item, index) => props.favorites.has(item.id) ? [index] : [])
  : []);
const nextSaved = computed(() => {
  const current = previewImages.value.indexOf(selectedImage.value);
  const next = savedFrames.value.find(index => index > current) ?? savedFrames.value[0];
  return next === current ? undefined : next;
});
const tabs = useLocalMotion();
function selectLeaf(index) {
  const current = previewImages.value.indexOf(selectedImage.value);
  showImage(index, Math.sign(index - current));
}
watch([selectedImage, stripOpen], async ([item, open]) => {
  if (!item) contactOpen.value = false;
  if (!item || !open) { tabs.clear(); return; }
  await nextTick();
  const bar = strip.value;
  const active = bar?.querySelector('[aria-current]');
  if (!active || item !== selectedImage.value) return;
  // One tab stop for the entire wall. Arrow keys already use the dialog's stepImage.
  if (!props.album && bar.contains(document.activeElement)) active.focus({ preventScroll: true });
  const previous = bar.querySelector('.album-current');
  const before = previous?.getBoundingClientRect();
  previous?.classList.remove('album-current');
  active.classList.add('album-current');
  const rect = active.getBoundingClientRect(), bounds = bar.getBoundingClientRect();
  bar.scrollLeft += Math.min(0, rect.left - bounds.left) + Math.max(0, rect.right - bounds.right);
  bar.scrollTop += Math.min(0, rect.top - bounds.top) + Math.max(0, rect.bottom - bounds.bottom);
  tabs.clear();
  if (before && Math.abs(rect.x - before.x) < bounds.width && Math.abs(rect.y - before.y) < bounds.height) {
    tabs.play(active, [{ transform: `translate(${(before.x-rect.x)*.12}px, ${(before.y-rect.y)*.12}px)` }, { transform: 'none' }], 180);
  }
});
onMounted(() => {
  mounted = true;
  preference.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncVisibility);
});
onBeforeUnmount(() => {
  mounted = false;
  shareRevision++;
  progressiveImage.cancel();
  preference.removeEventListener('change', syncMotion);
  document.removeEventListener('visibilitychange', syncVisibility);
});
defineExpose({ openImage, dialogOpen, linkNotice, clearLink, retryLink, closeImage });
</script>
<template>
    <Teleport to="body">
      <dialog id="lightbox" ref="lightbox" class="lightbox gallery-lightbox" :class="{ 'album-lightbox': album }" aria-labelledby="lightbox-title" @close="onDialogClose" @cancel.prevent="closeImage" @keydown="dialogKeydown" @click="dialogBackdrop">
        <div v-if="selectedImage" class="lightbox-content" :class="{ 'is-fitted': zoom.fitted.value }" :style="{ '--art-ratio': zoom.imageRatio.value }">
          <div class="lightbox-toolbar">
            <div class="lightbox-context">
              <button v-if="album" class="album-back" type="button" @click="closeImage">← 回本册</button>
              <span>{{ album?.title || '心动收藏' }}</span>
              <span id="lightbox-count" aria-live="polite">{{ imageCounter }}</span>
            </div>
            <button v-if="savedFrames.length && previewImages.length > 1" type="button" class="jump-saved"
              :aria-label="`本组已收藏 ${savedFrames.length} 张，${nextSaved == null ? '仅此一张' : '下一张收藏，第 ' + (nextSaved+1) + ' 幅'}`"
              :aria-disabled="nextSaved == null" @click="nextSaved != null && selectLeaf(nextSaved)">
              <b aria-hidden="true">♥ {{ savedFrames.length }}</b>
              {{ nextSaved == null ? '仅此张' : '下张收藏' }}
            </button>
            <button v-if="!album && previewImages.length > 1" class="contact-toggle" type="button"
              :aria-expanded="contactOpen" @click="contactOpen = !contactOpen">
              <svg aria-hidden="true" viewBox="0 0 24 20" width="22" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M1 2h22v16H1zM1 6h22M1 14h22M8 6v8m8-8v8M3 4h2m3 0h2m3 0h2m3 0h2M3 16h2m3 0h2m3 0h2m3 0h2"/>
              </svg>{{ contactOpen ? '收起底片' : '选底片' }}
            </button>
            <button id="lightbox-close" type="button" class="icon-button" aria-label="关闭图片" autofocus @click="closeImage">×</button>
          </div>
          <div class="lightbox-view">
            <div class="lightbox-image-wrap">
              <div ref="zoomSurface" class="lightbox-zoom-surface" :class="{ 'is-zoomed': zoom.zoomed.value, 'is-dragging': zoom.dragging.value }" :style="{ touchAction: zoom.zoomed.value ? 'none' : 'pan-y' }" @dblclick="zoom.doubleClick" @pointerdown="zoom.pointerDown" @pointermove="zoom.pointerMove" @pointerup="zoom.pointerUp" @pointercancel="zoom.pointerCancel" @lostpointercapture="zoom.pointerCancel">
                <div ref="track" class="lightbox-track">
                  <div v-for="{side, item} in neighbors" :key="side + item.id" class="lightbox-neighbor" :class="{previous: side < 0}" aria-hidden="true">
                    <span>{{ item.title }}</span>
                    <img :src="asset(item.thumbnail || item.preview || item.src)" alt="" draggable="false" decoding="async" @error="$event.target.hidden = true">
                  </div>
                  <img v-show="!imageState.unavailable" id="lightbox-image" ref="displayedImage"
                    :key="selectedImage.id" :data-image-id="selectedImage.id" :src="imageState.source"
                    :data-state="imageState.status" :alt="selectedImage.alt" :style="zoom.imageTransform.value"
                    decoding="async" draggable="false" @load="onImageEvent" @error="onImageEvent">
                  <p v-if="imageState.unavailable || (displayedId !== selectedImage.id && imageState.status === 'loading')" class="lightbox-image-error" role="status">《{{ selectedImage.title }}》{{ imageState.status === 'error' ? '这张图片暂时没有加载成功，可以切换到下一张。' : '加载中' }}</p>
                </div>
                <span v-if="hint" class="lightbox-swipe-hint" aria-hidden="true">{{ hint }}</span>
              </div>
            </div>
            <nav v-if="stripOpen && previewImages.length > 1" ref="strip" class="album-strip"
              :class="{ 'contact-strip': !album }" :aria-label="album ? '本册作品' : '本组底片'">
              <button v-for="(item, index) in previewImages" :key="item.id" type="button"
                :tabindex="!album && item.id !== selectedImage.id ? -1 : undefined"
                :aria-current="item.id === selectedImage.id ? 'true' : undefined"
                :aria-label="`第 ${index + 1} 幅，${item.title}${!album && favorites.has(item.id) ? '，已收藏' : ''}`" @click="selectLeaf(index)">
                <img :src="asset(item.thumbnail || item.preview || item.src)" alt="" loading="lazy">
                {{ String(index + 1).padStart(2, '0') }}
                <svg v-if="!album && favorites.has(item.id)" class="saved-mark" aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M11 21C4 15 1 12 1 7 1 1 9 1 12 7 17-2 26 4 22 11Q20 15 11 21Z"/>
                  <path d="M6 7Q5 8 6 10" fill="none" stroke-linecap="round"/>
                </svg>
              </button>
            </nav>
            <div class="lightbox-navigation" role="group" aria-label="翻阅图片与适配">
              <button v-if="previewImages.length > 1" id="lightbox-prev" type="button" class="icon-button" aria-label="上一张" @click="stepImage(-1)">←</button>
              <div class="lightbox-fit-control">
                <span v-if="zoom.zoomed.value && zoom.viewport.value && !imageState.unavailable" class="lightbox-map" aria-hidden="true"
                  :style="{ aspectRatio: zoom.imageRatio.value }">
                  <img :src="imageState.source" alt="" draggable="false">
                  <i :style="zoom.viewport.value"></i>
                </span>
                <button type="button" class="lightbox-fit" @pointerdown="startFit" @pointerup="finishFit" @pointercancel="fitContact=null" @click="zoom.fit">适配屏幕</button>
                <output id="lightbox-zoom-level" :class="{ 'visually-hidden': zoom.scale.value === 1 }" aria-live="polite">{{ zoom.zoomLabel.value }}</output>
              </div>
              <button v-if="previewImages.length > 1" id="lightbox-next" type="button" class="icon-button" aria-label="下一张" @click="stepImage(1)">→</button>
            </div>
          </div>
          <div class="lightbox-bottom">
            <div class="lightbox-paper">
              <div class="lightbox-caption">
                <p class="lightbox-paper-count" aria-hidden="true">{{ imageCounter }}</p>
                <h3 id="lightbox-title">{{ selectedImage.title }}</h3>
                <p v-if="imageState.status === 'loading'" class="visually-hidden" role="status">正在加载高清图片…</p>
                <p v-if="imageState.status === 'fallback'" class="lightbox-preview-notice" role="status">高清图片暂时无法加载，正在显示预览图。</p>
              </div>
              <details class="lightbox-details lightbox-source-details">
                <summary>作品来源与信息</summary>
                <div class="lightbox-details-copy">
                  <p v-if="selectedImage.subtitle">{{ selectedImage.subtitle }}</p>
                  <ul v-if="lightboxTags.length" class="lightbox-tags" aria-label="作品标签">
                    <li v-for="tag in lightboxTags" :key="tag">{{ tag }}</li>
                  </ul>
                  <p id="lightbox-credit">{{ selectedImage.credit }}</p>
                  <p class="source-label">{{ lightboxAttribution }}</p>
                  <p v-if="selectedImage.note">{{ selectedImage.note }}</p>
                  <div class="source-links">
                    <a v-if="selectedImage.sourceUrl" :href="selectedImage.sourceUrl" target="_blank" rel="noopener noreferrer">原作发布页 ↗</a>
                    <a v-if="selectedImage.creatorUrl" :href="selectedImage.creatorUrl" target="_blank" rel="noopener noreferrer">画师主页 ↗</a>
                    <RouterLink to="/room/sources">查看来源档案 ↗</RouterLink>
                  </div>
                </div>
              </details>
            </div>
            <div class="lightbox-actions">
              <button type="button" class="lightbox-favorite" :aria-label="favoriteLabel(selectedImage)" :aria-pressed="favorites.has(selectedImage.id)" @click="$emit('favorite', selectedImage, $event)">{{ favorites.has(selectedImage.id) ? '♥ 已收藏' : '♡ 收藏这张' }}</button>
              <button type="button" class="lightbox-share" @click="copyShareLink">复制分享链接 ↗</button>
              <a v-if="selectedImage.originalSrc" class="lightbox-original" :href="asset(selectedImage.originalSrc)" target="_blank" rel="noopener noreferrer">查看原图 <span aria-hidden="true">↗</span></a>
            </div>
            <div v-if="shareLink" class="lightbox-share-field">
              <label for="gallery-share-link">图片分享链接</label>
              <input id="gallery-share-link" ref="shareInput" :value="shareLink" readonly @focus="$event.target.select()">
              <p role="status">{{ shareMessage }}</p>
            </div>
            <details class="lightbox-details lightbox-zoom-details">
              <summary>图片缩放与手势</summary>
              <div class="lightbox-details-copy">
                <div class="lightbox-zoom-controls" role="group" aria-label="图片缩放">
                  <button type="button" aria-label="缩小图片" :disabled="zoom.scale.value <= zoom.minScale.value" @click="zoom.setZoom(zoom.scale.value / 1.4)">−</button>
                  <button type="button" aria-label="放大图片" :disabled="zoom.scale.value >= zoom.maxScale.value" @click="zoom.setZoom(zoom.scale.value * 1.4)">＋</button>
                  <button type="button" @click="zoom.oneToOne">1:1 查看</button>
                </div>
                <p class="lightbox-gesture-hint">适配时左右滑动切图。双击放大或还原，放大后可拖动或用双指调整。键盘按 + / − 缩放，0 适配，Shift + 方向键移动。</p>
              </div>
            </details>
          </div>
        </div>
      </dialog>
    </Teleport>
</template>
<style>
.album-lightbox .lightbox-context { gap:8px; min-width:0; overflow-wrap:anywhere; }
.album-lightbox #lightbox-count { white-space:nowrap; padding-left:8px; }
.album-back { background:none; color:#ffd6df; border:none; min-height:44px; font:inherit; flex:none; cursor:pointer; }
.album-strip { display:flex; gap:6px; padding:5px; overflow:auto; min-width:0; overscroll-behavior:contain; }
.album-strip button { display:flex; gap:6px; align-items:center; padding:4px 8px; min-height:48px; color:#f4dccd; background:#362e3e; border:2px solid transparent; font: bold .85rem var(--mono); cursor:pointer; }
.album-strip img { width:48px; height:36px; object-fit:contain; }
.album-strip [aria-current] { background:#ffefd8; color:#482737; border-color:#d1949a; }
@media(min-width:980px) {
  .album-lightbox .lightbox-view:has(.album-strip) { display:grid; grid-template-columns:112px minmax(0,1fr); }
  .album-lightbox .album-strip { flex-direction:column; grid-area:1/1; height:0; min-height:100%; }
  .album-lightbox .lightbox-navigation { grid-column:1/-1; }
}

.contact-toggle {
  margin-left:auto; margin-right:8px; min-height:44px; padding:0 8px;
  display:inline-flex; align-items:center; gap:7px; font:inherit;
  color:#ffccdb; background:transparent; border:0;
}
.contact-toggle[aria-expanded=true] { color:#ffe0a0; }
.jump-saved {
  display:flex; align-items:center; justify-content:center; gap:.55em;
  min-height:44px; margin-left:auto; padding:0 .65em; background:#432837;
  border:1px solid #8b566d; font:inherit; color:#ffe1ea; white-space:nowrap;
}
.jump-saved b { color:#ffa8c2; padding-right:.55em; border-right:1px dashed #b88a9e; }
.jump-saved[aria-disabled=true] { cursor:default; background:none; border-color:transparent; }
.jump-saved[aria-disabled=false]:hover { background:#633950; }
.jump-saved + .contact-toggle { margin-left:8px; }
.saved-mark {
  position:absolute; bottom:1px; right:3px; width:19px; transform:rotate(10deg);
  fill:#d32860; stroke:#fff1e3; stroke-width:1.8px;
}
.contact-strip {
  width:min(100%, 54rem); margin:auto; padding:9px 4px;
  --perforations: repeating-linear-gradient(90deg,#7a6572 0 6px,transparent 6px 13px);
  background:var(--perforations) left top 2px / 100% 3px no-repeat,
    var(--perforations) left bottom 2px / 100% 3px no-repeat, #130f16;
  scrollbar-width:thin; scrollbar-color:#ab8496 #17121b;
}
.contact-strip button {
  position:relative; display:grid; height:60px; flex:0 0 70px; padding:3px;
  border:1px solid #604d60; color:#fff1d4; background:#28212b;
  font:600 .66rem var(--mono); text-align:center;
}
.contact-strip img { width:62px; height:38px; }
.contact-strip [aria-current] { border-color:#ffb9d0; background:#ffb9d0; color:#351426; }
.contact-strip button:focus-visible { outline:2px solid #ffdf88; outline-offset:1px; }
.lightbox-view:has(.contact-strip) { min-width:0; }
@media (max-width:640px) {
  .contact-toggle { margin-right:2px; padding:0 4px; gap:4px; font-size:.78rem; }
  .jump-saved { padding-inline:.4em; font-size:.75rem; gap:.35em; }
  .jump-saved b { padding-right:.35em; }
  .jump-saved + .contact-toggle { margin-left:2px; }
  .gallery-lightbox:not(.album-lightbox) .lightbox-image-wrap { --view-inset:6px; }
  .gallery-lightbox:not(.album-lightbox) .lightbox-context { gap:6px; }
}
@media (max-width:24rem) {
  .lightbox-toolbar:has(.jump-saved) .lightbox-context span:first-child,
  .jump-saved + .contact-toggle svg { display:none; }
  .lightbox-toolbar:has(.jump-saved) #lightbox-count { border:0; padding:0; }
}
</style>

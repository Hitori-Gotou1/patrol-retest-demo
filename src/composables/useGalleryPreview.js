import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { galleryRouteImage } from '../services/galleryDiscovery.js';

export function useGalleryPreview({ allImages, images, section, lightbox, loading, findImage, album, motion, restoreWall }) {
  const route = useRoute();
  const router = useRouter();
  const selectedId = ref('');
  const pool = ref([]);
  const dialogOpen = ref(false);
  const linkNotice = ref('');
  const previewImages = computed(() => {
    if (album) return images.value;
    const entries = new Map(allImages.value.map(item => [item.id, item]));
    return pool.value.map(id => entries.get(id)).filter(Boolean);
  });
  const selectedIndex = computed(() => previewImages.value.findIndex(item => item.id === selectedId.value));
  const selectedImage = computed(() => previewImages.value[selectedIndex.value]);
  const imageCounter = computed(() => `${String(selectedIndex.value + 1).padStart(2, '0')} / ${String(previewImages.value.length).padStart(2, '0')}`);
  let mounted = false;
  let revision = 0;
  let returnFocus;
  let trigger;
  let originalOverflow = '';
  let closing = false;
  let previousRouteId;
  let lookupId = null;
  let hiding = false;
  let gestureTarget, requestedId;
  let entryScroll, openedAt;
  const albumEntry = () => album && window.history.state?.hitoriAlbum === album.id;
  function restoreLeaf(id) {
    const button = [...(section.value?.querySelectorAll('[data-photo-id]') || [])].find(el => el.dataset.photoId === id);
    if (!button) return;
    if (entryScroll != null) window.scrollTo({ top: entryScroll, behavior: 'instant' });
    button.focus({ preventScroll: true });
    const rect = button.getBoundingClientRect();
    if (id !== openedAt || entryScroll == null || rect.bottom < 0 || rect.top > innerHeight) {
      button.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }
  const lookedUp = new Set();

  function releaseDialog() {
    if (lightbox.value?.open) return;
    revision++;
    gestureTarget = requestedId = null;
    motion?.reset();
    const last = selectedId.value;
    if (!dialogOpen.value) { selectedId.value = ''; return; }
    dialogOpen.value = false;
    document.body.style.overflow = originalOverflow;
    const origin = returnFocus?.closest('#gallery-grid .gallery-image-button');
    const returning = mounted && !album && origin && restoreWall?.(origin);
    selectedId.value = '';
    if (mounted && album) { restoreLeaf(last); return; }
    if (returning) return;
    const originId = returnFocus?.dataset.photoId || returnFocus?.dataset.previewId;
    const stillInResults = !originId || images.value.some(item => item.id === originId);
    const validFocus = returnFocus?.isConnected && stillInResults && !returnFocus.closest('.photo-card-leave-active');
    if (mounted) {
      const replacement = !validFocus && originId && stillInResults
        ? section.value?.querySelector(`[data-preview-id="${originId}"]`) : null;
      (validFocus ? returnFocus : replacement || section.value?.querySelector('h2'))?.focus({ preventScroll: true });
    }
  }

  async function hideDialog() {
    if (hiding) return;
    hiding = true;
    const request = revision;
    if (mounted && lightbox.value?.open) await motion?.close(selectedId.value);
    hiding = false;
    if (mounted && request !== revision && route.query.image != null) return;
    lightbox.value?.close();
    releaseDialog();
  }

  async function syncRoute() {
    if (!mounted) return;
    const request = ++revision;
    const raw = route.query.image;
    const id = galleryRouteImage(raw);
    if (raw !== previousRouteId) { closing = false; previousRouteId = raw; }
    if (closing) return;
    linkNotice.value = '';
    if (id && !allImages.value.some(item => item.id === id) && findImage && id.startsWith('cloud-') && !lookedUp.has(id) && lookupId !== id) {
      lookupId = id;
      linkNotice.value = '正在查找分享的图片…';
      try { await findImage(id); }
      catch { /* Keep the regular gallery usable; the loader exposes recovery. */ }
      finally {
        lookedUp.add(id);
        if (lookupId === id) lookupId = null;
        if (mounted && galleryRouteImage(route.query.image) === id) nextTick(syncRoute);
      }
      if (!mounted || request !== revision) return;
    }
    if (!id || !allImages.value.some(item => item.id === id)) {
      hideDialog();
      if (album) {
        if (raw != null) linkNotice.value = loading.value ? '正在读取本册作品…' : '本册中找不到这张画，可能已被移除。';
        return;
      }
      if (raw != null) linkNotice.value = id && (loading.value || lookupId === id) ? '正在查找分享的图片…' : '这张分享的图片暂时无法找到，仍可浏览其他收藏。';
      return;
    }
    if (!album && !pool.value.includes(id)) pool.value = allImages.value.map(item => item.id);
    const changing = dialogOpen.value && selectedId.value !== id;
    selectedId.value = id;
    if (requestedId === id) requestedId = null;
    if (changing && id !== gestureTarget) motion?.changed();
    if (changing) gestureTarget = null;
    await nextTick();
    if (!mounted || request !== revision || !lightbox.value || !selectedImage.value || dialogOpen.value) return;
    const fromButton = trigger?.id === id;
    returnFocus = fromButton ? trigger.element : section.value?.querySelector('h2');
    trigger = undefined;
    if (album) {
      entryScroll = albumEntry() ? window.history.state.albumScroll : null;
      openedAt = albumEntry() ? window.history.state.albumStart : null;
    } else window.scrollTo({ top: fromButton ? window.scrollY : section.value.getBoundingClientRect().top + window.scrollY, behavior: 'instant' });
    originalOverflow = document.body.style.overflow;
    lightbox.value.showModal();
    dialogOpen.value = true;
    document.body.style.overflow = 'hidden';
    motion?.open(selectedImage.value);
  }

  function retryLink() { const id = galleryRouteImage(route.query.image); if (id) lookedUp.delete(id); return syncRoute(); }

  function navigate(location, replace = false) {
    return router[replace ? 'replace' : 'push'](location).catch(() => { linkNotice.value = '暂时无法打开这张图片，请重试。'; });
  }

  function openImage(item, event) {
    const element = event?.currentTarget || document.activeElement;
    motion?.capture(item.id, element);
    trigger = { id: item.id, element: element?.closest('[aria-hidden="true"]')
      ? section.value?.querySelector(`[data-preview-id="${item.id}"]`) : element };
    if (album) return navigate({ path: route.path, query: { ...route.query, image: item.id },
      state: { hitoriAlbum: album.id, albumScroll: window.scrollY, albumStart: item.id } });
    pool.value = images.value.map(image => image.id);
    return navigate({ path: '/', query: { ...route.query, image: item.id }, hash: route.hash || '#gallery', state: { hitoriGalleryPreview: true } });
  }

  function clearLink() {
    const query = { ...route.query };
    delete query.image;
    if (album) return navigate({ path: route.path, query, state: { hitoriAlbum: null } }, true);
    return navigate({ path: '/', query, hash: '#gallery', state: { hitoriGalleryPreview: false } }, true);
  }

  function closeImage() {
    if (closing) return;
    if (route.query.image == null) { hideDialog(); return; }
    closing = true;
    if (album ? albumEntry() : window.history.state?.hitoriGalleryPreview === true) router.back();
    else clearLink();
  }

  function onDialogClose() {
    if (lightbox.value?.open) return;
    releaseDialog();
    if (mounted && route.query.image != null) closeImage();
  }

  function showImage(index, direction, gesture = false) {
    const target = previewImages.value[index];
    if (!target || hiding || closing || route.query.image == null) return;
    requestedId = target.id;
    gestureTarget = gesture ? target.id : null;
    if (gesture || target.id === selectedId.value) motion?.interrupt();
    else motion?.beforeStep(direction);
    return navigate({ path: album ? route.path : '/', query: { ...route.query, image: target.id }, hash: route.hash }, true)
      .finally(() => {
        if (requestedId === target.id) requestedId = null;
      });
  }

  function stepImage(step, gesture = false) {
    const length = previewImages.value.length;
    if (length < 2) return;
    // A second input can arrive before the last router.replace has committed.
    const pending = requestedId ? previewImages.value.findIndex(item => item.id === requestedId) : -1;
    const start = pending < 0 ? selectedIndex.value : pending;
    return showImage((start + step + length) % length, step, gesture);
  }

  watch([() => route.query.image, allImages, loading], syncRoute, { flush: 'post' });
  onMounted(async () => { mounted = true; await nextTick(); syncRoute(); });
  onBeforeUnmount(() => { mounted = false; revision++; hideDialog(); });
  return { selectedImage, imageCounter, dialogOpen, previewImages, linkNotice, openImage, closeImage, stepImage, showImage, onDialogClose, clearLink, retryLink };
}

import { ref, onMounted, onBeforeUnmount } from 'vue';
import { favoritesStorageKey, readSavedFavorites, mergeFavorites } from '../services/galleryDiscovery.js';
import { useLocalMotion } from './useLocalMotion.js';

export function useGalleryFavorites() {
  const favorites = ref(new Set());
  const status = ref('');
  const motion = useLocalMotion();
  function toggleFavorite(item, event) {
    const next = new Set(favorites.value);
    next.has(item.id) ? next.delete(item.id) : next.add(item.id);
    try { if (saveFavorites(mergeFavorites(new Set(), next))) motion.play(event?.currentTarget, [{transform:'scale(1)'},{transform:'scale(1.22)'},{transform:'scale(1)'}], 225); }
    catch (error) { status.value = error.message; }
  }
  function saveFavorites(next) {
    favorites.value = next;
    try {
      localStorage.setItem(favoritesStorageKey, JSON.stringify([...next]));
      status.value = `已收藏 ${next.size} 张`;
      return true;
    } catch {
      status.value = '当前浏览器无法保存收藏，仅本次有效';
      return false;
    }
  }
  function favoriteLabel(item) {
    return `${favorites.value.has(item.id) ? '取消收藏' : '收藏'}：${item.title}`;
  }
  function syncFavorites(event) {
    try {
      if (event.storageArea !== localStorage || (event.key !== favoritesStorageKey && event.key !== null)) return;
      favorites.value = readSavedFavorites(event.newValue);
      status.value = '已同步其他标签页的收藏。';
    } catch { /* Ignore malformed changes without replacing this tab's favorites. */ }
  }
  onMounted(() => {
    try {
      favorites.value = readSavedFavorites(localStorage.getItem(favoritesStorageKey));
    } catch { /* 隐私模式下仍可在当前页面收藏。 */ }
    window.addEventListener('storage', syncFavorites);
  });
  onBeforeUnmount(() => window.removeEventListener('storage', syncFavorites));
  return { favorites, status, toggleFavorite, saveFavorites, favoriteLabel };
}

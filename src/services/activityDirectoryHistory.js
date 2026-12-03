const directoryPath = '/room/play';

export function activityDirectoryEntry(route) {
  if (route.path !== directoryPath) return;
  const entry = history.state?.activityDirectory;
  if (entry?.path === route.fullPath && typeof entry.cardId === 'string' && Number.isFinite(entry.top)) return entry;
}

export function rememberDirectoryCard(event, route, cardId, filters) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const top = event.currentTarget.getBoundingClientRect().top;
  history.replaceState({ ...history.state, activityDirectory: { path: route.fullPath, cardId, top, filters } }, '');
}

export function clearDirectoryEntry(route) {
  if (!activityDirectoryEntry(route)) return;
  const { activityDirectory, ...state } = history.state;
  history.replaceState(state, '');
}

export const directoryCardLinkId = id => `activity-link-${id}`;

export function restoreDirectoryCard(entry) {
  const card = document.getElementById(directoryCardLinkId(entry.cardId));
  const target = card || document.getElementById('activity-browser-title');
  if (!target) return false;
  const header = document.querySelector('.site-navigation-header');
  const safeTop = Math.max(0, header?.getBoundingClientRect().bottom ?? 0) + 10;
  const top = card ? Math.max(safeTop, Math.min(entry.top, window.innerHeight - 72)) : safeTop;
  window.scrollTo({ top: window.scrollY + target.getBoundingClientRect().top - top, behavior: 'instant' });
  target.focus({ preventScroll: true });
  return true;
}

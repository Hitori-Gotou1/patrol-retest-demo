const indexPath = '/room/notes';

export function journalEntry(route) {
  const saved = history.state?.journalEntry;
  if (route.path === indexPath && route.fullPath === saved?.path && Number.isFinite(saved.top)) return saved;
}

export function rememberArticle(event, route, slug, category, query) {
  const link = event.target.closest('a');
  if (!link || event.button || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const journalEntry = {
    path:route.fullPath, slug, category, query,
    title:!link.classList.contains('journal-open'), top:link.getBoundingClientRect().top
  };
  history.replaceState({ ...history.state, journalEntry }, '');
}

export function restoreArticle(entry) {
  const row = document.getElementById('journal-' + entry.slug) || document.querySelector('.journal-entry');
  const link = row?.querySelector(entry.title ? 'h3 a' : '.journal-open') || document.getElementById('journal-search');
  if (!link) return false;
  const safe = (document.querySelector('.site-navigation-header')?.getBoundingClientRect().bottom || 0) + 8;
  const rect = link.getBoundingClientRect();
  const top = Math.max(safe, Math.min(entry.top, innerHeight - rect.height - 8));
  window.scrollTo({top:scrollY + rect.top - top, behavior:'instant'});
  link.focus({preventScroll:true});
  return true;
}

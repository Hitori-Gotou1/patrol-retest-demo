import { listeningSelections } from '../data/editorial.js';

const findSong = id => listeningSelections.find(song => song.id === id);
export const songCardId = song => `listening-card-${song.id}`;
export const songSectionId = section => `listening-note-${section}`;
export const journalStartId = 'journal-start';

export const songCardLocation = song => ({ path: '/', query: { song: song.id }, hash: '#video' });
export const songNoteLocation = song => ({ path: `/room/notes/${song.article}`, query: { song: song.id } });

export function songForNote(route) {
  const song = findSong(route.query.song);
  return song?.article === route.params.slug ? song : undefined;
}

export function songForCard(route) {
  if (route.path !== '/') return;
  const saved = history.state?.listeningEntry;
  return (saved?.path === route.fullPath && findSong(saved.song)) || findSong(route.query.song);
}

export function rememberSongCard(song, route) {
  // Keep this card on the current entry so native Back can restore it.
  history.replaceState({ ...history.state, listeningEntry: { song: song.id, path: route.fullPath } }, '');
}

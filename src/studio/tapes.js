import { stage, tracks } from './layout.js';

const key = slot => 'hitori:studio:tape:1:' + slot;
export const pitchColors = ['','#ffadc8','#ffbb9a','#ffdb80','#98d8ef','#d6b5fa'];
const validNote = n => Number.isInteger(n) && n >= 0 && n <= 5;
export const validRiff = notes => Array.isArray(notes) && notes.length === 8 && notes.every(validNote);

export function audible({ playing, levels, melody }) {
  return playing.some(id => levels[id] > 0 && (id !== 'mic' || !melody || melody.some(Boolean)));
}

// Tapes describe the arrangement. They never include global sound preferences,
// device settings, or recordings of the visitor.
export function readTake(raw) {
  if (!raw) return null;
  try {
    const { title, playing, levels, melody, look } = JSON.parse(raw);
    if (typeof title !== 'string' || !title.trim() || title.length > 36 ||
        !Array.isArray(playing) || !playing.every(id => tracks.some(t => t.id === id)) ||
        new Set(playing).size !== playing.length ||
        !tracks.every(({id}) => Number.isInteger(levels[id]) && levels[id] >= 0 && levels[id] <= 100) ||
        (melody !== null && !validRiff(melody)) || !Number.isInteger(look) || !stage.modes[look]) return null;
    const take = { title, playing, levels, melody, look };
    return audible(take) ? take : null;
  } catch { return null; }
}

// Keep separate keys and compare before replacing a slot. Saving one take in a
// second tab cannot silently revert the other three or overwrite an unseen mix.
export function readSlot(slot) {
  try {
    const raw = localStorage.getItem(key(slot));
    return { raw, take:readTake(raw) };
  } catch { return { blocked:true }; }
}
export function writeSlot(slot, previous, take) {
  const current = readSlot(slot);
  if (current.blocked) return '浏览器未开放本机存储，仍可下载 WAV。';
  if (current.raw !== previous) return '这盘带子刚被改动，已刷新，请重新选择。';
  const raw = JSON.stringify(take);
  if (take !== null && !readTake(raw)) return '请检查带名，再加入一个有声音的声部。';
  try {
    if (take === null) localStorage.removeItem(key(slot));
    else localStorage.setItem(key(slot), raw);
    return '';
  } catch { return '无法写入本机，原带保留。可以下载 WAV。'; }
}

import { tracks } from './layout.js';

function emptyTake() {
  return Object.assign(new Error('这盘带子还没有声音，加入乐器或调高推子再导出。'), { code: 'EMPTY_TAKE' });
}

function wav(samples, rate) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  if (!peak) throw emptyTake();
  // Only attenuate hot mixes. A quiet fader stays quiet and transients keep
  // their original shape, with about 1 dB of headroom on the loudest peaks.
  const scale = 32767 * Math.min(1, .89 / peak);
  const bytes = samples.length * 2;
  const file = new DataView(new ArrayBuffer(44 + bytes));
  function tag(offset, name) {
    for (let i = 0; i < name.length; i++) file.setUint8(offset + i, name.charCodeAt(i));
  }
  tag(0, 'RIFF');
  file.setUint32(4, 36 + bytes, true);
  tag(8, 'WAVEfmt ');
  file.setUint32(16, 16, true);
  file.setUint16(20, 1, true); // PCM
  file.setUint16(22, 1, true); // mono
  file.setUint32(24, rate, true);
  file.setUint32(28, rate * 2, true);
  file.setUint16(32, 2, true);
  file.setUint16(34, 16, true);
  tag(36, 'data');
  file.setUint32(40, bytes, true);
  for (let i = 0; i < samples.length; i++) file.setInt16(44 + i * 2, Math.round(samples[i] * scale), true);
  return new Blob([file.buffer], { type: 'audio/wav' });
}

export async function exportTake({ playing, levels = {}, melody = null, getStem }) {
  // Snapshot the controls before yielding. Exporting an old tape must not
  // change the live loop, start an AudioContext, or depend on device volume.
  const riff = melody?.slice();
  const parts = [];
  for (const { id } of tracks) {
    const gain = Math.min(1, (levels[id] ?? 100) / 100);
    if (!playing.includes(id) || !(gain > 0)) continue;
    if (id === 'mic' && riff && !riff.some(Boolean)) continue;
    parts.push({ id, gain, stem: getStem?.(id) });
  }
  if (!parts.length) throw emptyTake();

  let mix, rate;
  for (const part of parts) {
    if (!part.stem) {
      // Unplayed tape. Split synthesis across tasks so the UI can repaint
      // between instruments, including in the single-file offline build.
      const { renderPart } = await import('./stems.worker.js');
      await new Promise(resolve => setTimeout(resolve, 0));
      part.stem = renderPart(part.id);
    }
    const { out, notes } = part.stem;
    mix ??= new Float32Array(out.length);
    rate = part.stem.rate;
    if (part.id === 'mic' && riff) {
      const beat = notes[0].length;
      for (let offset = 0; offset < mix.length; offset += beat) {
        const note = notes[riff[(offset / beat) % 8] - 1];
        if (!note) continue;
        for (let i = 0; i < beat; i++) mix[offset + i] += note[i] * part.gain;
      }
    } else {
      for (let i = 0; i < out.length; i++) mix[i] += out[i] * part.gain;
    }
  }
  return wav(mix, rate);
}

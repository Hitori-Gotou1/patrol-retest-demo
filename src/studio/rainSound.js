// The window is a separate listening position, never a fifth recorded stem.
// Synthesize two stereo beds of different lengths, then leave looping to Web
// Audio. Yield between batches so drawing the wet glass can proceed at once.
const rate = 24000;
const yieldTask = () => new Promise(resolve => setTimeout(resolve, 0));

async function drizzle(audio, active) {
  const length = 6 * rate, overlap = 512;
  const buffer = audio.createBuffer(2, length, rate);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  let rain = 0, rumble = 0, nearL = 0, nearR = 0;
  for (let i = 0; i < length + overlap; i++) {
    if (!(i % 32768)) {
      await yieldTask();
      if (!active()) return;
    }
    // A common, low midrange wash and brighter independent spray at the panes.
    rain += .19 * (Math.random() * 2 - 1 - rain);
    rumble += .018 * (rain - rumble);
    nearL += .57 * (Math.random() * 2 - 1 - nearL);
    nearR += .57 * (Math.random() * 2 - 1 - nearR);
    const wet = .14 * (rain - rumble);
    const l = wet + .047 * nearL, r = wet + .047 * nearR;
    if (i < length) {
      left[i] = l;
      right[i] = r;
    } else {
      // Cross the seam without a periodic dip or a filter-state discontinuity.
      const j = i - length, x = j * Math.PI / (overlap * 2);
      left[j] = left[j] * Math.sin(x) + l * Math.cos(x);
      right[j] = right[j] * Math.sin(x) + r * Math.cos(x);
    }
  }
  return buffer;
}

async function droplets(audio, active) {
  const length = 17 * rate;
  const buffer = audio.createBuffer(2, length, rate);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  // Short dispersed ticks against glass, then slower, larger drops from the
  // eaves. Each impact has an initial splash and a damped rising resonance.
  for (let n = 0; n < 680; n++) {
    if (!(n % 80)) {
      await yieldTask();
      if (!active()) return;
    }
    const eave = n < 38;
    const start = Math.floor(Math.random() * length);
    const pan = .12 + Math.random() * .76;
    const gain = eave ? .08 + Math.random() * .065 : .02 + Math.random() ** 2 * .062;
    const l = gain * Math.sqrt(pan), r = gain * Math.sqrt(1 - pan);
    const pitch = eave ? 440 + Math.random() * 440 : 1200 + Math.random() * 2200;
    const decay = Math.floor(rate * (eave ? .011 : .0024) * (.7 + Math.random()));
    const step = Math.PI * 2 * pitch / rate;
    let spray = 0;
    for (let i = 0; i < decay * 6; i++) {
      const t = i / decay;
      const envelope = Math.min(1, i / 12) * Math.exp(-t);
      spray += .7 * (Math.random() * 2 - 1 - spray);
      const ring = Math.sin(step * i * (1 + .045 * t));
      const sample = envelope * (ring * (eave ? .7 : .38) + spray);
      const j = (start + i) % length;
      left[j] += l * sample;
      right[j] += r * sample;
    }
  }
  return buffer;
}

export function createRainSound() {
  let current, disposed = false, volume = .18;

  function setVolume(value) {
    volume = Math.max(0, Math.min(.5, Number(value) || 0));
    if (current?.gain) current.gain.gain.setTargetAtTime(volume, current.audio.currentTime, .03);
  }

  function stop() {
    if (!current) return;
    const { audio, gain, sources, cancel } = current;
    current = undefined;
    cancel(false);
    gain?.disconnect();
    for (const source of sources) {
      source.stop();
      source.disconnect();
    }
    if (audio.state !== 'closed') audio.close().catch(() => {});
  }

  async function play(session) {
    const { audio, sources } = session;
    const active = () => current === session;
    try {
      await audio.resume();
      if (!active()) return false;
      if (audio.state !== 'running') { stop(); return false; }
      const gain = session.gain = audio.createGain();
      gain.gain.value = 0;
      gain.connect(audio.destination);
      for (const render of [drizzle, droplets]) {
        const buffer = await render(audio, active);
        if (!active()) return false;
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain);
        source.start();
        sources.push(source);
        if (sources.length === 1) gain.gain.setTargetAtTime(volume, audio.currentTime, .12);
      }
      return true;
    } catch {
      if (active()) stop();
      return false;
    }
  }

  async function start(value = volume) {
    if (disposed) return false;
    setVolume(value);
    if (!volume) { stop(); return false; }
    if (current) return current.started;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      const session = current = { audio: new Audio(), sources: [] };
      // A browser can leave resume() pending indefinitely when backgrounded.
      const cancelled = new Promise(resolve => { session.cancel = resolve; });
      session.started = Promise.race([play(session), cancelled]);
      return session.started;
    } catch {
      stop();
      return false;
    }
  }

  return { start, setVolume, stop, dispose() { disposed = true; stop(); } };
}

// Keep the shop preview in sync with the stage without loading the full
// arrangement and its worker handler in the main thread.
export const rate = 24000;
const { sin, exp } = Math;
const tau = 2 * Math.PI;

// Five half-second pentatonic guitar notes for the home riff sequencer.
// Faster-decaying upper partials give the initial pick its brightness. The
// short reflected note and release stay inside one beat, even before a rest.
export function pluck(midi) {
  const note = new Float32Array(rate / 2);
  const delta = tau * 440 * 2 ** ((midi - 69) / 12) / rate;
  const delay = Math.round(rate * .1875);
  let peak = 0;
  for (let i = 0; i < note.length; i++) {
    const t = i / rate;
    const p = delta * i + .17 * sin(tau * 5.3 * t) * t;
    const body = sin(p) + .38 * sin(p * 2.001) + .19 * sin(p * 3.004);
    const edge = .48 * sin(p * 4.01) + .26 * sin(p * 6.02) + .17 * sin(p * 8.046);
    const picked = body * exp(-4.7 * t) + edge * exp(-22 * t);
    const echo = i < delay ? 0 : .145 * note[i - delay];
    note[i] = (picked * Math.min(1, i / 76) + echo) * Math.min(1, (note.length - 1 - i) / 1600);
    peak = Math.max(peak, Math.abs(note[i]));
  }
  for (let i = 0; i < note.length; i++) note[i] *= .26 / peak;
  return note;
}

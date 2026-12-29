// Speech loudness: phone microphones record quietly from the web, so lift it to a normal level.
const db = (x) => 20 * Math.log10(Math.max(x, 1e-6));

// Average level of the talking parts, ignoring the gaps. pcm can be any rate.
export function level(pcm, rate) {
  const n = Math.round(rate / 50), rms = [];
  for (let i = 0; i + n <= pcm.length; i += n) {
    let s = 0;
    for (let k = i; k < i + n; k++) s += pcm[k] * pcm[k];
    rms.push(s / n);
  }
  if (!rms.length) return 0;
  const top = [...rms].sort((a, b) => a - b)[Math.floor(rms.length * 0.95)], loud = rms.filter((x) => x >= top * 0.03);
  return Math.sqrt(loud.reduce((a, b) => a + b, 0) / loud.length);
}
// How much to multiply by. At most 24 dB, and near silence is left alone.
export function boost(pcm, rate, target = 0.16) {
  const now = level(pcm, rate);
  return now < 0.0008 ? 1 : Math.min(16, Math.max(0.3, target / now));
}
// Rounds off peaks instead of clipping them.
export const soft = (x) => { const a = Math.abs(x); return a <= 0.7 ? x : Math.sign(x) * (0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)); };
export function lift(pcm, gain) { for (let i = 0; i < pcm.length; i++) pcm[i] = soft(pcm[i] * gain); return pcm; }
export const describe = (pcm, rate) => `${db(level(pcm, rate)).toFixed(0)} dB`;

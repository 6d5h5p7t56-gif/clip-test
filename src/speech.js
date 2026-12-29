import { toLines } from './captions.js';
let worker = null;
export function listen(audio, model, onStatus) {
  return new Promise((ok, no) => {
    worker ??= new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onerror = (e) => { worker = null; no(new Error(e.message || 'The caption tool stopped.')); };
    worker.onmessage = ({ data }) => {
      if (data.type === 'load') onStatus(`Getting the caption tool: ${Math.round((data.done / data.total) * 100)}%`);
      if (data.type === 'listening') onStatus('Listening to your voice...');
      if (data.type === 'error') no(new Error(data.message));
      if (data.type === 'done') ok(data.words);
    };
    worker.postMessage({ audio, model }, [audio.buffer]);
  });
}

const norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function alike(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const was = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = was;
    }
  }
  return 1 - row[b.length] / Math.max(a.length, b.length, 1);
}
// We know the script, so names the tool misheard ("not box") get the written spelling.
export function useScript(heard, script) {
  const w = heard.filter((x) => norm(x.text)), s = script.split(/\s+/).filter(norm);
  const a = w.map((x) => norm(x.text)), b = s.map(norm), n = a.length, m = b.length;
  const len = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
  const out = [];
  let i = 0, j = 0, gi = 0, gj = 0;
  const flush = () => {
    const x = w.slice(gi, i), y = s.slice(gj, j);
    if (x.length && y.length && alike(a.slice(gi, i).join(''), b.slice(gj, j).join('')) >= 0.5) {
      const from = x[0].timestamp[0], to = x.at(-1).timestamp[1] ?? x.at(-1).timestamp[0] + 0.4, each = (to - from) / y.length;
      y.forEach((text, k) => out.push({ text, timestamp: [from + k * each, from + (k + 1) * each] }));
    } else out.push(...x);
  };
  while (i < n && j < m) {
    if (a[i] === b[j]) { flush(); out.push({ text: s[j], timestamp: w[i].timestamp }); i++; j++; gi = i; gj = j; }
    else if (len[i + 1][j] >= len[i][j + 1]) i++; else j++;
  }
  i = n; j = m; flush();
  return out;
}
export const captionLines = (heard, script) => toLines(useScript(heard, script));

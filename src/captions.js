// Turns timed words into short caption lines, and draws the line for a moment in time.
export function toLines(words, maxWords = 3) {
  const lines = [];
  let cur = null;
  for (const w of words) {
    const text = w.text.trim();
    if (!text) continue;
    const [start, rawEnd] = w.timestamp;
    const end = rawEnd ?? start + 0.4;
    const gap = cur && start - cur.end > 0.6;
    if (!cur || gap || cur.words >= maxWords || /[.!?,]$/.test(cur.text)) {
      cur = { text, start, end, words: 1 };
      lines.push(cur);
    } else {
      cur.text += ' ' + text;
      cur.end = end;
      cur.words++;
    }
  }
  // Hold each line until the next one starts, unless there is a real pause.
  lines.forEach((l, i) => {
    const next = lines[i + 1];
    l.end = next && next.start - l.end < 0.6 ? next.start : l.end + 0.15;
  });
  return lines;
}

export function drawCaption(ctx, w, h, lines, t) {
  const line = lines.find((l) => t >= l.start && t < l.end);
  if (!line || !line.text.trim()) return;
  let size = Math.round(w * 0.085);
  const font = () => `900 ${size}px -apple-system, "SF Pro Display", system-ui, sans-serif`;
  ctx.save();
  ctx.font = font();
  while (ctx.measureText(line.text).width > w * 0.86 && size > 20) {
    size -= 2;
    ctx.font = font();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = 'rgba(0,0,0,.85)';
  ctx.fillStyle = '#fff';
  ctx.strokeText(line.text, w / 2, h * 0.66);
  ctx.fillText(line.text, w / 2, h * 0.66);
  ctx.restore();
}

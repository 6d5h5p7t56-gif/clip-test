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

export const LOOKS = { white: '#ffffff', yellow: '#ffe14a', green: '#7dff9b' };

export function drawCaption(ctx, w, h, lines, t, look = 'white') {
  const line = lines.find((l) => t >= l.start && t < l.end);
  if (!line || !line.text.trim()) return;
  outlined(ctx, line.text, w, h * 0.68, w * 0.085, LOOKS[look] || LOOKS.white);
}

// Big text near the top, below TikTok's own buttons.
export function drawBig(ctx, w, h, text, age) {
  if (!text?.trim()) return;
  const pop = Math.min(1, 0.8 + age * 1.6);
  outlined(ctx, text, w, h * 0.2, w * 0.12 * pop, '#ffffff');
}

function outlined(ctx, text, w, y, start, color) {
  let size = Math.round(start);
  const font = () => `900 ${size}px -apple-system, "SF Pro Display", system-ui, sans-serif`;
  ctx.save();
  ctx.font = font();
  while (ctx.measureText(text).width > w * 0.86 && size > 28) { size -= 2; ctx.font = font(); }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = 'rgba(0,0,0,.85)';
  ctx.fillStyle = color;
  ctx.strokeText(text, w / 2, y);
  ctx.fillText(text, w / 2, y);
  ctx.restore();
}

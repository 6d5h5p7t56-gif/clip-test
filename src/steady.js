// Steadies handheld clips: measure how the whole picture moves, smooth that path, then shift each frame onto it.
const W = 180, H = 320, B = 16, MAX = 1.16; // small gray frames, block size, most we may zoom in
const spots = [];
for (let y = 20; y <= H - B - 20; y += 40) for (let x = 14; x <= W - B - 14; x += 27) spots.push([x, y]);

export function grayer() {
  const c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true, alpha: false });
  return (canvas) => {
    g.drawImage(canvas, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H);
    for (let i = 0, j = 0; j < out.length; i += 4, j++) out[j] = (d[i] * 77 + d[i + 1] * 151 + d[i + 2] * 28) >> 8;
    return out;
  };
}
function sad(a, b, x, y, dx, dy, step, best) {
  let s = 0;
  for (let r = 0; r < B; r += step) {
    let p = (y + r) * W + x, q = (y + r + dy) * W + x + dx;
    for (let c = 0; c < B; c += step) s += Math.abs(a[p + c] - b[q + c]);
    if (s > best) return s;
  }
  return s;
}
// Movement from frame a to frame b as {x, y, r}: shift in pixels and turn in radians.
export function motion(a, b, guess) {
  const found = [], gx = Math.round(guess.x), gy = Math.round(guess.y);
  for (const [x, y] of spots) {
    let lo = 255, hi = 0;
    for (let r = 0; r < B; r += 2) for (let c = 0; c < B; c += 2) { const v = a[(y + r) * W + x + c]; if (v < lo) lo = v; if (v > hi) hi = v; }
    if (hi - lo < 24) continue; // plain areas can't be tracked
    const fits = (dx, dy) => x + dx >= 1 && y + dy >= 1 && x + dx + B < W - 1 && y + dy + B < H - 1;
    let bx = 0, by = 0, best = Infinity;
    const look = (cx, cy, range, step, by_) => {
      for (let dy = cy - range; dy <= cy + range; dy += by_) for (let dx = cx - range; dx <= cx + range; dx += by_) {
        if (!fits(dx, dy)) continue;
        const s = sad(a, b, x, y, dx, dy, step, best);
        if (s < best) { best = s; bx = dx; by = dy; }
      }
    };
    look(0, 0, 0, 2, 1); look(gx, gy, 10, 2, 2);
    best = Infinity; look(bx, by, 2, 1, 1);
    if (best > B * B * 22) continue;
    if (!fits(bx - 1, by - 1) || !fits(bx + 1, by + 1)) continue;
    const part = (l, m, r) => { const d = l + r - 2 * m; return d > 0 ? Math.max(-0.5, Math.min(0.5, (l - r) / (2 * d))) : 0; };
    const S = (dx, dy) => sad(a, b, x, y, dx, dy, 1, Infinity), m = S(bx, by);
    found.push([x + B / 2 - W / 2, y + B / 2 - H / 2, bx + part(S(bx - 1, by), m, S(bx + 1, by)), by + part(S(bx, by - 1), m, S(bx, by + 1))]);
  }
  if (found.length < 5) return { x: 0, y: 0, r: 0 };
  // Best agreement wins, so a moving face or hand does not count as camera shake.
  const mid = (l) => { l.sort((p, q) => p - q); return l[l.length >> 1]; };
  let keep = found, x = mid(found.map((f) => f[2])), y = mid(found.map((f) => f[3])), r = 0;
  for (let pass = 0; pass < 4; pass++) {
    const tol = [5, 2.5, 1.2, 0.8][pass];
    const near = found.filter(([px, py, dx, dy]) => Math.hypot(dx - (x - r * py), dy - (y + r * px)) < tol);
    if (near.length < 5) break;
    keep = near;
    const n = keep.length, mx = keep.reduce((s, f) => s + f[0], 0) / n, my = keep.reduce((s, f) => s + f[1], 0) / n;
    const ax = keep.reduce((s, f) => s + f[2], 0) / n, ay = keep.reduce((s, f) => s + f[3], 0) / n;
    let up = 0, down = 0;
    for (const [px, py, dx, dy] of keep) { up += (px - mx) * (dy - ay) - (py - my) * (dx - ax); down += (px - mx) ** 2 + (py - my) ** 2; }
    r = down ? Math.max(-0.06, Math.min(0.06, up / down)) : 0;
    x = ax + r * my; y = ay - r * mx;
  }
  return { x, y, r };
}
function smooth(v, sigma) {
  const n = Math.ceil(sigma * 3), k = Array.from({ length: n + 1 }, (_, i) => Math.exp(-(i * i) / (2 * sigma * sigma)));
  return v.map((_, i) => {
    // Near the ends the window shrinks evenly on both sides, so the path is not pulled inward.
    const m = Math.min(n, i, v.length - 1 - i);
    let s = v[i] * k[0], w = k[0];
    for (let j = 1; j <= m; j++) { s += (v[i - j] + v[i + j]) * k[j]; w += 2 * k[j]; }
    return s / w;
  });
}
// From frame-to-frame moves to a fix for every frame: shift as a share of the width and height, turn, and one zoom.
export function plot(moves) {
  const path = { x: [], y: [], r: [] };
  let x = 0, y = 0, r = 0;
  for (const m of moves) { x += m.x; y += m.y; r += m.r; path.x.push(x); path.y.push(y); path.r.push(r); }
  let shake = 0;
  for (let i = 1; i < moves.length; i++) shake += Math.hypot(moves[i].x - moves[i - 1].x, moves[i].y - moves[i - 1].y);
  shake /= Math.max(1, moves.length - 1);
  const need = (f) => 1 + 2 * Math.max(Math.abs(f.x), Math.abs(f.y)) + 2 * Math.abs(f.r) * (H / W);
  let fixes, zoom = 1;
  for (const sigma of [18, 12, 8, 5, 3]) {
    const s = { x: smooth(path.x, sigma), y: smooth(path.y, sigma), r: smooth(path.r, sigma) };
    fixes = moves.map((_, i) => ({ x: (s.x[i] - path.x[i]) / W, y: (s.y[i] - path.y[i]) / H, r: s.r[i] - path.r[i] }));
    zoom = Math.max(...fixes.map(need));
    if (zoom <= MAX) break;
  }
  if (zoom > MAX) { fixes = fixes.map((f) => { const k = Math.min(1, (MAX - 1) / (need(f) - 1 || 1)); return { x: f.x * k, y: f.y * k, r: f.r * k }; }); zoom = MAX; }
  return { fixes, zoom, shake };
}

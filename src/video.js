import {
  Input, Output, BlobSource, BufferTarget, Mp4OutputFormat, ALL_FORMATS, AudioBufferSink, CanvasSink,
  CanvasSource, AudioBufferSource, AudioSample, Conversion, canEncodeAudio,
} from 'mediabunny';
import { boost, lift, describe } from './loud.js';
import { grayer, motion, plot } from './steady.js';
import { drawCaption, drawBig } from './captions.js';

export const FPS = 30;
const RATE = 48000, PER = RATE / FPS; // sound samples in one frame
const open = (blob) => new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });

const AAC = { numberOfChannels: 1, sampleRate: RATE, bitrate: 160_000 };
async function readyAac() {
  if (!(await canEncodeAudio('aac', AAC))) (await import('@mediabunny/aac-encoder')).registerAacEncoder();
}

// Gives a copy of a recording with the voice at a normal level. The picture is copied as it is.
export async function louder(blob) {
  const pcm = await sound(blob), gain = boost(pcm, RATE);
  const info = `recorded at ${describe(pcm, RATE)}, raised ${(20 * Math.log10(gain)).toFixed(0)} dB`;
  if (Math.abs(gain - 1) < 0.12) return { blob, info };
  await readyAac();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const conversion = await Conversion.init({
    input: open(blob), output,
    audio: {
      codec: 'aac', bitrate: 160_000, numberOfChannels: 1, sampleRate: RATE, forceTranscode: true,
      process: (sample) => {
        const data = new Float32Array(sample.numberOfFrames);
        sample.copyTo(data, { planeIndex: 0, format: 'f32-planar' });
        return new AudioSample({ data: lift(data, gain), format: 'f32-planar', numberOfChannels: 1, sampleRate: sample.sampleRate, timestamp: sample.timestamp });
      },
    },
  });
  if (!conversion.isValid || conversion.discardedTracks.length) throw new Error('Sound could not be raised');
  await conversion.execute();
  return { blob: new Blob([output.target.buffer], { type: blob.type.startsWith('audio') ? 'audio/mp4' : 'video/mp4' }), info };
}

export async function inspect(blob) {
  const input = open(blob);
  const [v, a] = [await input.getPrimaryVideoTrack(), await input.getPrimaryAudioTrack()];
  return {
    dur: await input.computeDuration(), sound: !!a,
    w: v ? await v.getDisplayWidth() : 0, h: v ? await v.getDisplayHeight() : 0,
  };
}

async function resample(data, from, to) {
  if (from === to || !data.length) return data;
  const ctx = new OfflineAudioContext(1, Math.max(1, Math.round((data.length / from) * to)), to);
  const b = ctx.createBuffer(1, data.length, from);
  b.copyToChannel(data, 0);
  const s = ctx.createBufferSource();
  s.buffer = b; s.connect(ctx.destination); s.start();
  return (await ctx.startRendering()).getChannelData(0);
}

// One channel of sound at 48,000 samples a second, lined up with the picture.
async function sound(blob) {
  const track = await open(blob).getPrimaryAudioTrack();
  if (!track) return new Float32Array(0);
  const parts = [];
  let rate = 0, end = 0;
  for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers()) {
    rate ||= buffer.sampleRate;
    const mix = buffer.getChannelData(0).slice();
    for (let c = 1; c < buffer.numberOfChannels; c++) buffer.getChannelData(c).forEach((x, i) => { mix[i] += x; });
    if (buffer.numberOfChannels > 1) mix.forEach((x, i) => { mix[i] = x / buffer.numberOfChannels; });
    const at = Math.round(timestamp * rate);
    parts.push([at, mix]);
    end = Math.max(end, at + mix.length);
  }
  const whole = new Float32Array(Math.max(0, end));
  for (const [at, mix] of parts) whole.set(at < 0 ? mix.subarray(-at) : mix, Math.max(0, at));
  return resample(whole, rate, RATE);
}

// Finds the parts with talking, so quiet gaps can be cut. Returns [start, end] in frames.
export function talking(pcm, { gap = 0.45, pad = 0.12 } = {}) {
  const total = Math.floor(pcm.length / PER), level = new Float32Array(total);
  for (let f = 0; f < total; f++) {
    let sum = 0;
    for (let i = f * PER; i < (f + 1) * PER; i++) sum += pcm[i] * pcm[i];
    level[f] = Math.sqrt(sum / PER);
  }
  const sorted = [...level].sort((a, b) => a - b), at = (q) => sorted[Math.floor(q * (total - 1))] || 0;
  const loud = at(0.95), limit = Math.max(loud * 0.09, Math.min(at(0.1) * 2.5, loud * 0.25));
  if (loud < 0.003) return [[0, total]];
  const cuts = [], g = Math.round(gap * FPS), p = Math.round(pad * FPS);
  for (let f = 0; f < total; f++) {
    if (level[f] < limit) continue;
    const last = cuts.at(-1);
    if (last && f - last[1] <= g) last[1] = f + 1; else cuts.push([f, f + 1]);
  }
  const real = cuts.filter(([a, b]) => b - a >= 3).map(([a, b]) => [Math.max(0, a - p), Math.min(total, b + p)]);
  return real.length ? real : [[0, total]];
}

// parts: [{clip:{blob,rotate}, voice:blob|null, big}]. Gives cuts in order plus the finished sound.
export async function plan(parts, { cut = true } = {}) {
  const segs = [], pcm = [];
  let frame = 0;
  for (const [index, part] of parts.entries()) {
    const src = part.voice ? await sound(part.voice) : await sound(part.clip.blob);
    const clipFrames = Math.max(1, Math.floor((await open(part.clip.blob).computeDuration()) * FPS));
    const soundFrames = Math.floor(src.length / PER);
    const ranges = cut && soundFrames ? talking(src) : [[0, part.voice ? soundFrames : clipFrames]];
    lift(src, boost(src, RATE)); // every scene ends up equally loud
    let shown = 0;
    for (let [a, b] of ranges) {
      if (!part.voice) b = Math.min(b, clipFrames);
      if (b <= a) continue;
      const n = b - a, out = new Float32Array(n * PER);
      out.set(src.subarray(a * PER, b * PER));
      const fade = Math.min(240, out.length >> 1); // 5 ms, stops clicks at cuts
      for (let i = 0; i < fade; i++) { out[i] *= i / fade; out[out.length - 1 - i] *= i / fade; }
      pcm.push(out);
      // Voiceover footage plays straight through while the voice is cut.
      segs.push({ part: index, at: frame, frames: n, from: part.voice ? shown : a, clipFrames });
      shown += n; frame += n;
    }
  }
  const whole = new Float32Array(frame * PER);
  let i = 0;
  for (const p of pcm) { whole.set(p, i); i += p.length; }
  return { segs, pcm: whole, frames: frame };
}
// Measures the shake in the part of each clip that is used.
const measured = new Map();
export async function steady(parts, segs, onProgress = () => {}) {
  const total = segs.reduce((n, s) => n + s.frames, 0), out = [];
  let done = 0;
  for (const [index, part] of parts.entries()) {
    const mine = segs.filter((s) => s.part === index);
    if (!mine.length) { out.push(null); continue; }
    const from = mine[0].from, to = Math.min(mine.at(-1).from + mine.at(-1).frames, mine[0].clipFrames), key = [part.clip.id, part.clip.rotate || 0, from, to].join();
    if (!measured.has(key)) {
      const track = await open(part.clip.blob).getPrimaryVideoTrack(), first = await track.getFirstTimestamp();
      const sink = new CanvasSink(track, { width: 180, height: 320, fit: 'cover', rotation: ((await track.getRotation()) + (part.clip.rotate || 0)) % 360, poolSize: 2 });
      const times = [], moves = [], gray = grayer();
      for (let f = from; f < to; f++) times.push(Math.max(first, f / FPS + 0.001));
      let last = null, was = -1, move = { x: 0, y: 0, r: 0 };
      for await (const got of sink.canvasesAtTimestamps(times)) {
        if (got && got.timestamp !== was) {
          const now = gray(got.canvas);
          move = last ? motion(last, now, move) : { x: 0, y: 0, r: 0 };
          moves.push(move); last = now; was = got.timestamp;
        } else moves.push({ x: 0, y: 0, r: 0 }); // the same picture again
        if (moves.length % 10 === 0) onProgress(Math.min(1, (done + moves.length) / total));
      }
      measured.set(key, { from, ...plot(moves) });
    }
    done += mine.reduce((n, s) => n + s.frames, 0);
    out.push(measured.get(key));
  }
  return out;
}
export const speech = (pcm) => resample(pcm, RATE, 16000);

export async function render(parts, { segs, pcm, frames }, { lines = [], look, zoom, still = [], onProgress = () => {} }) {
  if (!frames) throw new Error('There is nothing to put in the video yet.');
  const W = 1080, H = 1920;
  const canvas = new OffscreenCanvas(W, H), ctx = canvas.getContext('2d', { alpha: false });
  await readyAac();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const video = new CanvasSource(canvas, { codec: 'avc', bitrate: 10_000_000, keyFrameInterval: 2 });
  const audio = new AudioBufferSource({ codec: 'aac', bitrate: 160_000 });
  output.addVideoTrack(video, { frameRate: FPS });
  output.addAudioTrack(audio);

  let last = performance.now(), stop = false, timer;
  const stuck = new Promise((_, no) => {
    timer = setInterval(() => {
      if (performance.now() - last > 25000) { stop = true; no(new Error('The video froze part way. Keep the app open and try again.')); }
    }, 1000);
  });
  const work = async () => {
    await output.start();
    let done = 0;
    for (const [n, seg] of segs.entries()) {
      const part = parts[seg.part], track = await open(part.clip.blob).getPrimaryVideoTrack();
      if (!track) throw new Error(`Scene ${seg.part + 1} has no picture.`);
      const first = await track.getFirstTimestamp();
      const rotation = ((await track.getRotation()) + (part.clip.rotate || 0)) % 360;
      const sink = new CanvasSink(track, { width: W, height: H, fit: 'cover', rotation, poolSize: 2 });
      const inPart = segs.filter((s) => s.part === seg.part), start = inPart[0].at;
      const close = zoom && inPart.indexOf(seg) % 2 === 1 ? 1.1 : 1; // a small punch-in hides each cut
      const times = [];
      for (let f = 0; f < seg.frames; f++) times.push(Math.max(first, Math.min(seg.from + f, seg.clipFrames - 1) / FPS + 0.001));
      let f = 0;
      for await (const got of sink.canvasesAtTimestamps(times)) {
        if (stop) return;
        if (got) {
          const calm = still[seg.part], frame = Math.min(seg.from + f, seg.clipFrames - 1), fix = calm?.fixes[frame - calm.from];
          ctx.setTransform(close, 0, 0, close, W / 2, H / 2 + H * (close - 1) * 0.1);
          if (fix) { ctx.scale(calm.zoom, calm.zoom); ctx.translate(fix.x * W, fix.y * H); ctx.rotate(fix.r); }
          ctx.drawImage(got.canvas, -W / 2, -H / 2, W, H);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
        const t = (seg.at + f) / FPS;
        if (part.big) drawBig(ctx, W, H, part.big, (seg.at + f - start) / FPS);
        drawCaption(ctx, W, H, lines, t, look);
        await video.add(t, 1 / FPS);
        f++; done++;
        last = performance.now();
        if (done % 5 === 0) onProgress(done / frames);
      }
      const buf = new AudioBuffer({ numberOfChannels: 1, length: seg.frames * PER, sampleRate: RATE });
      buf.copyToChannel(pcm.subarray(seg.at * PER, (seg.at + seg.frames) * PER), 0);
      await audio.add(buf);
    }
    await output.finalize();
  };
  try { await Promise.race([work(), stuck]); }
  catch (e) { stop = true; output.cancel?.().catch(() => {}); throw e; }
  finally { clearInterval(timer); }
  return new Blob([output.target.buffer], { type: 'video/mp4' });
}

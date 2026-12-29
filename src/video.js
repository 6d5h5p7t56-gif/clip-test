import {
  Input, Output, Conversion, BlobSource, BufferTarget, Mp4OutputFormat, ALL_FORMATS, AudioBufferSink,
} from 'mediabunny';
import { drawCaption } from './captions.js';

const open = (blob) => new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });

// Speech tools want one channel of sound at 16,000 samples a second.
export async function speechAudio(blob) {
  const input = open(blob);
  const track = await input.getPrimaryAudioTrack();
  if (!track) throw new Error('This clip has no sound.');
  const parts = [];
  let rate = 0, length = 0;
  for await (const { buffer } of new AudioBufferSink(track).buffers()) {
    parts.push(buffer.getChannelData(0).slice());
    rate = buffer.sampleRate;
    length += buffer.length;
  }
  if (!length) throw new Error('The sound in this clip could not be read.');
  const ctx = new OfflineAudioContext(1, Math.ceil((length / rate) * 16000), 16000);
  const whole = ctx.createBuffer(1, length, rate);
  let at = 0;
  for (const p of parts) { whole.copyToChannel(p, 0, at); at += p.length; }
  const src = ctx.createBufferSource();
  src.buffer = whole;
  src.connect(ctx.destination);
  src.start();
  return (await ctx.startRendering()).getChannelData(0);
}

export async function exportVideo(blob, { lines, rotate, onProgress }) {
  const W = 1080, H = 1920;
  const canvas = new OffscreenCanvas(W, H);
  const ctx = canvas.getContext('2d', { alpha: false });
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  let frames = 0;
  const conversion = await Conversion.init({
    input: open(blob), output,
    video: {
      width: W, height: H, fit: 'cover', rotate, codec: 'avc', bitrate: 10_000_000,
      forceTranscode: true, allowTransformationMetadata: false, processedWidth: W, processedHeight: H,
      process: (sample) => {
        frames++;
        sample.draw(ctx, 0, 0, W, H);
        drawCaption(ctx, W, H, lines, sample.timestamp);
        return canvas;
      },
    },
    audio: { codec: 'aac' }, // AAC sound is copied as is, which is the safest path
  });
  if (!conversion.isValid) {
    throw new Error('This phone could not convert the clip: ' + conversion.discardedTracks.map((d) => `${d.track.type} ${d.reason}`).join(', '));
  }
  const lost = conversion.discardedTracks.filter((d) => d.track.type === 'audio');
  let last = performance.now(), timer;
  conversion.onProgress = (p) => { last = performance.now(); onProgress(p); };
  const stuck = new Promise((_, no) => {
    timer = setInterval(() => {
      if (performance.now() - last > 25000) { conversion.cancel().catch(() => {}); no(new Error(`Export froze after ${frames} frames.`)); }
    }, 1000);
  });
  try { await Promise.race([conversion.execute(), stuck]); } finally { clearInterval(timer); }
  return { file: new File([output.target.buffer], 'clip-test.mp4', { type: 'video/mp4' }), frames, audioLost: lost.length > 0 };
}

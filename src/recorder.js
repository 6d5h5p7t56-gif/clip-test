// Full-screen recording: the line to read stays on screen, one scene at a time.
import { $, note, settings, saveSettings } from './ui.js';
import { louder } from './video.js';
let stream = null, recorder = null, facing = 'user', kind = '', job = null, url = '', turn = 0, taken = null, seen = '';

const stopStream = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; kind = ''; $('live').srcObject = null; };
const phase = (p) => { $('cam').dataset.phase = p; };

async function start(what) {
  const want = what === 'voice' ? 'voice' : facing;
  if (stream?.active && kind === want) return; // reuse it, so the phone asks for permission less often
  stopStream();
  if (navigator.audioSession) navigator.audioSession.type = 'auto';
  const audio = { echoCancellation: false, noiseSuppression: true, autoGainControl: true };
  stream = await navigator.mediaDevices.getUserMedia(what === 'voice' ? { audio } : {
    // Landscape sizes on purpose: iOS then turns the picture to match how the phone is held.
    video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } }, audio,
  });
  kind = want;
  if (what !== 'voice') {
    $('live').srcObject = stream;
    $('live').classList.toggle('mirror', facing === 'user');
    await $('live').play().catch(() => {});
  }
}
function finish(result) {
  const j = job; job = null;
  URL.revokeObjectURL(url); $('take').removeAttribute('src'); $('take').load();
  if (!result) close();
  j?.done(result);
}
export function close() { stopStream(); $('cam').hidden = true; }

// Shows one scene and resolves with {blob, rotate}, or null if closed.
export function take({ what, line, hint, label, camera }) {
  if (camera) facing = camera;
  return new Promise((done, fail) => {
    job = { what, done, fail };
    $('toast').hidden = true;     $('cam').hidden = false; $('cam').classList.toggle('voice', what === 'voice');
    $('cam-label').textContent = label; $('cam-line').textContent = line; $('cam-hint').textContent = hint || '';
    $('cam-line').style.fontSize = settings.size + 'px'; $('cam-tip').hidden = what === 'voice' || !!settings.spot; place();
    ready();
  });
}
async function ready() {
  phase('wait'); turn = 0; taken = null;
  try { await start(job.what); if (job) phase('ready'); else stopStream(); } catch (e) { broke(e); }
}
function broke(e) {
  note(`Camera failed: ${e.name} ${e.message}`);
  const j = job; job = null; close();
  j?.fail(new Error(e.name === 'NotAllowedError' ? 'The camera or microphone is blocked. Allow it, or use Photos instead.' : 'The camera did not start. Use Photos instead.'));
}
$('rec').onclick = () => {
  if (recorder?.state === 'recording') return recorder.stop();
  if ($('cam').dataset.phase !== 'ready') return;
  try {
    const voice = job.what === 'voice', chunks = [], live = $('live');
    const types = voice ? ['audio/mp4', 'audio/webm'] : ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm'];
    const mimeType = types.find((t) => MediaRecorder.isTypeSupported(t));
    recorder = new MediaRecorder(stream, { mimeType, ...(voice ? { audioBitsPerSecond: 160_000 } : { videoBitsPerSecond: 12_000_000 }) });
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onerror = (e) => broke(e.error || new Error('Recorder error'));
    recorder.onstop = async () => {
      if (!job) return;
      const mine = job;
      seen = `${live.videoWidth}x${live.videoHeight}`;
      const blob = new Blob(chunks, { type: mimeType.split(';')[0] });
      if (!blob.size) return broke(new Error('Empty recording'));
      // While the microphone is on, iPhone plays everything quietly (WebKit bug 236219), so switch it off first.
      stopStream();
      if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch { /* older iOS */ }
      phase('work');
      taken = blob;
      try { const r = await louder(blob); taken = r.blob; note(`Sound ${r.info}`); } catch (e) { note(`Sound left as it was: ${e.message}`); }
      if (job !== mine) return;
      URL.revokeObjectURL(url); url = URL.createObjectURL(taken);
      const v = $('take');
      v.style.transform = '';
      v.onloadedmetadata = () => {
        if (voice) return;
        const [w, h] = seen.split('x').map(Number);
        $('cam-side').hidden = !(h > w && v.videoWidth > v.videoHeight);
        note(`Recorded ${v.videoWidth}x${v.videoHeight}, preview ${seen}, ${(blob.size / 1e6).toFixed(1)} MB`);
      };
      v.src = url; v.play().catch(() => {});
      phase('review');
    };
    recorder.start(1000); phase('on');
    $('rec').setAttribute('aria-label', 'Stop recording');
  } catch (e) { broke(e); }
};
/* The script can be dragged anywhere. It is only on the screen, never in the video. */
const box = $('prompter');
const clamp = (v, max) => Math.max(0, Math.min(max, v));
function place() {
  if ($('cam').classList.contains('voice')) { box.style.left = box.style.top = ''; return; }
  const { x, y } = settings.spot || { x: 0.5, y: 0.07 }, room = [innerWidth - box.offsetWidth, innerHeight - box.offsetHeight];
  box.style.left = clamp(x * innerWidth - box.offsetWidth / 2, room[0]) + 'px';
  box.style.top = clamp(y * innerHeight, room[1]) + 'px';
}
let grab = null;
box.onpointerdown = (e) => {
  if ($('cam').classList.contains('voice')) return;
  grab = [e.clientX - box.offsetLeft, e.clientY - box.offsetTop]; box.setPointerCapture(e.pointerId);
};
box.onpointermove = (e) => {
  if (!grab) return;
  settings.spot = { x: (e.clientX - grab[0] + box.offsetWidth / 2) / innerWidth, y: (e.clientY - grab[1]) / innerHeight };
  place();
};
box.onpointerup = box.onpointercancel = () => {
  if (grab && settings.spot) {
    settings.spot = { x: (box.offsetLeft + box.offsetWidth / 2) / innerWidth, y: box.offsetTop / innerHeight };
    saveSettings(); $('cam-tip').hidden = true;
  }
  grab = null;
};
addEventListener('resize', () => { if (!$('cam').hidden) place(); });
const resize = (by) => () => { settings.size = clamp(settings.size + by - 16, 32) + 16; $('cam-line').style.fontSize = settings.size + 'px'; saveSettings(); place(); };
$('smaller').onclick = resize(-3); $('bigger').onclick = resize(3);

$('flip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; ready(); };
$('cam-close').onclick = () => {
  if (recorder?.state === 'recording') { recorder.onstop = null; recorder.stop(); }
  finish(null);
};
$('retake').onclick = () => { $('take').pause(); $('cam-side').hidden = true; $('rec').setAttribute('aria-label', 'Start recording'); ready(); };
$('turn').onclick = () => { turn = (turn + 90) % 360; $('take').style.transform = `rotate(${turn}deg) scale(${turn % 180 ? 0.56 : 1})`; };
$('keep').onclick = () => { $('cam-side').hidden = true; $('rec').setAttribute('aria-label', 'Start recording'); finish({ blob: taken, rotate: turn }); };

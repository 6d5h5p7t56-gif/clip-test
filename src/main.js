import { toLines } from './captions.js';
import { speechAudio, exportVideo } from './video.js';
import * as store from './store.js';

const $ = (id) => document.getElementById(id);
const say = (id, text, kind = '') => { $(id).textContent = text; $(id).className = 'status ' + kind; };

/* ---------- results log, kept between launches ---------- */
const log = JSON.parse(localStorage.getItem('log') || '[]');
const launch = Number(localStorage.getItem('launch') || 0) + 1;
localStorage.setItem('launch', launch);
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function note(text) {
  log.push(`Launch ${launch}${installed ? ' (home screen)' : ' (browser)'}: ${text}`);
  localStorage.setItem('log', JSON.stringify(log.slice(-60)));
  $('report').textContent = log.join('\n');
}
$('mode').textContent = installed
  ? 'Running from your home screen.'
  : 'To test properly, tap Share, then Add to Home Screen, and open it from there.';

/* ---------- clip ---------- */
let clip = null, rotate = 0, lines = [], outFile = null, clipUrl = '', outUrl = '';
async function useClip(blob, from) {
  clip = blob; rotate = 0; lines = []; outFile = null;
  $('lines').replaceChildren(); $('out-box').hidden = true; say('cap-status', ''); say('exp-status', '');
  URL.revokeObjectURL(clipUrl);
  clipUrl = URL.createObjectURL(blob);
  const v = $('clip');
  v.style.transform = '';
  v.src = clipUrl;
  $('clip-box').hidden = false;
  $('caption').disabled = $('export').disabled = false;
  const size = await new Promise((ok) => {
    v.onloadedmetadata = () => ok(`${v.videoWidth}x${v.videoHeight}`);
    v.onerror = () => ok('unreadable');
    setTimeout(() => ok('unknown size'), 6000);
  });
  if (size === 'unreadable') { say('clip-status', 'This clip could not be opened.', 'bad'); }
  else say('clip-status', 'Clip ready. Play it to check the picture and sound.', 'good');
  note(`${from}: ${size}, ${(blob.size / 1e6).toFixed(1)} MB, ${blob.type || 'no type'}`);
  return size;
}
$('file').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) await useClip(f, 'Imported clip');
};
$('rotate').onclick = () => {
  rotate = (rotate + 90) % 360;
  $('clip').style.transform = rotate % 180 ? `rotate(${rotate}deg) scale(.56)` : `rotate(${rotate}deg)`;
  note(`Rotated to ${rotate}`);
};

/* ---------- camera ---------- */
let stream = null, recorder = null, facing = 'user';
function stopCam() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null; $('live').srcObject = null; $('cam').hidden = true;
}
async function startCam() {
  stream?.getTracks().forEach((t) => t.stop());
  // Landscape sizes on purpose: iOS then turns the picture to match how the phone is held.
  stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
    audio: { echoCancellation: false, noiseSuppression: true },
  });
  $('live').srcObject = stream;
  $('live').classList.toggle('mirror', facing === 'user');
  $('prompter').textContent = $('script').value;
  $('cam').hidden = false;
  await $('live').play().catch(() => {});
}
const camError = (e) => {
  stopCam();
  note(`Camera failed: ${e.name} ${e.message}`);
  say('clip-status', e.name === 'NotAllowedError'
    ? 'The camera is blocked. Allow camera and microphone, or choose a clip from Photos.'
    : 'The camera did not start. Choose a clip from Photos instead.', 'bad');
};
$('open-cam').onclick = () => startCam().catch(camError);
$('flip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; startCam().catch(camError); };
$('close-cam').onclick = () => { if (recorder?.state === 'recording') recorder.stop(); else stopCam(); };
$('rec').onclick = () => {
  if (recorder?.state === 'recording') return recorder.stop();
  try {
    const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
    const chunks = [], live = $('live');
    recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12_000_000 });
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onerror = (e) => camError(e.error || new Error('Recorder error'));
    recorder.onstop = async () => {
      const seen = `${live.videoWidth}x${live.videoHeight}`, tall = live.videoHeight > live.videoWidth;
      $('rec').classList.remove('on'); $('rec').setAttribute('aria-label', 'Start recording');
      $('flip').classList.remove('off');
      stopCam();
      const blob = new Blob(chunks, { type: type.split(';')[0] });
      if (!blob.size) { note('Recording failed: empty file'); return say('clip-status', 'The recording came out empty. Choose a clip from Photos instead.', 'bad'); }
      const size = await useClip(blob, 'Recorded clip');
      const [w, h] = size.split('x').map(Number);
      if (tall !== h > w) { note(`Sideways: preview was ${seen}`); say('clip-status', 'The clip saved sideways. Tap Rotate until it looks right.', 'bad'); }
      store.set('clip', blob).catch((e) => note(`Could not keep clip: ${e?.message}`));
    };
    recorder.start(1000);
    $('flip').classList.add('off');
    $('rec').classList.add('on'); $('rec').setAttribute('aria-label', 'Stop recording');
  } catch (e) { camError(e); }
};

/* ---------- captions ---------- */
let worker = null;
$('caption').onclick = async () => {
  $('caption').disabled = true;
  const began = performance.now(), model = $('model').value;
  const fail = (m) => {
    note(`Captions failed: ${m}`); say('cap-status', `Captions did not work: ${m}`, 'bad'); $('caption').disabled = false;
  };
  try {
    say('cap-status', 'Reading the sound...');
    const audio = await speechAudio(clip), secs = audio.length / 16000;
    worker ??= new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onerror = (e) => { worker = null; fail(e.message || 'the speech tool stopped'); };
    worker.onmessage = ({ data }) => {
      if (data.type === 'load') say('cap-status', `Downloading the speech tool: ${Math.round((data.done / data.total) * 100)}%`);
      if (data.type === 'listening') say('cap-status', 'Listening to your clip...');
      if (data.type === 'error') fail(data.message);
      if (data.type === 'done') {
        lines = toLines(data.words);
        $('lines').replaceChildren(...lines.map((l) => {
          const i = document.createElement('input');
          i.type = 'text'; i.value = l.text; i.setAttribute('aria-label', `Caption at ${l.start.toFixed(1)} seconds`);
          i.oninput = () => { l.text = i.value; };
          return i;
        }));
        say('cap-status', lines.length ? 'Captions ready. Tap any line to fix it.' : 'No speech was found in this clip.', lines.length ? 'good' : 'bad');
        note(`Captions (${model.includes('tiny') ? 'fast' : 'better'}): ${secs.toFixed(0)}s clip took ${data.seconds.toFixed(1)}s, ${((performance.now() - began) / 1000).toFixed(0)}s with loading, ${lines.length} lines`);
        $('caption').disabled = false;
      }
    };
    worker.postMessage({ audio, model }, [audio.buffer]);
  } catch (e) { fail(e.message); }
};

/* ---------- export and save ---------- */
$('export').onclick = async () => {
  $('export').disabled = true; $('out-box').hidden = true; $('prog').hidden = false; $('prog').value = 0;
  say('exp-status', 'Making your video...');
  let lock = null;
  try {
    lock = await navigator.wakeLock?.request('screen').catch(() => null);
    const t = performance.now();
    const r = await exportVideo(clip, { lines, rotate, onProgress: (p) => { $('prog').value = p; } });
    outFile = r.file;
    URL.revokeObjectURL(outUrl);
    outUrl = URL.createObjectURL(outFile);
    $('out').src = outUrl; $('out-box').hidden = false;
    say('exp-status', r.audioLost ? 'Video ready, but the sound is missing.' : 'Video ready.', r.audioLost ? 'bad' : 'good');
    note(`Export: ${((performance.now() - t) / 1000).toFixed(1)}s, ${r.frames} frames, ${(outFile.size / 1e6).toFixed(1)} MB${r.audioLost ? ', no sound' : ''}`);
  } catch (e) {
    note(`Export failed: ${e.message}`);
    say('exp-status', `The video could not be made: ${e.message}`, 'bad');
  }
  lock?.release?.().catch(() => {});
  $('prog').hidden = true; $('export').disabled = false;
};
$('save').onclick = async () => {
  if (navigator.canShare?.({ files: [outFile] })) {
    try { await navigator.share({ files: [outFile] }); note('Share menu opened and closed'); }
    catch (e) { note(`Share: ${e.name}`); if (e.name !== 'AbortError') say('exp-status', 'The save menu did not open.', 'bad'); }
  } else {
    const a = document.createElement('a');
    a.href = outUrl; a.download = outFile.name; a.click();
    note('Downloaded instead of shared');
  }
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('report').textContent); $('copy').textContent = 'Copied'; }
  catch { getSelection().selectAllChildren($('report')); $('copy').textContent = 'Select and copy the text below'; }
  setTimeout(() => { $('copy').textContent = 'Copy results'; }, 2500);
};

/* ---------- start ---------- */
const has = (n) => (n in window ? 'yes' : 'no');
note(`Opened. Screen ${screen.width}x${screen.height}, video tools ${has('VideoEncoder')}, sound tools ${has('AudioEncoder')}, recorder ${has('MediaRecorder')}, ${(navigator.userAgent.match(/Version\/[\d.]+/) || ['no version'])[0]}`);
store.get('clip').then((b) => { if (b && !clip) return useClip(b, 'Clip kept from last time'); }).catch((e) => note(`Storage failed: ${e?.message}`));

import { $, h, toast, sureButton, time, note, results, installed, settings, saveSettings } from './ui.js';
import * as store from './store.js';
import { toScenes, seconds, readBundle, blanks } from './script.js';
import { TEMPLATES, GROUPS, build } from './templates.js';
import { inspect, plan, speech, render, steady } from './video.js';
import { listen, captionLines } from './speech.js';
import { take, close } from './recorder.js';

const TABS = { scripts: 'Scripts', templates: 'Templates', projects: 'Projects', media: 'Media', settings: 'Settings' };
let tab = 'scripts', page = null, busy = false, urls = [], turnNo = 0;
const go = (t, p = null) => { if (busy) return toast('Wait for the video to finish first.'); tab = t; page = p; scrollTo(0, 0); return show(); };
const link = (blob) => { const u = URL.createObjectURL(blob); urls.push(u); return u; };
const oops = (e) => { note(`Error: ${e?.message}`); toast(e?.message || 'Something went wrong.'); };
const safe = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { oops(e); } };

async function show() {
  const mine = ++turnNo;
  const view = await (page || PAGES[tab])();
  if (mine !== turnNo) return;
  urls.splice(0, urls.length - view.querySelectorAll('[src^=blob]').length).forEach((u) => URL.revokeObjectURL(u));
  document.body.dataset.tab = tab;
  $('view').replaceChildren(view);
  for (const b of $('tabs').children) b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
}
// Every screen opens with a color band: back link, title, one short line.
const screen_ = (title, ...kids) => {
  const list = kids.flat(Infinity).filter((x) => x != null && x !== false), top = [];
  if (list[0]?.className === 'back') top.push(list.shift());
  top.push(h('h1', {}, title));
  if (list[0]?.tagName === 'P' && !list[0].className) top.push(list.shift());
  return h('div', {}, h('header', {}, top), h('div.body', {}, list));
};
const steps = (...items) => h('ol.steps', {}, items.map((t) => h('li', {}, h('span', {}, t))));
const back = (label, t) => h('button.back', { onclick: () => go(t) }, '‹ ' + label);
const empty = (title, text) => h('div.empty', {}, h('h2', {}, title), h('p', {}, text));

/* ---------- scripts ---------- */
let find = '', which = 'todo';
async function scripts() {
  const [list, projects] = [await store.all('scripts'), await store.all('projects')];
  const done = new Set(projects.filter((p) => p.final).map((p) => p.script));
  const started = new Set(projects.map((p) => p.script));
  const old = (s) => done.has(s.id) || /filmed|editing|posted/i.test(s.status);
  const box = h('div.list');
  const fill = () => {
    const rows = list.filter((s) => (which === 'all' || !old(s)) && (s.title + ' ' + s.series).toLowerCase().includes(find.toLowerCase()))
      .sort((a, b) => (a.film || '9999').localeCompare(b.film || '9999') || (b.added || 0) - (a.added || 0));
    box.replaceChildren(...rows.map((s, i) => h('button.card' + (!i && !find && which === 'todo' ? '.next' : ''), { onclick: () => go('scripts', () => script(s.id)) },
      !i && !find && which === 'todo' && h('small', {}, 'Film this next'),
      h('strong', {}, s.title),
      h('span', {}, [s.series, s.film && 'Film ' + new Date(s.film + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), `about ${seconds(toScenes(s.text))} sec`].filter(Boolean).join(' · ')),
      started.has(s.id) && h('em', {}, done.has(s.id) ? 'Video made' : 'Started'))));
    if (!rows.length) box.append(empty('Nothing here', 'Try another search, or show all scripts.'));
  };
  if (list.length) fill();
  return screen_('Scripts', h('p', {}, list.length ? 'Tap a video to film it.' : 'Your words show on screen while you film.'),
    !list.length && [steps('Copy a script from anywhere', 'Tap the button below', 'Film it one line at a time'), h('button.primary.wide', { onclick: safe(pasteScripts) }, 'Paste a script')],
    list.length > 0 && [
      h('input.search', { type: 'search', placeholder: 'Search scripts', value: find, 'aria-label': 'Search scripts', oninput: (e) => { find = e.target.value; fill(); } }),
      h('div.chips', {}, [['todo', 'Ready to film'], ['all', 'All']].map(([k, n]) => h('button', { 'aria-pressed': String(which === k), onclick: () => { which = k; show(); } }, n))), box,
      h('button.wide', { onclick: safe(pasteScripts) }, 'Paste a script')]);
}
async function pasteScripts() {
  let text = '';
  try { text = await navigator.clipboard.readText(); } catch { /* the page below has a box to paste into */ }
  if (text.trim() && await addBundle(text)) return;
  go('scripts', () => writeScript(text));
}
async function addBundle(text) {
  const list = readBundle(text);
  if (!list) return false;
  let kept = 0;
  for (const s of list) {
    const old = await store.get('scripts', s.id);
    if (old?.edited) kept++; // never overwrite changes made on the phone
    await store.put('scripts', { ...s, added: old?.added || Date.now(), ...(old?.edited && { text: old.text, title: old.title, edited: true }) });
  }
  note(`Added ${list.length} Headquarters scripts`);
  toast(`${list.length} scripts added.` + (kept ? ` Kept your edits on ${kept}.` : ''));
  await go('scripts');
  return true;
}
function writeScript(text = '', s = null) {
  const title = h('input', { type: 'text', id: 'f-title', value: s?.title || '', placeholder: 'What is the video about?' });
  const body = h('textarea', { id: 'f-text', rows: 12, value: s?.text ?? text, placeholder: 'Paste or type the script here' });
  return screen_(s ? 'Edit script' : 'New script', back('Scripts', 'scripts'),
    h('label', { htmlFor: 'f-title' }, 'Title'), title, h('label', { htmlFor: 'f-text' }, 'Script'), body,
    h('button.primary.wide', { onclick: safe(async () => {
      if (!body.value.trim()) return toast('Add some words first.');
      if (!s && await addBundle(body.value)) return;
      const made = { ...(s || { id: store.uid(), added: Date.now() }), edited: true, text: body.value, title: title.value.trim() || body.value.trim().split(/\s+/).slice(0, 6).join(' ') };
      await store.put('scripts', made);
      go('scripts', () => script(made.id));
    }) }, 'Save script'));
}
async function script(id) {
  const s = await store.get('scripts', id);
  if (!s) { tab = 'scripts'; page = null; return scripts(); }
  const scenes = toScenes(s.text), gaps = [...new Set(scenes.flatMap((x) => blanks(x.line)))], had = (await store.all('projects')).find((p) => p.script === id);
  return screen_(s.title, back('Scripts', 'scripts'),
    h('p', {}, `${scenes.length} scenes, about ${seconds(scenes)} seconds`),
    had && h('button.primary.wide', { onclick: () => go('projects', () => project(had.id)) }, 'Open its project'),
    gaps.length > 0 && h('p.warn', {}, 'Fill these in before you film: ' + gaps.join(', ')),
    h('p.label', {}, had ? 'Or start again' : 'How do you want to film it?'),
    h('div.modes', {}, [
      ['On camera', 'You talk to the phone', () => 'talk'],
      ['Voiceover', 'Film things, add your voice after', () => 'voice'],
      scenes.length > 2 && scenes.some((x) => x.note || x.big) && ['Mix', 'You at the start and end, voiceover between', (x, i) => ((x.note || x.big) && i && i < scenes.length - 1 ? 'voice' : 'talk')],
    ].filter(Boolean).map(([name, about, mode]) => h('button', { onclick: safe(() => newProject(s.title, scenes.map((x, i) => ({ ...x, mode: mode(x, i) })), id)) }, h('strong', {}, name), h('span', {}, about)))),
    h('p.label', {}, 'What you will say'),
    h('ol.lines', {}, scenes.map((x) => h('li', {}, x.line, x.note && h('small', {}, x.note)))),
    h('div.row', {}, h('button.quiet', { onclick: () => go('scripts', () => writeScript('', s)) }, 'Edit script'),
      sureButton('Delete script', safe(async () => { await store.del('scripts', id); go('scripts'); }))));
}

/* ---------- templates ---------- */
let group = 'All';
function templates() {
  return screen_('Templates', h('p', {}, 'Ready scripts. Film them as they are, or change the words.'),
    h('div.chips', {}, GROUPS.map((g) => h('button', { 'aria-pressed': String(g === group), onclick: () => { group = g; show(); } }, g))),
    h('div.grid', {}, TEMPLATES.filter((t) => group === 'All' || t.group === group).map((t) => h('button.card.tpl', { 'data-group': t.group,  onclick: () => go('templates', () => template(t)) },
      h('b.big', {}, build(t, t.ideas[0][1])[0].line), h('strong', {}, t.name), h('span', {}, t.about)))));
}
function template(t, pick = 0) {
  const [idea, start] = t.ideas[pick], values = { ...start }, lines = h('ol.lines');
  const draw = () => lines.replaceChildren(...build(t, values).map((s) => h('li', {}, s.line, h('small', {}, [s.mode === 'voice' ? 'Voiceover' : 'On camera', s.note].filter(Boolean).join(' · ')))));
  draw();
  return screen_(t.name, back('Templates', 'templates'), h('p', {}, t.about),
    h('p.label', {}, 'Pick an idea'),
    h('div.chips', {}, t.ideas.map(([name], i) => h('button', { 'aria-pressed': String(i === pick), onclick: () => go('templates', () => template(t, i)) }, name))),
    h('p.label', {}, 'Your script'), lines,
    h('button.primary.wide', { onclick: safe(() => newProject(`${t.name}: ${values.app && values.app !== start.app ? values.app : idea}`, build(t, values))) }, 'Film this video'),
    h('p.label', {}, 'Make it yours'),
    Object.entries(t.blanks).map(([k, label]) => {
      const box = h('textarea.auto', { id: 'b-' + k, rows: 1, value: values[k], oninput: () => { values[k] = box.value.replace(/\n/g, ' '); draw(); } });
      return [h('label', { htmlFor: 'b-' + k }, label), box];
    }));
}

/* ---------- projects ---------- */
async function newProject(title, scenes, script = '') {
  const p = { id: store.uid(), title, script, created: Date.now(), steady: true, cut: true, zoom: true, captions: true, lines: [], scenes: scenes.map((s) => ({ id: store.uid(), big: '', note: '', ...s })) };
  await store.put('projects', p);
  go('projects', () => project(p.id));
}
const opened = new Set(); // scenes with their Change panel open
const ready = (s) => s.clip && (s.mode === 'talk' || s.voice);
async function projects() {
  const list = (await store.all('projects')).sort((a, b) => b.created - a.created);
  return screen_('Projects', h('p', {}, 'Videos you are working on.'), list.length > 0 && h('button.wide', { onclick: safe(() => newProject('New video', [{ mode: 'talk', line: '' }])) }, 'Start an empty video'),
    list.length ? h('div.list', {}, list.map((p) => h('button.card', { onclick: () => go('projects', () => project(p.id)) },
      h('strong', {}, p.title), h('span', {}, `${p.scenes.filter(ready).length} of ${p.scenes.length} scenes filmed`), h('div.done-bar', { 'aria-hidden': 'true' }, p.scenes.map((s) => h('i' + (ready(s) ? '.on' : '')))), p.final && h('em', {}, 'Video made'))))
      : [empty('Nothing here yet', 'Pick a template and film your first video.'), h('button.primary.wide', { onclick: () => go('templates') }, 'See templates')]);
}
async function addClip(blob, name, kind = 'video', rotate = 0) {
  const info = await inspect(blob).catch(() => { throw new Error('This clip could not be opened.'); });
  if (kind === 'video' && !info.w) throw new Error('This file has no picture.');
  const c = { id: store.uid(), blob, name, kind, rotate, created: Date.now(), ...info };
  await store.put('clips', c);
  note(`Clip: ${info.w}x${info.h}, ${info.dur.toFixed(1)}s, ${(blob.size / 1e6).toFixed(1)} MB, sound ${info.sound ? 'yes' : 'no'}`);
  return c;
}
const pick = (onfile, label) => h('label.btn', {}, label, h('input.file', { type: 'file', accept: 'video/*', onchange: safe(async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) await onfile(f); }) }));

async function project(id) {
  const p = await store.get('projects', id);
  if (!p) { tab = 'projects'; page = null; return projects(); }
  const clips = Object.fromEntries((await store.all('clips')).map((c) => [c.id, c]));
  for (const s of p.scenes) { if (!clips[s.clip]) s.clip = ''; if (!clips[s.voice]) s.voice = ''; }
  p.steady ??= true;
  const save = () => store.put('projects', p), redo = async () => { await save(); if (tab === 'projects') await show(); };
  const record = async (jobs) => {
    for (const { s, what } of jobs) {
      const n = p.scenes.indexOf(s) + 1;
      const got = await take({ what, line: s.line || (what === 'voice' ? 'Say what you like.' : ''), hint: s.note, camera: what === 'clip' ? (s.mode === 'talk' ? 'user' : 'environment') : '',
        label: `Scene ${n} of ${p.scenes.length} · ${what === 'voice' ? 'Voice' : s.mode === 'talk' ? 'On camera' : 'Footage'}` });
      if (!got) break;
      const c = await addClip(got.blob, `${p.title} ${n}`, what === 'voice' ? 'voice' : 'video', got.rotate);
      s[what] = c.id; clips[c.id] = c; await save();
    }
    close(); await redo();
  };
  const todo = p.scenes.flatMap((s) => [!s.clip && { s, what: 'clip' }, s.mode === 'voice' && !s.voice && { s, what: 'voice' }]).filter(Boolean);
  const guard = (fn) => safe(async (...a) => { if (busy) return toast('Wait for the video to finish first.'); try { await fn(...a); } catch (e) { close(); await show(); throw e; } });

  const scene = (s, i) => {
    const c = clips[s.clip], v = clips[s.voice];
    const gapText = () => (blanks(s.line).length ? 'Fill in: ' + blanks(s.line).join(', ') : ''), gap = h('p.warn', {}, gapText());
    const words = h('p.say', {}, s.line || 'No line yet. Tap Change to add one.');
    return h('section.scene' + (ready(s) ? '.done' : ''), {},
      h('div.head', {}, h('b.num', { 'aria-hidden': 'true' }, ready(s) ? '✓' : i + 1), h('h2', {}, `Scene ${i + 1}`), h('span', {}, ready(s) ? 'Filmed' : s.mode === 'talk' ? 'On camera' : 'Voiceover')),
      words, s.note && h('p.hint', {}, s.note), gap,
      c && h('video', { src: link(c.blob) + '#t=0.1', controls: true, playsInline: true, preload: 'metadata', style: c.rotate ? `transform:rotate(${c.rotate}deg) scale(${c.rotate % 180 ? 0.56 : 1})` : '' }),
      c && s.mode === 'talk' && !c.sound && h('p.warn', {}, 'This clip has no sound.'),
      h('div.row', {},
        h('button.film', { onclick: guard(() => record([{ s, what: 'clip' }])) }, c ? 'Film again' : 'Film'),
        pick(async (f) => { s.clip = (await addClip(f, f.name)).id; await redo(); }, 'From Photos')),
      s.mode === 'voice' && [v && h('audio', { src: link(v.blob), controls: true }), h('button.wide.film', { onclick: guard(() => record([{ s, what: 'voice' }])) }, v ? 'Record voice again' : 'Record your voice')],
      h('details', { open: opened.has(s.id), ontoggle: (e) => { opened[e.target.open ? 'add' : 'delete'](s.id); } }, h('summary', {}, 'Change'),
        h('label', { htmlFor: 'l-' + s.id }, 'What you say'),
        h('textarea', { id: 'l-' + s.id, rows: 3, value: s.line, onchange: safe(async (e) => { s.line = e.target.value; words.textContent = s.line; gap.textContent = gapText(); await save(); }) }),
        h('label', { htmlFor: 't-' + s.id }, 'Big text on the video (optional)'),
        h('input', { type: 'text', id: 't-' + s.id, value: s.big, onchange: safe(async (e) => { s.big = e.target.value; await save(); }) }),
        h('div.chips', {}, [['talk', 'On camera'], ['voice', 'Voiceover']].map(([m, n]) => h('button', { 'aria-pressed': String(s.mode === m), onclick: safe(async () => { s.mode = m; await redo(); }) }, n))),
        h('div.tools', {},
          Object.values(clips).some((x) => x.kind === 'video') && h('button', { onclick: () => go('projects', () => choose(p, s, clips)) }, 'Use a clip from Media'),
          c && h('button', { onclick: safe(async () => { c.rotate = ((c.rotate || 0) + 90) % 360; await store.put('clips', c); await redo(); }) }, 'Rotate clip'),
          i > 0 && h('button', { onclick: safe(async () => { p.scenes.splice(i - 1, 0, ...p.scenes.splice(i, 1)); await redo(); }) }, 'Move up'),
          h('button', { onclick: safe(async () => { p.scenes.splice(i + 1, 0, { id: store.uid(), mode: s.mode, line: '', note: '', big: '' }); await redo(); }) }, 'Add a scene below'),
          p.scenes.length > 1 && sureButton('Delete scene', safe(async () => { p.scenes.splice(i, 1); await redo(); })))));
  };
  const toggle = (k, name, about) => h('label.toggle', {}, h('span', {}, name, h('small', {}, about)), h('input', { type: 'checkbox', checked: p[k], onchange: safe(async (e) => { p[k] = e.target.checked; await save(); }) }));
  const final = clips[p.final];
  const status = h('p.status', { role: 'status' }), bar = h('progress', { max: 1, value: 0, hidden: true });
  const make = guard(async () => {
    const parts = p.scenes.filter(ready).map((s) => ({ clip: clips[s.clip], voice: s.mode === 'voice' ? clips[s.voice].blob : null, big: s.big, id: s.id, line: s.line }));
    if (!parts.length) return toast('Record at least one scene first.');
    busy = true; const lock = await navigator.wakeLock?.request('screen').catch(() => null), began = performance.now();
    try {
      status.textContent = 'Cutting the quiet parts...';
      const cuts = await plan(parts, { cut: p.cut });
      const key = JSON.stringify([p.cut, settings.model, parts.map((x) => [x.clip.id, !!x.voice, x.line, p.scenes.find((s) => s.id === x.id).voice])]);
      if (p.captions && p.key !== key) {
        const words = await listen(await speech(cuts.pcm), settings.model, (t) => { status.textContent = t; });
        p.lines = captionLines(words, parts.map((x) => x.line).join(' ')); p.key = key; await save();
      }
      let still = [];
      if (p.steady) {
        status.textContent = 'Steadying the picture...'; bar.hidden = false;
        still = await steady(parts, cuts.segs, (x) => { bar.value = x; }).catch((e) => { note(`Steady failed: ${e.message}`); toast('The shake could not be removed this time.'); return []; });
        note('Shake: ' + still.map((x) => (x ? `${x.shake.toFixed(1)} (zoom ${x.zoom.toFixed(2)})` : '-')).join(', '));
      }
      status.textContent = 'Making your video. Keep this screen open.'; bar.hidden = false;
      const blob = await render(parts, cuts, { lines: p.captions ? p.lines : [], look: settings.look, zoom: p.zoom, still, onProgress: (x) => { bar.value = x; } });
      const c = await addClip(blob, p.title, 'final'), before = p.final;
      p.final = c.id; await save(); if (before) await store.del('clips', before);
      note(`Video made: ${parts.length} scenes, ${cuts.segs.length} cuts, ${(cuts.frames / 30).toFixed(0)}s long, took ${((performance.now() - began) / 1000).toFixed(0)}s`);
    } finally { busy = false; lock?.release?.().catch(() => {}); }
    await show(); $('final')?.scrollIntoView({ block: 'center' });
  });
  return screen_(p.title, back('Projects', 'projects'),
    h('p', {}, todo.length ? `${p.scenes.filter(ready).length} of ${p.scenes.length} scenes filmed` : final ? 'Your video is ready.' : 'All filmed. Now make the video.'),
    h('div.done-bar', { 'aria-hidden': 'true' }, p.scenes.map((s) => h('i' + (ready(s) ? '.on' : '')))),
    todo.length ? h('button.primary.wide', { id: 'record-all', onclick: guard(() => record(todo)) }, !p.scenes.some((s) => s.clip) ? 'Start filming' : 'Film the rest') : null,
    p.scenes.map(scene),
    h('section', { id: 'finish' }, h('h2', {}, 'Make the video'),
      toggle('steady', 'Steady shaky video', 'Zooms in a little to make room'), toggle('cut', 'Cut quiet gaps', 'Removes pauses before, after and between words'), toggle('zoom', 'Zoom on cuts', 'A small zoom that hides each cut'), toggle('captions', 'Captions', 'Added from your voice'),
      todo.length > 0 && h('p.hint', {}, 'Scenes you have not filmed get left out.'),
      h('button.wide' + (todo.length ? '' : '.primary'), { id: 'make', onclick: make }, final ? 'Make the video again' : 'Make the video'), status, bar,
      final && h('div', { id: 'final' }, h('video', { src: link(final.blob), controls: true, playsInline: true }), h('button.primary.wide', { onclick: () => share(final) }, 'Save to Photos'), h('p.hint', {}, 'In the next menu, tap Save Video.')),
      final && p.lines.length > 0 && h('details', {}, h('summary', {}, 'Fix captions'), p.lines.map((l) => h('input', { type: 'text', value: l.text, 'aria-label': `Caption at ${l.start.toFixed(1)} seconds`, onchange: safe(async (e) => { l.text = e.target.value; await save(); }) })), h('p.hint', {}, 'After fixing, tap Make the video again.'))),
    h('label', { htmlFor: 'p-title' }, 'Video name'), h('input', { type: 'text', id: 'p-title', value: p.title, onchange: safe(async (e) => { p.title = e.target.value.trim() || 'New video'; await save(); }) }),
    sureButton('Delete project', safe(async () => { await store.del('projects', id); go('projects'); })));
}
function choose(p, s, clips) {
  return screen_('Choose a clip', h('button.back', { onclick: () => go('projects', () => project(p.id)) }, '‹ ' + p.title),
    h('div.grid', {}, Object.values(clips).filter((c) => c.kind === 'video').sort((a, b) => b.created - a.created).map((c) => h('button.card', { onclick: safe(async () => { s.clip = c.id; await store.put('projects', p); go('projects', () => project(p.id)); }) },
      h('video', { src: link(c.blob) + '#t=0.1', muted: true, playsInline: true, preload: 'metadata' }), h('strong', {}, c.name), h('span', {}, time(c.dur))))));
}
async function share(c) {
  const file = new File([c.blob], (c.name.replace(/[^\w -]+/g, '').trim() || 'video') + '.mp4', { type: 'video/mp4' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); note('Save menu opened and closed'); } catch (e) { if (e.name !== 'AbortError') oops(new Error('The save menu did not open.')); }
  } else h('a', { href: link(file), download: file.name }).click();
}

/* ---------- media ---------- */
async function media() {
  const [list, ps] = [(await store.all('clips')).sort((a, b) => b.created - a.created), await store.all('projects')];
  const used = new Set(ps.flatMap((p) => [p.final, ...p.scenes.flatMap((s) => [s.clip, s.voice])]));
  return screen_('Media', h('p', {}, list.length ? `${list.length} clips, ${Math.round(list.reduce((n, c) => n + c.blob.size, 0) / 1e6)} MB on this phone` : 'Product shots and other clips you can use in any project.'),
    pick(async (f) => { await addClip(f, f.name); await show(); }, 'Add from Photos'),
    list.length ? h('div.grid', {}, list.map((c) => h('div.card', {}, c.kind === 'voice' ? h('audio', { src: link(c.blob), controls: true }) : h('video', { src: link(c.blob) + '#t=0.1', controls: true, playsInline: true, preload: 'metadata' }),
      h('strong', {}, c.name), h('span', {}, [{ voice: 'Voice', final: 'Finished video', video: 'Clip' }[c.kind], time(c.dur), used.has(c.id) ? 'in a project' : ''].filter(Boolean).join(' · ')),
      c.kind !== 'voice' && h('button', { onclick: () => share(c) }, 'Save to Photos'), sureButton('Delete', safe(async () => { await store.del('clips', c.id); await show(); })))))
      : empty('No clips yet', 'Everything you record also shows up here.'));
}

/* ---------- settings ---------- */
function settingsPage() {
  const select = (key, label, options) => [h('label', { htmlFor: 's-' + key }, label), h('select', { id: 's-' + key, onchange: (e) => { settings[key] = e.target.value; saveSettings(); } },
    options.map(([v, n]) => h('option', { value: v, selected: String(settings[key]) === String(v) }, n)))];
  return screen_('Settings', !installed && h('p', {}, 'To keep this on your phone, tap Share, then Add to Home Screen.'),
    h('section', {}, select('look', 'Caption color', [['white', 'White'], ['yellow', 'Yellow'], ['green', 'Green']]),
      select('model', 'Caption quality', [['onnx-community/whisper-base.en_timestamped', 'Better'], ['onnx-community/whisper-tiny.en_timestamped', 'Faster']])),
    h('section', {}, h('h2', {}, 'Your videos stay on this phone'), h('p', {}, 'Scripts, clips and projects are only stored here. Deleting the app deletes them, so save finished videos to Photos.')),
    h('section', {}, h('h2', {}, 'If something goes wrong'), h('p', {}, 'Copy the results and paste them into the chat.'),
      h('button', { onclick: async (e) => { const b = e.target; try { await navigator.clipboard.writeText(results()); b.textContent = 'Copied'; } catch { b.textContent = 'Select the text below'; } } }, 'Copy results'), h('pre', { id: 'report' }, results())));
}

const PAGES = { scripts, templates, projects, media, settings: settingsPage };
$('tabs').append(...Object.entries(TABS).map(([k, n]) => h('button', { 'data-tab': k, onclick: () => go(k) }, h('em', { 'aria-hidden': 'true' }, h('i', { 'data-icon': k })), n)));
navigator.storage?.persist?.().catch(() => {});
const has = (n) => (n in window ? 'yes' : 'no');
note(`Opened v2. Video tools ${has('VideoEncoder')}, sound tools ${has('AudioEncoder')}, recorder ${has('MediaRecorder')}, ${(navigator.userAgent.match(/Version\/[\d.]+/) || ['no version'])[0]}`);
show().catch(oops);

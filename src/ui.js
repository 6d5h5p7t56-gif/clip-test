export const $ = (id) => document.getElementById(id);
// h('button.primary', {onclick}, 'Text') builds an element. Text is never treated as HTML.
export function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name);
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (k in el && !k.startsWith('aria')) el[k] = v; else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
  return el;
}
let timer;
export function toast(text) {
  $('toast').textContent = text; $('toast').hidden = false;
  clearTimeout(timer); timer = setTimeout(() => { $('toast').hidden = true; }, 4000);
}
// Deleting takes two taps, so nothing goes by accident.
export function sureButton(label, act) {
  let armed = false;
  const b = h('button.quiet.danger', { onclick: () => {
    if (armed) return act();
    armed = true; b.textContent = 'Tap again to delete';
    setTimeout(() => { armed = false; b.textContent = label; }, 3000);
  } }, label);
  return b;
}
export const time = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/* results log, kept between launches */
const log = JSON.parse(localStorage.getItem('log') || '[]');
const launch = Number(localStorage.getItem('launch') || 0) + 1;
localStorage.setItem('launch', launch);
export const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
export function note(text) {
  log.push(`Launch ${launch}${installed ? ' (home screen)' : ' (browser)'}: ${text}`);
  log.splice(0, log.length - 60);
  localStorage.setItem('log', JSON.stringify(log));
}
export const results = () => log.join('\n');

const defaults = { look: 'white', model: 'onnx-community/whisper-base.en_timestamped', size: 27 };
export const settings = { ...defaults, ...JSON.parse(localStorage.getItem('settings') || '{}') };
export const saveSettings = () => localStorage.setItem('settings', JSON.stringify(settings));

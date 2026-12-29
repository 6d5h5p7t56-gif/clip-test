// Turns a written script into short scenes that are easy to read on camera.
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const LABEL = /^(?:(?:scene|part|section|shot|step)\s*\d*|hook|intro|outro|body|main(?: point)?|cta|call to action|script|voice ?over|vo|talking|dialogue|ending|close)\s*(?:\([^)]*\))?\s*[:\-–—]\s*/i;
const ONLY_LABEL = /^(?:(?:scene|part|section|shot|step)\s*\d*|hook|intro|outro|body|cta|call to action|script|voice ?over|ending)\s*(?:\([^)]*\))?\s*:?$/i;
const NOTE = /^(?:b-?roll|visuals?|on ?-?screen(?: text)?|text on screen|show|camera|note|shot list|sfx|music|caption|hashtags?|title|length|duration)\s*[:\-–—]\s*/i;

// Scripts written as  [WHAT TO SHOW] "what to say"  keep the two apart. Blanks inside the speech, like [PRICE], stay.
function quoted(text) {
  const scenes = [];
  let notes = [], big = '';
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (/^(?:note|series|format)\s*:/i.test(line)) continue;
    const said = [], after = [];
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '[') {
        let depth = 1, j = i + 1;
        for (; j < line.length && depth; j++) depth += line[j] === '[' ? 1 : line[j] === ']' ? -1 : 0;
        const what = line.slice(i + 1, depth ? j : j - 1).trim(), shown = what.match(/^text on ?-?screen\s*:\s*["“]?(.+?)["”]?$/i);
        if (shown) big = shown[1]; else (said.length ? after : notes).push(what);
        i = j - 1;
      } else if (/["“]/.test(line[i])) {
        // The speech ends at the last quote mark before any direction that follows it.
        const rest = line.slice(i + 1), end = rest.match(/^(.*?)["”]\s*(?=\[(?![^\]]*\][^\[]*["”]\s*$)|$)/) || rest.match(/^(.*)["”]/);
        const words = end ? end[1] : rest;
        said.push(words.trim());
        i += words.length + 1;
      }
    }
    const say = said.filter(Boolean).join(' ');
    if (say) { scenes.push({ line: say, note: [...notes, ...after].map(tidy).join(' · '), ...(big && { big }) }); notes = []; big = ''; }
  }
  return scenes;
}
const tidy = (s) => (s === s.toUpperCase() ? s[0] + s.slice(1).toLowerCase() : s);
export const blanks = (s) => s.match(/\[[^\]]+\]/g) || [];

export function toScenes(input, max = 32) {
  const text = input.replace(/\r/g, '').replace(/\\([\[\]"$*_.!-])/g, '$1');
  if ((text.match(/^\s*(?:\[.*?\]|HOOK|END|VERDICT|REVEAL)?[^"“\n]*["“].+["”].*$/gm) || []).length >= 3 && /^\s*(?:HOOK|END)\b|^\s*\[/m.test(text)) return quoted(text);
  const scenes = [];
  let notes = [];
  for (const raw of text.split('\n')) {
    let line = raw.replace(/^\s*(?:#{1,6}\s+|>\s*|[-*•]\s+)/, '').replace(/\*\*|__/g, '').trim();
    if (!line || /^[-_=*]{3,}$/.test(line) || ONLY_LABEL.test(line)) continue;
    if (NOTE.test(line)) { notes.push(line); continue; }
    // Directions in brackets become a note, not something to read out.
    line = line.replace(/\[([^\]]+)\]|\(((?:show|cut|b-?roll|zoom|point|hold|camera|text|visual)[^)]*)\)/gi, (_, a, b) => { notes.push(a || b); return ' '; });
    line = line.replace(LABEL, '').replace(/^["“]|["”]$/g, '').replace(/\s+/g, ' ').trim();
    if (!line) continue;
    let cur = '';
    const add = () => { if (cur) { scenes.push({ line: cur, note: notes.join(' · ') }); notes = []; cur = ''; } };
    for (const s of line.match(/.+?(?:[.!?]+["”']?(?=\s|$)|$)/g).map((x) => x.trim()).filter(Boolean)) {
      if (cur && words(cur) + words(s) > max) add();
      cur = cur ? `${cur} ${s}` : s;
    }
    add();
  }
  if (notes.length && scenes.length) { const l = scenes.at(-1); l.note = [l.note, ...notes].filter(Boolean).join(' · '); }
  return scenes;
}

// About 2.6 words a second is a natural quick TikTok pace.
export const seconds = (scenes) => Math.round(scenes.reduce((n, s) => n + words(s.line || ''), 0) / 2.6);

// A bundle copied from the private script page, or null if this is just one script.
export function readBundle(text) {
  const at = text.indexOf('{"clipscripts":');
  if (at < 0) return null;
  const list = JSON.parse(text.slice(at)).clipscripts;
  if (!Array.isArray(list)) throw new Error('No scripts were found in what you pasted.');
  return list.filter((s) => s && s.id && s.title && s.text).map((s) => ({
    id: 'hq-' + String(s.id), title: String(s.title), text: String(s.text), film: String(s.film || ''), series: String(s.series || ''), status: String(s.status || ''), from: 'Headquarters',
  }));
}

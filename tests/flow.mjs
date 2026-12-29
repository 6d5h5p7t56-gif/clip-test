import { chromium } from 'playwright-core';
setTimeout(() => { console.log('TIMED OUT'); process.exit(1); }, 75000);
const b = await chromium.launch({ executablePath: process.env.EXE || '/usr/bin/google-chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const c = await b.newContext({ viewport: { width: 440, height: 956 }, acceptDownloads: true, permissions: ['camera', 'microphone', 'clipboard-write', 'clipboard-read'] });
const p = await c.newPage();
p.setDefaultTimeout(8000);
let bad = 0;
const ok = (name, yes, extra = '') => { if (!yes) bad++; console.log(yes ? 'PASS' : 'FAIL', name, extra); };
p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text().slice(0, 300)));
p.on('pageerror', (e) => { bad++; console.log('pageerror:', e.message); });
const shot = (n) => p.screenshot({ path: `/tmp/s-${n}.png` });
const tab = (n) => p.click(`#tabs button:has-text("${n}")`);
await p.goto(process.env.URL || 'http://localhost:4173/');
await p.waitForSelector('.steps'); await shot('scripts0');

// Scripts copied from the private page (made-up samples)
const text = (t) => `${t}\n\nSeries: Tips\n\nHOOK — "And so, my fellow Americans."\n\n\\[SHOW THE DESK\\] "Ask not what your country can do for you."\n\n\\[TEXT ON SCREEN: "A OR B?"\\] "It costs \\[PRICE\\]."\n\nEND — "Follow for more."`;
const bundle = JSON.stringify({ clipscripts: [{ id: 'a', title: 'Desk tip', film: '2027-01-02', series: 'Tips', status: 'Scripted', text: text('Desk tip') }, { id: 'b', title: 'Old one', film: '2026-01-02', series: 'Tips', status: 'Posted', text: text('Old one') }] });
await p.evaluate((t) => navigator.clipboard.writeText(t), bundle);
await p.click('text=Paste a script'); await p.waitForSelector('.card');
ok('scripts pasted, posted one hidden', (await p.locator('.card').count()) === 1); await shot('scripts1');
await p.click('.card'); await p.waitForSelector('.lines');
ok('script scenes', (await p.locator('.lines li').count()) === 4); ok('blank flagged', (await p.textContent('.warn')).includes('[PRICE]')); await shot('script');
await p.click('.modes button:has-text("Mix")'); await p.waitForSelector('#record-all'); await shot('project');

// Record: camera scene, footage, voice, footage, voice, camera scene
await p.click('.scene summary >> nth=1'); await p.waitForTimeout(200); await p.locator('.scene >> nth=1').scrollIntoViewIfNeeded(); await shot('change');
await p.click('#record-all');

for (let i = 0; i < 6; i++) {
  if (i) await p.waitForTimeout(1200);
  await p.waitForSelector('#cam[data-phase=ready]').catch(async () => { await shot('dbg'); console.log(i, await p.evaluate(() => [document.querySelector('#cam').hidden, document.querySelector('#cam').dataset.phase, document.querySelector('#cam-label').textContent, document.querySelector('#toast').textContent, localStorage.log])); process.exit(1); }); await p.waitForTimeout(400);
  if (i === 0) await shot('cam'); if (i === 2) await shot('voice');
  await p.click('#rec'); await p.waitForTimeout(1600); await p.click('#rec');
  await p.waitForSelector('#cam[data-phase=review]'); await p.waitForTimeout(300); if (i === 1) await shot('review');
  if (i === 0) { await p.click('#retake'); await p.waitForSelector('#cam[data-phase=ready]'); await p.click('#rec'); await p.waitForTimeout(1600); await p.click('#rec'); await p.waitForSelector('#cam[data-phase=review]'); }
  await p.click('#keep'); await p.waitForTimeout(300);
}
await p.waitForSelector('#cam', { state: 'hidden' });
ok('all scenes ready', (await p.locator('.scene.done').count()) === 4);

// Real speech in scene 1, then make the video
const files = p.locator('.scene input[type=file]');
await files.nth(0).setInputFiles('/tmp/gap.mp4'); await p.waitForTimeout(1200);
const make = async (name) => {
  const t = Date.now(); await p.click('#make');
  await p.waitForFunction(() => document.querySelector('#final') && !document.querySelector('progress:not([hidden])') || !document.querySelector('#toast').hidden, null, { timeout: 240000 });
  if (!(await p.isVisible('#final'))) return ok(name, false, await p.textContent('#toast'));
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#final button')]); await d.saveAs(`/tmp/${name}.mp4`);
  ok(name, true, `${((Date.now() - t) / 1000).toFixed(1)}s`);
};
await make('out-mix'); await shot('final');
console.log('captions:', await p.$$eval('#finish details input', (x) => x.map((i) => i.value)));

await p.reload(); await p.waitForTimeout(800);
await tab('Projects'); await p.waitForSelector('.card'); ok('project kept after reload', (await p.textContent('.card')).includes('Video made')); await shot('projects');
await tab('Media'); await p.waitForSelector('.grid'); await p.waitForTimeout(600); await shot('media');
await tab('Templates'); await p.waitForSelector('.tpl'); await shot('templates');
const said = [];
for (const n of await p.$$eval('.tpl strong', (x) => x.map((i) => i.textContent))) {
  await p.click(`.tpl:has(strong:text-is("${n}"))`); await p.waitForSelector('.lines li');
  for (const i of [0, 1]) { await p.click(`.chips button >> nth=${i}`); await p.waitForSelector(`.chips button:nth-child(${i + 1})[aria-pressed=true]`); said.push(`\n${n} ${i + 1}\n` + (await p.$$eval('.lines li', (x) => x.map((l) => l.firstChild.textContent).join('\n')))); }
  await p.click('.back'); await p.waitForSelector('.tpl');
}
ok('24 full scripts, no blanks', said.length === 24 && !/[[\]{}]|undefined|\.\./.test(said.join())); if (process.env.SHOW) console.log(said.join('\n'));
await p.click('.tpl >> nth=1'); await p.fill('#b-app', '') ; ok('an emptied blank is marked', (await p.textContent('.lines')).includes('[App name]')); await p.fill('#b-app', 'NotchThing'); ok('blanks fill in', (await p.textContent('.lines')).includes('It is called NotchThing')); await shot('template');
await p.click('text=Film this video'); await p.waitForSelector('#record-all'); ok('project from template', (await p.inputValue('#p-title')) === 'App you need: NotchThing');
await tab('Settings'); await shot('settings'); console.log(await p.textContent('#report'));
const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok('no sideways scroll', wide <= 0);
await b.close(); console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);

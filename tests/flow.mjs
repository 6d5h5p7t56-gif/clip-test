import { chromium } from 'playwright-core';
const exe = process.env.EXE || '/usr/bin/google-chrome';
const b = await chromium.launch({ executablePath: exe, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const c = await b.newContext({ viewport: { width: 440, height: 956 }, acceptDownloads: true, permissions: ['camera', 'microphone', 'clipboard-write', 'clipboard-read'] });
const p = await c.newPage();
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('console:', m.text().slice(0, 300)));
p.on('pageerror', (e) => console.log('pageerror:', e.message));
const st = (id) => p.textContent('#' + id);
await p.goto('http://localhost:4173/');
await p.screenshot({ path: '/tmp/shot1.png', fullPage: true });
await p.click('#open-cam'); await p.waitForTimeout(1500);
await p.click('#rec'); await p.waitForTimeout(3000);
await p.screenshot({ path: '/tmp/shot2.png' });
await p.click('#rec'); await p.waitForTimeout(2000);
console.log('record:', await st('clip-status'));
for (const f of ['land', 'port']) {
  await p.setInputFiles('#file', `/tmp/${f}.mp4`); await p.waitForTimeout(800);
  await p.click('#export');
  await p.waitForFunction(() => !document.querySelector('#export').disabled, null, { timeout: 40000 });
  console.log(f, 'export:', await st('exp-status'));
  if (await p.isVisible('#save')) { const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]); await d.saveAs(`/tmp/out-${f}.mp4`); }
}
await p.reload(); await p.waitForTimeout(1200);
console.log('after reload:', await st('clip-status'));
await p.screenshot({ path: '/tmp/shot3.png', fullPage: true });
console.log(await st('report'));
await b.close();

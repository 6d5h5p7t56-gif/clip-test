import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
await Promise.all(['tiny', 'base'].map(async (m) => {
  const p = await (await b.newContext({ viewport: { width: 440, height: 956 }, acceptDownloads: true })).newPage();
  p.on('console', (x) => x.type() === 'error' && console.log(m, 'console:', x.text().slice(0, 300)));
  p.on('requestfailed', (r) => r.url().startsWith('blob') || console.log(m, 'request failed', r.url()));
  await p.goto('http://localhost:4173/');
  await p.setInputFiles('#file', '/tmp/talk.mp4'); await p.waitForTimeout(700);
  await p.selectOption('#model', `onnx-community/whisper-${m}.en_timestamped`);
  await p.click('#caption');
  await p.waitForFunction(() => /ready|not work|No speech/.test(document.querySelector('#cap-status').textContent), null, { timeout: 50000 }).catch(() => {});
  console.log(m, await p.textContent('#cap-status'), await p.$$eval('#lines input', (l) => l.map((i) => i.value + ' @' + i.getAttribute('aria-label').match(/[\d.]+/)[0]).join(' | ')));
  if (m === 'tiny') {
    await p.click('#export');
    await p.waitForSelector('#save', { timeout: 40000 });
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]); await d.saveAs('/tmp/out-talk.mp4');
  }
  console.log(await p.textContent('#report'));
}));
await b.close();

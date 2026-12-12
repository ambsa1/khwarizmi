// full walkthrough of the school book (checklist of مسار-الطفل-والتنفيذ.md) with screenshots
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('C:/Users/ambsa/عمران/app/tools/x.mjs');
const { chromium } = require('../../v2/tests/node_modules/playwright');
const out = process.argv[2], tag = process.argv[3] || 'm', base = process.argv[4] || 'http://127.0.0.1:5186/';
const book = JSON.parse(fs.readFileSync('C:/Users/ambsa/عمران/app/public/school-data/g5-science/book.json', 'utf8'));
const vp = tag === 'm' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: tag === 'm' ? 2 : 1, locale: 'ar' });
const pg = await ctx.newPage(); const errs = []; const log = [];
pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const shot = n => pg.screenshot({ path: `${out}/w-${n}-${tag}.png` });
const ok = (c, m) => log.push((c ? 'PASS ' : 'FAIL ') + m);
const st = () => pg.evaluate(() => [...document.querySelectorAll('.stage')].slice(0, 4).map(e => e.dataset.stage + ':' + e.className.split(' ').filter(c => ['done','current','open','locked'].includes(c)).join('')).join(' '));
const open = async id => { await pg.locator(`.stage[data-stage="${id}"] .stage-card`).click(); };

await pg.goto(base + '?demo=guest&grade=5&g=f&screen=book', { waitUntil: 'load' }); await pg.waitForSelector('.stage-card'); await pg.waitForTimeout(600);
ok((await st()).startsWith('e1:current d1:locked d2:locked'), 'new book: only the explainer is open — ' + await st());
await open('d1'); await pg.waitForTimeout(300);
ok(await pg.locator('.stage-toast').count() === 1, 'tapping a locked lesson shakes it and shows the message'); await shot('locked');

await open('e1'); await pg.waitForSelector('.explain-stage'); await pg.waitForTimeout(1500);
ok(await pg.locator('.ex-skip').count() === 0, 'first time: no skip button');
await pg.evaluate(() => { document.querySelector('audio').currentTime = 60; }); await pg.waitForTimeout(400);
const t1 = await pg.evaluate(() => document.querySelector('audio').currentTime);
ok(t1 < 10, `first time: jumping forward is refused (now ${t1.toFixed(1)} s)`);
await pg.evaluate(() => { document.querySelector('audio').playbackRate = 8; }); await pg.waitForTimeout(3500);
await pg.locator('.ex-play').click(); await pg.waitForTimeout(300); const pos = await pg.evaluate(() => document.querySelector('audio').currentTime);
await pg.locator('.ex-btn').first().click(); await pg.waitForSelector('.stage-card'); await pg.waitForTimeout(500);
ok((await st()).includes('d1:locked'), `leaving mid-way (${pos.toFixed(1)} s): lesson 1 stays locked`);
await open('e1'); await pg.waitForSelector('.explain-stage'); await pg.waitForTimeout(1200);
const res = await pg.evaluate(() => document.querySelector('audio').currentTime);
ok(Math.abs(res - (pos - 2)) < 2.5, `coming back resumes 2 s before the saved point (saved ${pos.toFixed(1)}, resumed ${res.toFixed(1)})`);
await pg.evaluate(() => { document.querySelector('audio').playbackRate = 12; });
await pg.waitForSelector('.start-btn', { timeout: 40000 }).catch(() => {});
ok(await pg.locator('.start-btn').count() === 1, 'the end of the narration shows «لنبدأ»'); await shot('explain-end');
await pg.locator('.start-btn').click(); await pg.waitForTimeout(1500); console.log('AFTER START:', errs.join(' || ').slice(0, 1500)); await pg.screenshot({ path: out + '/dbg.png' }); await pg.waitForSelector('.lesson-panel'); await pg.waitForTimeout(700);

async function answerChoice(answer, wrongFirst = 0) {
  for (let k = 0; k < wrongFirst; k++) { await pg.locator('.qcard:not(:disabled)').filter({ hasNotText: answer }).first().click(); await pg.waitForTimeout(400); }
  await pg.locator('.qcard', { hasText: answer }).first().click(); await pg.waitForTimeout(1300);
}
async function solve(q, n, l) {
  if (q.type === 'رتّب') { await shot(`${l}-q${n}-order`); for (const x of q.order) { await pg.locator('.q-cards.pool .qcard', { hasText: x }).first().click(); await pg.waitForTimeout(160); } await pg.waitForTimeout(1300); }
  else if (q.type === 'الشاذة') { await answerChoice(q.odd); await answerChoice(q.reason); }
  else if (q.type === 'صنّف') { await shot(`${l}-q${n}-classify`); for (const g of q.groups) for (const x of g.items) { await pg.locator('.q-cards.pool .qcard', { hasText: x }).first().click(); await pg.locator('.bin', { hasText: g.name }).click(); await pg.waitForTimeout(220); } await pg.waitForTimeout(1300); }
  else if (q.type === 'وصّل') { await shot(`${l}-q${n}-match`); for (const [a, c] of q.pairs) { await pg.locator('.match-col').first().locator('.qcard', { hasText: a }).click(); await pg.locator('.match-col').nth(1).locator('.qcard', { hasText: c }).click(); await pg.waitForTimeout(220); } await pg.waitForTimeout(1300); }
  else {
    if (n === 3) { for (let k = 0; k < 3; k++) { await pg.locator('.qcard:not(:disabled)').filter({ hasNotText: q.answer }).first().click().catch(() => {}); await pg.waitForTimeout(400); } await shot(`${l}-q3-reveal`);
      ok(await pg.locator('.help-box.explain').count() === 1 && await pg.locator('.qcard.glow').count() === 1, `${l} q3: after three wrong tries the right card glows with the short explanation`); }
    await answerChoice(q.answer);
  }
}

const L1 = book.lessons.d1;
await shot('d1-play'); await answerChoice(L1.play.answer, 2);
ok(await pg.locator('.lesson-steps .now em').textContent() === 'الشرح', 'play: solved after two wrong tries, the cards stage starts');
await pg.locator('.ex-btn').click(); await pg.waitForSelector('.stage-card'); await pg.waitForTimeout(400);
await open('d1'); await pg.waitForSelector('.lesson-panel'); await pg.waitForTimeout(600);
ok(await pg.locator('.lesson-steps .now em').textContent() === 'لعب', 'leaving mid-lesson: the lesson starts again from the first stage');
await answerChoice(L1.play.answer); await shot('d1-cards');
for (let i = 0; i < L1.cards.length; i++) { await pg.locator('.btn-next').click(); await pg.waitForTimeout(450); }
await pg.waitForSelector('.pull-handle'); await pg.waitForTimeout(500); await shot('d1-lab');
const h = await pg.locator('.pull-handle').boundingBox();
await pg.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await pg.mouse.down();
for (let k = 1; k <= 10; k++) { await pg.mouse.move(h.x + h.width / 2, h.y + h.height / 2 + k * 8); await pg.waitForTimeout(30); }
await pg.waitForTimeout(300); await shot('d1-lab-inhale'); await pg.mouse.up(); await pg.waitForTimeout(1600);
ok(await pg.locator('.lab-result').count() === 1, 'lab 1: one full breath shows the result line: ' + ((await pg.locator('.lab-result p').textContent().catch(() => '')) || '').slice(0, 30));
await shot('d1-lab-result'); await pg.locator('.lab-result .btn-next').click(); await pg.waitForTimeout(600);
for (let i = 0; i < L1.challenge.length; i++) await solve(L1.challenge[i], i + 1, 'd1');
await pg.waitForSelector('.summary'); await shot('d1-summary'); await pg.locator('.btn-next').click(); await pg.waitForSelector('.lesson-done'); await pg.waitForTimeout(900); await shot('d1-done');
ok((await pg.locator('.lesson-done h2').textContent()).includes('أحسنتِ'), 'achievement screen, girl form: ' + await pg.locator('.lesson-done h2').textContent());
await pg.locator('.lesson-done .btn-next').click(); await pg.waitForSelector('.stage-card'); await pg.waitForTimeout(900);
ok((await st()).includes('d1:done d2:current'), 'lesson 1 complete, lesson 2 opens — ' + await st()); await shot('book-after-d1');

await open('d2'); await pg.waitForSelector('.lesson-panel'); await pg.waitForTimeout(500);
const L2 = book.lessons.d2; await answerChoice(L2.play.answer);
for (let i = 0; i < L2.cards.length; i++) { await pg.locator('.btn-next').click(); await pg.waitForTimeout(450); }
await pg.waitForSelector('.morsel'); await pg.waitForTimeout(600); await shot('d2-lab');
await pg.locator('.jstation').nth(3).dispatchEvent('click'); await pg.waitForTimeout(500);
ok(await pg.locator('.q-cards.six').count() === 0, 'lab 2: a wrong station sends the morsel back');
for (let i = 0; i < L2.lab.stations.length; i++) {
  const m = await pg.locator('.morsel').boundingBox(), s = await pg.locator('.jstation circle').nth(i).boundingBox();
  const mx = m.x + m.width / 2, my = m.y + m.height / 2, sx = s.x + s.width / 2, sy = s.y + s.height / 2;
  await pg.mouse.move(mx, my); await pg.mouse.down();
  for (let k = 1; k <= 8; k++) { await pg.mouse.move(mx + (sx - mx) * k / 8, my + (sy - my) * k / 8); await pg.waitForTimeout(25); }
  await pg.mouse.up(); await pg.waitForTimeout(700);
  if (await pg.locator('.q-cards.six').count() === 0) { log.push(`FAIL lab 2: station ${i + 1} not reached by dragging`); break; }
  if (i === 0) { await pg.locator('.q-cards.six .qcard').filter({ hasNotText: L2.lab.stations[0].card }).first().click(); await pg.waitForTimeout(500); }
  if (i === 4) await shot('d2-lab-st5');
  await pg.locator('.q-cards.six .qcard', { hasText: L2.lab.stations[i].card }).click(); await pg.waitForTimeout(700);
  if (i === 0) await shot('d2-lab-st1');
}
ok(await pg.locator('.lab-result').count() === 1, 'lab 2: all six stations done, closing line shown'); await shot('d2-lab-end');
await pg.locator('.lab-result .btn-next').click(); await pg.waitForTimeout(600);
for (let i = 0; i < L2.challenge.length; i++) await solve(L2.challenge[i], i + 1, 'd2');
await pg.waitForSelector('.summary'); await pg.locator('.btn-next').click(); await pg.waitForSelector('.lesson-done'); await pg.waitForTimeout(500);
await pg.locator('.lesson-done .btn-next').click(); await pg.waitForSelector('.stage-card'); await pg.waitForTimeout(800);
ok((await st()).includes('d2:done d3:locked'), 'lesson 2 complete; lesson 3 (not built) stays locked — ' + await st()); await shot('book-end');
await open('e1'); await pg.waitForSelector('.explain-stage'); await pg.waitForTimeout(1200);
ok(await pg.locator('.ex-skip').count() === 1, 'after completion the explainer can be skipped');
await b.close();
console.log(log.join('\n')); console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 10).join('\n') : 'no page errors');

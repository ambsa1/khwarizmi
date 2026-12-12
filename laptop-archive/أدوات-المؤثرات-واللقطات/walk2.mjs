// walkthrough of the redesigned lessons (predict, explore, lab, star game + mastery round, recall, mastery screen)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('C:/Users/ambsa/عمران/app/tools/x.mjs');
const { chromium } = require('../../v2/tests/node_modules/playwright');
const out = process.argv[2], tag = process.argv[3] || 'm', base = process.argv[4] || 'http://127.0.0.1:5186/';
const book = JSON.parse(fs.readFileSync('C:/Users/ambsa/عمران/app/public/school-data/g5-science/book.json', 'utf8'));
const vp = tag === 'm' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const b = await chromium.launch(); const errs = [], log = [];
const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: tag === 'm' ? 2 : 1, locale: 'ar' });
const pg = await ctx.newPage();
pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const shot = n => pg.screenshot({ path: `${out}/n-${n}-${tag}.png` });
const ok = (c, m) => log.push((c ? 'PASS ' : 'FAIL ') + m);
const choose = async (ans, wrong = 0) => {
  for (let k = 0; k < wrong; k++) { await pg.locator('.lesson-panel .qcard:not(:disabled)').filter({ hasNotText: ans }).first().click(); await pg.waitForTimeout(400); }
  await pg.locator('.lesson-panel .qcard', { hasText: ans }).first().click(); await pg.waitForTimeout(1300);
};
async function solve(q, wrong = 0) {
  if (q.type === 'رتّب') { for (const x of q.order) { await pg.locator('.q-cards.pool .qcard', { hasText: x }).first().click(); await pg.waitForTimeout(160); } await pg.waitForTimeout(1300); }
  else if (q.type === 'الشاذة') { await choose(q.odd); await choose(q.reason); }
  else if (q.type === 'صنّف') { for (const g of q.groups) for (const x of g.items) { await pg.locator('.q-cards.pool .qcard', { hasText: x }).first().click(); await pg.locator('.bin', { hasText: g.name }).click(); await pg.waitForTimeout(220); } await pg.waitForTimeout(1300); }
  else if (q.type === 'وصّل') { for (const [a, c] of q.pairs) { await pg.locator('.match-col').first().locator('.qcard', { hasText: a }).click(); await pg.locator('.match-col').nth(1).locator('.qcard', { hasText: c }).click(); await pg.waitForTimeout(220); } await pg.waitForTimeout(1300); }
  else await choose(q.answer, wrong);
}
const current = () => pg.locator('.lesson-panel .stage-kicker').first().textContent();
for (const st of ['d1', 'd2']) {
  const L = book.lessons[st];
  await pg.goto(base + `?demo=guest&grade=5&g=f&screen=blesson&stage=${st}&dev=1`, { waitUntil: 'load' }); await pg.waitForSelector('.lesson-panel'); await pg.waitForTimeout(900);
  await shot(`${st}-1-predict`); ok((await current()).includes('توقّع'), `${st}: starts with «توقّع» and its scene`);
  await choose(L.play.answer);
  // explore: follow the glowing target until the step's card shows, then next
  for (let s = 0; s < 6; s++) {
    if (!(await pg.locator('.explore').count())) break;
    for (let k = 0; k < 8 && !(await pg.locator('.explore-card').count()); k++) {
      if (await pg.locator('.hold-btn').count()) { const h = await pg.locator('.hold-btn').boundingBox(); await pg.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await pg.mouse.down(); await pg.waitForTimeout(900); if (s === 3) await shot(`${st}-2-hold`); await pg.mouse.up(); await pg.waitForTimeout(1000); }
      else { await pg.locator('.explore-target').dispatchEvent('click'); await pg.waitForTimeout(1100); }
    }
    if (s === 0) await shot(`${st}-2-explore`);
    if (s === 1) await shot(`${st}-2-explore2`);
    ok(await pg.locator('.explore-card').count() === 1, `${st} explore step ${s + 1}: discovery shows its card`);
    await pg.locator('.explore-card .btn-next').click(); await pg.waitForTimeout(700);
  }
  ok((await current()).includes('جرّب'), `${st}: after discovering -> «جرّب» (lab)`);
  // lab
  if (st === 'd1') {
    const h = await pg.locator('.pull-handle').boundingBox();
    await pg.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await pg.mouse.down();
    for (let k = 1; k <= 10; k++) { await pg.mouse.move(h.x + h.width / 2, h.y + h.height / 2 + k * 8); await pg.waitForTimeout(30); }
    await pg.mouse.up(); await pg.waitForTimeout(1600);
  } else {
    for (let i = 0; i < L.lab.stations.length; i++) { await pg.locator('.jstation').nth(i).dispatchEvent('click'); await pg.waitForTimeout(600); await pg.locator('.q-cards.six .qcard', { hasText: L.lab.stations[i].card }).click(); await pg.waitForTimeout(700); }
  }
  await pg.locator('.lab-result .btn-next').click(); await pg.waitForTimeout(700);
  // challenge: question 3 wrong first (-> silver), comes back in the mastery round
  for (let i = 0; i < L.challenge.length; i++) { if (i === 2) await shot(`${st}-3-challenge`); await solve(L.challenge[i], i === 2 ? 1 : 0); }
  ok(await pg.locator('.retry-banner').count() === 1, `${st}: a question that needed help comes back in the mastery round`); await shot(`${st}-4-retry`);
  await solve(L.challenge[2]); await pg.waitForTimeout(500);
  ok((await current()).includes('تذكّر'), `${st}: after the mastery round -> «تذكّر»`); await shot(`${st}-5-recall`);
  for (const bullet of L.summary) {
    if (!(await pg.locator('.recall-card').count())) break;
    const opts = await pg.locator('.recall-card .qcard').allTextContents();
    if (!opts.length) { await pg.locator('.recall-card .btn-next').click(); await pg.waitForTimeout(500); continue; }
    const right = opts.filter(o => bullet.includes(o)).sort((a, c) => c.length - a.length)[0];
    await pg.locator('.recall-card .qcard', { hasText: right }).first().click(); await pg.waitForTimeout(900);
  }
  await pg.waitForSelector('.lesson-done', { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(1600); await shot(`${st}-6-mastery`);
  const goldN = await pg.locator('.lesson-done .star-gold').count();
  ok(goldN === 6, `${st}: mastery screen, 6 gold stars after the mastery round (got ${goldN}); ` + await pg.locator('.lesson-done h2').textContent());
}
await b.close();
console.log(log.join('\n')); console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 8).join('\n') : 'no page errors');

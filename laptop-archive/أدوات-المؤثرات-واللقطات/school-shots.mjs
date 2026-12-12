import { createRequire } from 'node:module';
const require = createRequire('C:/Users/ambsa/عمران/app/tools/x.mjs');
const { chromium } = require('../../v2/tests/node_modules/playwright');
const out = process.argv[2], base = 'http://127.0.0.1:5186/', only = process.argv[3];
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const errs = [];
for (const [tag, vp] of [['m', { width: 390, height: 844 }], ['d', { width: 1440, height: 900 }]]) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: tag === 'm' ? 2 : 1, hasTouch: tag === 'm', isMobile: tag === 'm', locale: 'ar' });
  const pg = await ctx.newPage();
  pg.on('console', m => { if (m.type() === 'error') errs.push(`${tag}: ${m.text()}`); });
  pg.on('pageerror', e => errs.push(`${tag} PAGE: ${e.message}`));
  const shot = async (n) => { await pg.screenshot({ path: `${out}/${n}-${tag}.png` }); };
  if (!only || only === 'book') {
    await pg.goto(base + '?demo=guest&grade=5&screen=book&dev=1', { waitUntil: 'load' }); await pg.waitForSelector('.stage-card'); await pg.waitForTimeout(1200); await shot('book');
    await pg.locator('.dev-bar button').nth(3).click(); await pg.waitForTimeout(900); await shot('book-after');
  }
  if (!only || only === 'explain') {
    for (const t of [3.7, 25.5, 41.8, 66, 90, 100.5, 118]) {
      await pg.goto(base + '?demo=guest&grade=5&screen=explain&stage=e1&dev=1', { waitUntil: 'load' }); await pg.waitForSelector('.explain-stage');
      await pg.waitForTimeout(500);
      await pg.evaluate(t => { const a = document.querySelector('audio'); a.currentTime = t; }, t); await pg.waitForTimeout(2600); await shot('explain-' + Math.round(t));
    }
  }
  if (!only || only === 'lesson') {
    for (const st of ['d1', 'd2']) {
      await pg.goto(base + `?demo=guest&grade=5&screen=blesson&stage=${st}`, { waitUntil: 'load' }); await pg.waitForSelector('.lesson-panel'); await pg.waitForTimeout(800); await shot(`${st}-play`);
    }
  }
  await ctx.close();
}
await b.close(); console.log(errs.slice(0, 20).join('\n') || 'no errors');

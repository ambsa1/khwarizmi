import { createRequire } from 'node:module';
const require = createRequire('C:/Users/ambsa/عمران/app/tools/x.mjs');
const { chromium } = require('../../v2/tests/node_modules/playwright');
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ar' }); const pg = await ctx.newPage();
await pg.goto('http://127.0.0.1:5186/?demo=guest&grade=5&screen=explain&stage=e1&dev=1', { waitUntil: 'load' }); await pg.waitForSelector('.explain-stage'); await pg.waitForTimeout(500);
await pg.evaluate(() => { document.querySelector('audio').currentTime = 120.5; }); await pg.waitForTimeout(2600);
console.log(await pg.evaluate(() => { const g = document.querySelector('.start-ghost'); if (!g) return 'no ghost ' + document.querySelector('.explain-title span').textContent; const r = g.getBoundingClientRect(), p = g.parentElement.getBoundingClientRect(), it = g.closest('.it').getBoundingClientRect(); return `ghost ${r.width|0}x${r.height|0} parent ${p.width|0} it ${it.width|0} tr=${getComputedStyle(g.parentElement).transform}`; }));
await b.close();

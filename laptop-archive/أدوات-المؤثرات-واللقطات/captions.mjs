import { createRequire } from 'node:module';
const require = createRequire('C:/Users/ambsa/عمران/app/tools/x.mjs');
const { chromium } = require('../../v2/tests/node_modules/playwright');
const out = process.argv[2];
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const sizes = [[360, 800], [390, 844], [412, 915], [1366, 768], [1440, 900], [1920, 1080]];
const rep = [];
for (const [w, h] of sizes) {
  const m = w < 900;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: m ? 2 : 1, isMobile: m, hasTouch: m, locale: 'ar' });
  const pg = await ctx.newPage();
  await pg.goto('http://127.0.0.1:5186/?demo=guest&grade=5&screen=explain&stage=e1&dev=1', { waitUntil: 'load' }); await pg.waitForSelector('.explain-stage'); await pg.waitForTimeout(800);
  for (const t of [76.5, 97.5]) {
    await pg.evaluate(t => { document.querySelector('audio').currentTime = t; }, t); await pg.waitForTimeout(1400);
    await pg.screenshot({ path: `${out}/cap-${w}-${Math.round(t)}.png` });
    rep.push(`${w}x${h} t${t}: ` + JSON.stringify(await pg.evaluate(() => {
      const c = document.querySelector('.captions').getBoundingClientRect(), s = document.querySelector('.explain-stage').getBoundingClientRect(), ctl = document.querySelector('.explain-controls').getBoundingClientRect();
      return { font: getComputedStyle(document.querySelector('.captions')).fontSize, capW: Math.round(c.width), lines: Math.round(c.height / (parseFloat(getComputedStyle(document.querySelector('.captions')).fontSize) * 1.7)),
        overlap: Math.round(c.bottom - ctl.top), stage: `${Math.round(s.width)}x${Math.round(s.height)}`, hscroll: document.documentElement.scrollWidth > innerWidth, fits: ctl.bottom <= innerHeight + 1 };
    })));
  }
  await ctx.close();
}
await b.close(); console.log(rep.join('\n'));

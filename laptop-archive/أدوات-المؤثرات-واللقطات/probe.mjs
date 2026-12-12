import { createRequire } from 'node:module';
const require = createRequire('C:/Users/ambsa/عمران/app/tools/x.mjs');
const { chromium } = require('../../v2/tests/node_modules/playwright');
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
await pg.goto('http://127.0.0.1:5186/?demo=guest&grade=5&screen=book'); await pg.waitForSelector('.stage-card'); await pg.waitForTimeout(800);
console.log(await pg.evaluate(() => [...document.querySelectorAll('.stage')].slice(0, 4).map(e => { const c = getComputedStyle(e); return `${e.dataset.stage} w=${e.getBoundingClientRect().width} disp=${c.display} ml=${c.marginLeft} mw=${c.maxWidth} card=${e.firstElementChild.getBoundingClientRect().width} cardmax=${getComputedStyle(e.firstElementChild).maxWidth}`; }).join('\n')));
await b.close();

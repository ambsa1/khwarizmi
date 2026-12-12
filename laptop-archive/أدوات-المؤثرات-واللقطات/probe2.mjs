import { createRequire } from 'node:module';
const require = createRequire('C:/Users/ambsa/عمران/app/tools/x.mjs');
const { chromium } = require('../../v2/tests/node_modules/playwright');
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
await pg.goto('http://127.0.0.1:5186/?demo=guest&grade=5&screen=explain&stage=e1&dev=1'); await pg.waitForSelector('.explain-stage'); await pg.waitForTimeout(2000);
await pg.evaluate(() => { document.querySelector('audio').currentTime = 121; }); await pg.waitForTimeout(3000);
console.log(await pg.evaluate(() => [...document.querySelectorAll('.it')].map(e => { const r = e.getBoundingClientRect(); const i = e.firstElementChild; return `w=${r.width|0} h=${r.height|0} in=${getComputedStyle(i).transform} op=${getComputedStyle(i).opacity} ${i.innerHTML.slice(0,40)}`; }).join('\n')));
await b.close();

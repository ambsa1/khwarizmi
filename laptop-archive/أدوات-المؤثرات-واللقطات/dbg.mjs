import { createRequire } from 'node:module';
const require = createRequire('C:/Users/ambsa/عمران/app/tools/x.mjs');
const { chromium } = require('../../v2/tests/node_modules/playwright');
const b = await chromium.launch(); const pg = await b.newPage(); const e = [];
pg.on('pageerror', x => e.push(x.message)); pg.on('console', m => m.type() === 'error' && e.push(m.text()));
await pg.goto('http://127.0.0.1:5186/?demo=guest&grade=5&screen=explain&stage=e1&dev=1'); await pg.waitForTimeout(6000);
console.log(await pg.evaluate(() => document.body.innerText.slice(0, 200)), e.slice(0, 5));
await b.close();

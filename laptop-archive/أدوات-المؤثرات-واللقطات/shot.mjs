import { createRequire } from 'node:module';
const require = createRequire('C:/Users/ambsa/عمران/app/tools/x.mjs');
const { chromium } = require('../../v2/tests/node_modules/playwright');
const [url, out, w = '1100', h = '700'] = process.argv.slice(2);
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: +w, height: +h } });
await pg.goto(url); await pg.waitForTimeout(400); await pg.screenshot({ path: out, fullPage: true }); await b.close();

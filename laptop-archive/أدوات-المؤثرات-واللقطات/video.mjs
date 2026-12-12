// review video of the first explainer: the screen recorded by the browser (picture), then the sound mixed exactly like
// the app plays it: the raw narration + each effect at its cue, at 30% under the voice. Output: explain1-review.mp4
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const require = createRequire('C:/Users/ambsa/عمران/app/tools/x.mjs');
const { chromium } = require('../../v2/tests/node_modules/playwright');
const W = 'C:/Users/ambsa/sfx-work/video', APP = 'C:/Users/ambsa/عمران/app/public';
const [tag = 'd'] = process.argv.slice(2);
const vp = tag === 'm' ? { width: 390, height: 844 } : { width: 1280, height: 720 };
fs.rmSync(W + '/raw-' + tag, { recursive: true, force: true }); fs.mkdirSync(W + '/raw-' + tag, { recursive: true });
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const t0 = Date.now();
const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, locale: 'ar', recordVideo: { dir: W + '/raw-' + tag, size: vp } });
const pg = await ctx.newPage();
await pg.goto('http://127.0.0.1:5186/?demo=guest&grade=5&screen=explain&stage=e1&dev=1', { waitUntil: 'load' });
await pg.waitForSelector('.explain-stage'); await pg.waitForTimeout(1500);
// restart from 0 and note when the narration really starts (relative to the recording start)
const startWall = await pg.evaluate(() => new Promise(res => { const a = document.querySelector('audio'); a.pause(); a.currentTime = 0;
  a.addEventListener('playing', () => res(Date.now()), { once: true }); void a.play(); }));
const cues = await pg.evaluate(() => window.__khwCues);
await pg.waitForSelector('.start-btn', { timeout: 200000 }); await pg.waitForTimeout(2500);
await ctx.close(); await b.close();
const raw = fs.readdirSync(W + '/raw-' + tag).find(f => f.endsWith('.webm'));
const offset = (startWall - t0) / 1000 - 0.25;          // context creation -> first video frame is ~0.25 s
// sound: narration + effects
const idx = JSON.parse(fs.readFileSync(APP + '/sfx/index.json', 'utf8')).effects;
const files = [], filt = [];
cues.forEach((c, i) => { const e = idx.find(x => x.id === c.id); if (!e) return; files.push('-i', APP + '/sfx/' + e.files[0]);
  const k = files.length / 2; filt.push(`[${k}:a]asetrate=44100*${c.rate},aresample=44100,volume=0.42,adelay=${Math.round(c.t * 1000)}|${Math.round(c.t * 1000)}[s${k}]`); });
const n = files.length / 2;
const mix = filt.join(';') + `;[0:a]${Array.from({ length: n }, (_, i) => `[s${i + 1}]`).join('')}amix=inputs=${n + 1}:normalize=0:duration=first[a]`;
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', APP + '/school-data/g5-science/explain1.mp3', ...files, '-filter_complex', mix, '-map', '[a]', '-c:a', 'pcm_s16le', `${W}/mix-${tag}.wav`]);
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', offset.toFixed(2), '-i', `${W}/raw-${tag}/${raw}`, '-i', `${W}/mix-${tag}.wav`,
  '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-shortest', `${W}/explain1-review-${tag}.mp4`]);
console.log('offset', offset.toFixed(2), 'cues', cues.length, '->', `${W}/explain1-review-${tag}.mp4`);

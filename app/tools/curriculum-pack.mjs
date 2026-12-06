// Packs one curriculum book's audio into the app and runs the audio check (الصوت/01-تشغيل-أصوات-الدروس.md, القسم ٩).
//   node tools/curriculum-pack.mjs <grade folder> <book folder> <app book id> <lesson ids, comma> [explainers, comma]
//   node tools/curriculum-pack.mjs "الصف الثاني" رياضيات g2-math د01 شرح1
// Copies (never re-encodes, never edits) the clips of the listed lessons, the explainers and the shared fixed phrases into
// public/school-data/<id>/ and public/school-data/common/phrases/, writes the lessons' slice of فهرس-الصوت.json, and prints
// the check report. Exit code 1 when a clip listed in the index is missing (the lesson must not be built then).
// Lines that the lesson shows but that have NO audio are reported (not invented): the screen shows the text without «اسمع».
import fs from 'node:fs';
import path from 'node:path';

const [grade, bookDir, id, lessonsArg, explainArg = ''] = process.argv.slice(2);
if (!grade || !bookDir || !id || !lessonsArg) { console.error('usage: curriculum-pack.mjs <grade> <book> <id> <lessons> [explainers]'); process.exit(2); }
const lessons = lessonsArg.split(','), explainers = explainArg ? explainArg.split(',') : [];
const ROOT = path.resolve('المناهج'), SRC = path.join(ROOT, grade, bookDir), AUD = path.join(SRC, 'الصوت');
const OUT = path.resolve('public/school-data', id), PHR_OUT = path.resolve('public/school-data/common/phrases');
const lf = s => s.replace(/\r\n/g, '\n');
const writeJson = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n'); };
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); return fs.statSync(to).size; };

const index = JSON.parse(fs.readFileSync(path.join(AUD, 'فهرس-الصوت.json'), 'utf8'));
const clipsDir = path.join(SRC, index.clips_folder);
const report = { lines: 0, clips: 0, bytes: 0, missingClip: [], noText: [], notInIndex: [], shownNoAudio: [], qari: [] };

// 1 + 2: every row of 3-الصوت.md has text and is in the index; every clip of the index exists
const md = lf(fs.readFileSync(path.join(SRC, '3-الصوت.md'), 'utf8'));
const mdRows = new Map();
for (const line of md.split('\n')) { const m = line.match(/^\|\s*([^|\s][^|]*?)\s*\|\s*(.*?)\s*\|\s*$/); if (m && /^(د\d|امتحان-)/.test(m[1])) mdRows.set(m[1], m[2]); }
for (const [k, text] of mdRows) { if (!text || text === '—') report.noText.push(k); if (!index.rows[k]) report.notInIndex.push(k); }
for (const [k, row] of Object.entries(index.rows)) {
  for (const v of ['الكل', 'ذ', 'ث']) for (const c of row[v] ?? []) if (!fs.existsSync(path.join(clipsDir, c.clip + '.mp3'))) report.missingClip.push(`${k} -> ${c.clip}`);
  if (row['قارئ']) report.qari.push(k);
}

// 3: the lines each built lesson SHOWS (file 2) that should have audio in grade 2 (category أ: every shown text)
const ids2 = new Set();
const md2 = lf(fs.readFileSync(path.join(SRC, '2-الدروس-التفاعلية.md'), 'utf8'));
for (const m of md2.matchAll(/(د\d\d[أب]?-[^\s|`()،.]+)/g)) ids2.add(m[1]);
for (const ls of lessons) {
  // the ids written in file 2 for this lesson, plus the ids a lesson of this shape always shows
  const shown = [...ids2].filter(k => k.startsWith(ls + '-'));
  const must = ['توقع-سؤال', 'توقع-ج1', 'توقع-ج2', 'توقع-حل', 'جرب-نتيجة', 'تذكر-سؤال', 'تذكر-ك1', 'تحدي-سؤال', 'تحدي-شرح', 'أسرة',
    ...[1, 2, 3, 4].flatMap(n => ['سؤال', 'ب1', 'ب2', 'ب3', 'رد', 'تلميح', 'شرح', 'غلط1', 'غلط2'].map(x => `تحد-س${n}-${x}`)),
    ...[1, 2, 3].flatMap(n => [`م${n}-سؤال`, `م${n}-ب1`, `م${n}-ب2`])].map(x => `${ls}-${x}`);
  const has = k => !!index.rows[k] || Object.keys(index.rows).some(r => r.startsWith(k + '-'));   // a question id is voiced by its parts
  for (const k of new Set([...shown, ...must])) if (!has(k)) report.shownNoAudio.push(k);
}

// copy: the lessons' clips + their timing, and the slice of the index
const slice = { book: index.book, rows: {} };
for (const [k, row] of Object.entries(index.rows)) {
  if (!lessons.some(ls => k.startsWith(ls + '-'))) continue;
  slice.rows[k] = row; report.lines++;
  for (const v of ['الكل', 'ذ', 'ث']) for (const c of row[v] ?? []) {
    const mp3 = path.join(clipsDir, c.clip + '.mp3'); if (!fs.existsSync(mp3)) continue;
    report.bytes += copy(mp3, path.join(OUT, 'audio', c.clip + '.mp3')); report.clips++;
    const js = path.join(clipsDir, c.clip + '.json');
    if (fs.existsSync(js)) { const j = JSON.parse(fs.readFileSync(js, 'utf8')); writeJson(path.join(OUT, 'audio', c.clip + '.json'), { id: j.id, alignment: j.alignment }); }
  }
}
writeJson(path.join(OUT, 'audio-index.json'), slice);
// explainers: the whole file + its word timing (the parts are not needed: resuming seeks inside the whole file)
for (const e of explainers) {
  report.bytes += copy(path.join(AUD, `${e}.mp3`), path.join(OUT, 'audio', `${e}.mp3`));
  writeJson(path.join(OUT, 'audio', `${e}-توقيت.json`), JSON.parse(fs.readFileSync(path.join(AUD, `${e}-توقيت.json`), 'utf8')));
}
// the shared fixed phrases (category أ hears them): copied once for every book
const PHR = path.join(ROOT, 'الصوت', 'عبارات');
let phrases = 0;
for (const f of fs.readdirSync(PHR)) if (f.endsWith('.mp3')) { report.bytes += copy(path.join(PHR, f), path.join(PHR_OUT, f)); phrases++; }

const n = a => a.length;
console.log(`book ${index.book} -> public/school-data/${id}`);
console.log(`lessons ${lessons.join(',')}: ${report.lines} lines, ${report.clips} clips; explainers ${explainers.join(',') || '-'}; ${phrases} fixed phrases; ${(report.bytes / 1048576).toFixed(1)} MB`);
console.log(`check 1 (every indexed clip exists, whole book): ${n(report.missingClip) ? 'FAIL ' + report.missingClip.slice(0, 10).join(' ; ') : 'ok'}`);
console.log(`check 2 (3-الصوت.md rows have text and are indexed): ${n(report.noText) + n(report.notInIndex) ? `FAIL no text: ${report.noText.join(',') || '-'} | not indexed: ${report.notInIndex.join(',') || '-'}` : 'ok'}`);
console.log(`check 3 (lines the lesson shows without audio, shown as text only): ${n(report.shownNoAudio) ? report.shownNoAudio.join(', ') : 'none'}`);
console.log(`check 4 (rows with a reciter need «اسمع الآية»): ${n(report.qari) ? report.qari.join(',') : 'none in this book'}`);
process.exit(n(report.missingClip) || n(report.noText) || n(report.notInIndex) ? 1 : 0);

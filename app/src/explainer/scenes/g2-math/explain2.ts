// الصف الثاني · الرياضيات · الشرح الثاني (قبل د12). 45.9 s of narration (شرح2.mp3, شرح2-توقيت.json), as recorded.
// Design (proposal «أكواب الأصدقاء», chosen over a bakery tray and over plain dots: the narration itself names pencils and
// friends, and a cup per friend makes «each takes as many as his friend» something a child can see and count):
//   ١ الخطّاف   twelve coloured pencils drop into ONE row with a clear gap between each (easy to count); three friends (the
//              app's own guest pictures), each sitting BESIDE their own cup on their own mat, so the pencils in a cup never
//              cover a child's picture (review item 56). «مثل صاحبه»: the three places glow one after another.
//   ٢ الفكرة    «جدول السّتّة»: the row splits into two ringed groups of six (٢ × ٦ = ١٢). «يساعدنا الضّرب»: the pencils move into
//              three ringed groups of four, one group above each cup (٣ × ٤ = ١٢: ٣ groups of ٤, as in د07).
//              «توزيعٌ بالتساوي»: one round at a time every friend gets one pencil, dropped straight down into the cup under
//              it; a badge under each cup counts ١ … ٤ (١٢ ÷ ٣ = ٤).
//   ⟶ pan      the desk slides away; four cards of what comes next:
//   ٣ الرحلة    metre stick on a cloth, a scale with meat (١ كيلوجرام), the week and the months lighting up, three shapes drawn.
//              The camera visits each card as it is named, then shows the four together.
//   ⟶ pan      a staircase of the book's 22 lessons (the first 11 already climbed), a star on the last step;
//   ٤ الدعوة    the star becomes the medal «فارس الأرقام».
// Pencil: the shapes of Openclipart 214636 «Color Pencil» (GusEinstein, CC0), recoloured. Cup, cloth, meat: Openclipart
// 191182, 239537, 175668 (CC0, art/school/g2-math/credits.json). Friends: the app's guest pictures (art/avatars).
// Book colours: tens teal, the thousand / titles purple, groups coral. Every beat starts on a word start.
import { P, E, cl, lerp, setNum, type Scene, type Win } from '../../core';

const C = {
  paper: '#FBF3E4', desk: '#EADBC2', ink: '#26364A', soft: '#6B7A8C', white: '#FFFFFF', card: '#FFFDF8', line: '#E3D3B8',
  ten: '#178F7A', tenDark: '#0E6B5B', tenSoft: '#CDEBE3', hund: '#7B4FB8', hundDark: '#5A3391', grp: '#E2643F', grpText: '#B23E1C',
  gold: '#E2A93B', goldLight: '#FFD15C', sand: '#E9DCC4',
};
// ---- word starts (s) from شرح2-توقيت.json
const W = {
  twelve: 0, pencils: 1.04, three: 2.08, friends: 2.76, how: 4.0, share: 4.32, each: 6.32, like: 7.36,
  finish: 9.0, mult: 10.04, six: 11.16, life: 12.52, then: 14.88, helps: 15.08, multB: 15.84, div: 16.36,
  divB: 17.52, equal: 19.12, every: 20.48, takes: 21.64, four: 22.28, end2: 23.4,
  then3: 24.48, measure: 24.88, weigh: 25.56, measureB: 27.76, metre: 28.68, weighB: 29.64, kilo: 30.32,
  know: 31.88, days: 32.4, week: 32.92, months: 33.68, year: 34.24, draw: 35.04, shapes: 35.68,
  atEnd: 37.48, book: 38.28, challenge: 39.08, waits: 40.8, title: 42.2, knight: 42.84, ready: 44.36, end: 45.88,
};
export const TOTAL = W.end + 1.0;

/** the captions write the spoken numbers as digits (review item 55): narration word -> what the caption shows
 *  ('' joins the word to the one before: «اثنا عَشَر» -> «١٢») */
export const SAY_NUM: Record<string, string> = { 'اثنا': '١٢', 'عَشَر': '', 'وثلاثة': 'و٣', 'السّتّة،': '٦،', 'أربعة': '٤' };
/** shown on the stage before the start (no voice: a short line of what the explainer is about) */
export const POSTER = 'نوزّع بالتساوي، ثم نقيس ونَزِن ونرسم الأشكال';
const ART = (f: string) => new URL(f, document.baseURI).href;

// ---- world A: the desk (x 0..1000)
const FX = [790, 500, 210];                         // the three friends' places, the first on the right
const CUP = { w: 108, h: 108 * 314 / 236, top: 520 };
const CUPX = (r: number) => FX[r] - 50, AVX = (r: number) => FX[r] + 70, FR = 50;
const FY = CUP.top + CUP.h / 2 - 4;                 // a friend sits beside their cup (never under its pencils)
const BADGE_Y = CUP.top + CUP.h + 52;
const MAT = { x: (r: number) => FX[r] - 118, w: 256, y: CUP.top - 74, h: BADGE_Y + 48 - (CUP.top - 74) };
const PS = 0.42, PH = 320, PL = PH * PS;            // pencil scale and drawn length (tip at 0,0, pointing up)
const PAL = ['#E2643F', '#2F7FD1', '#3BA55C', '#E2A93B', '#8E5BD1', '#E0533D'];
const ROW_Y = 110, GRP_Y = 290;
type Pt = { x: number; y: number; r: number };
const row1 = (i: number): Pt => ({ x: 500 + (5.5 - i) * 66, y: ROW_Y, r: 0 });                                   // one row of twelve, the first on the right
const rows2 = (i: number): Pt => ({ x: 500 + (i < 6 ? 215 : -215) + (2.5 - (i % 6)) * 34, y: ROW_Y, r: 0 });       // two groups of six
const grp3 = (i: number): Pt => ({ x: CUPX(Math.floor(i / 4)) + (1.5 - (i % 4)) * 26, y: GRP_Y, r: 0 });         // three groups of four, above the cups
const G2X = [715, 285];
// the deal: in round c each friend r gets pencil c of the group above their cup
const DEAL = (k: number) => 18.0 + k * 0.31;        // pencil k leaves (k = round * 3 + friend)
const LAND = 0.45;                                  // seconds from leaving the group to standing in the cup
const inCup = (r: number, c: number): Pt => ({ x: CUPX(r) + (c - 1.5) * 17, y: CUP.top - 50, r: (c - 1.5) * 8 });

// ---- world B: four cards of what comes next
const BX = 1700, TW = 440, TH = 400;
const TILE = [{ x: BX + 240, y: 270 }, { x: BX - 240, y: 270 }, { x: BX + 240, y: 710 }, { x: BX - 240, y: 710 }];
// ---- world C: the staircase of the book
const CXW = 3200, STEPS = 22, SX = (i: number) => CXW + 430 - i * 40, SY = (i: number) => 900 - i * 17;

type Key = { at: number; d: number; P: Win; L: Win };
const zoom = (i: number): { P: Win; L: Win } => ({ P: { x: TILE[i].x, y: TILE[i].y, w: 500, h: 470 }, L: { x: TILE[i].x, y: TILE[i].y, w: 640, h: 470 } });
const KEYS: Key[] = [
  { at: 0, d: 0, P: { x: 500, y: 420, w: 920, h: 880 }, L: { x: 500, y: 420, w: 1300, h: 860 } },
  { at: W.then3 - 0.3, d: 1.1, P: { x: BX, y: 490, w: 1000, h: 960 }, L: { x: BX, y: 490, w: 1260, h: 950 } },
  { at: W.measureB - 0.25, d: 0.8, ...zoom(0) },
  { at: W.weighB - 0.2, d: 0.8, ...zoom(1) },
  { at: W.know - 0.2, d: 0.8, ...zoom(2) },
  { at: W.draw - 0.2, d: 0.8, ...zoom(3) },
  { at: W.shapes + 0.9, d: 0.8, P: { x: BX, y: 490, w: 1000, h: 960 }, L: { x: BX, y: 490, w: 1260, h: 950 } },
  { at: W.atEnd - 0.4, d: 1.1, P: { x: CXW, y: 620, w: 1000, h: 1000 }, L: { x: CXW, y: 620, w: 1250, h: 800 } },
];
function camera(t: number, portrait: boolean): Win {
  let w = portrait ? KEYS[0].P : KEYS[0].L;
  for (let i = 1; i < KEYS.length; i++) {
    const k = KEYS[i]; if (t < k.at) break;
    const to = portrait ? k.P : k.L, p = E.ios(cl((t - k.at) / k.d));
    w = { x: lerp(w.x, to.x, p), y: lerp(w.y, to.y, p), w: lerp(w.w, to.w, p), h: lerp(w.h, to.h, p) };
  }
  return w;
}

/** reduced motion: each beat jumps to its settled picture */
export const STILLS: [number, number][] = [
  [0, 1.9], [W.three, 3.4], [W.how, 4.5], [W.like, 8.3], [W.six, 12.9], [W.helps, 17.1], [W.divB, DEAL(11) + 0.5], [W.four, 23.0],
  [W.then3 - 0.3, 26.2], [W.measureB - 0.25, 29.3], [W.weighB - 0.2, 31.0], [W.know - 0.2, 34.9], [W.draw - 0.2, 36.8], [W.shapes + 0.9, 37.3],
  [W.atEnd - 0.4, 39.0], [W.challenge, 39.8], [W.title, 43.6], [W.ready, TOTAL],
];

export const scene: Scene = {
  total: TOTAL,
  window: camera,
  build(a) {
    const { el, txt, op, set, tr, ann, draw } = a;
    const paper = el('rect', { x: 0, y: 0, width: 10, height: 10, fill: C.paper }, a.bg);
    a.onLayout((_, Wd, Hd) => set(paper, { width: Wd, height: Hd }));
    const img = (href: string, x: number, y: number, w: number, h: number, p: Element, extra: Record<string, string | number> = {}) =>
      el('image', { href: ART(href), x, y, width: w, height: h, ...extra }, p);

    // ================= world A: the desk
    const worldA = el('g', {}, a.hero);
    const RING = [C.grp, C.ten, C.hund], TINT = ['#FBE6DC', '#DDF0EA', '#ECE3F7'];
    // each friend's place: a soft mat holding the picture and the cup side by side, and the count badge under the cup
    const mats = FX.map((_, r) => el('rect', { x: MAT.x(r), y: MAT.y, width: MAT.w, height: MAT.h, rx: 30, fill: TINT[r], opacity: 0.75 }, worldA));
    const friends = FX.map((_, i) => {
      const g = el('g', {}, worldA), id = 'fr' + i;
      const clip = el('clipPath', { id }, a.defs); el('circle', { cx: 0, cy: 0, r: FR }, clip);
      el('circle', { cx: 0, cy: 0, r: FR + 6, fill: C.white, stroke: RING[i], 'stroke-width': 6 }, g);
      img(`art/avatars/${['g1', 'g7', 'g4'][i]}.webp`, -FR, -FR, 2 * FR, 2 * FR, g, { 'clip-path': `url(#${id})`, preserveAspectRatio: 'xMidYMin slice' });
      tr(g, AVX(i), FY); return g;
    });
    // the pencil (Openclipart 214636, recoloured): body, wood cone, lead; tip at 0,0
    const pencil = (col: string, p: Element) => {
      const g = el('g', {}, p), inn = el('g', { transform: 'translate(-275 -582.36)' }, g), BODY = PH - 70;
      el('rect', { x: 250, y: 642.36, width: 50, height: BODY, fill: col }, inn);
      el('rect', { x: 250, y: 642.36, width: 12, height: BODY, fill: '#000', opacity: 0.14 }, inn);
      el('rect', { x: 284, y: 642.36, width: 10, height: BODY, fill: '#fff', opacity: 0.22 }, inn);
      el('rect', { x: 250, y: 642.36 + BODY - 4, width: 50, height: 14, rx: 3, fill: '#000', opacity: 0.25 }, inn);
      el('path', { d: 'm 250,642.3622 c 2.20838,3.96035 3.45802,12.13915 9.32538,0 7.0061,8.80979 12.0177,8.11775 15.95403,0 7.0125,12.15708 11.34491,6.61808 14.50365,0 3.40565,4.85175 10.21694,7.97853 10.21694,0 l -15,-35 -20,0 z', fill: '#F3D2B3' }, inn);
      el('path', { d: 'm 265,607.3622 5,-25 c 3.9228,-2.32892 7.17734,-1.63765 10,0 l 5,25 c -0.17101,4.68331 -2.02618,1.86445 -3.6671,0 -1.06186,1.88713 -1.45084,6.46579 -4.60092,0 -1.91707,3.10456 -3.89527,5.00684 -6.22478,0 -3.70376,2.28315 -4.11983,0.548 -5.5072,0 z', fill: col }, inn);
      return g;
    };
    const penLayer = el('g', {}, worldA);
    const pens = Array.from({ length: 12 }, (_, i) => pencil(PAL[i % PAL.length], penLayer));
    const cups = FX.map((_, r) => { const g = el('g', {}, worldA); img('art/school/g2-math/cup.webp', CUPX(r) - CUP.w / 2, CUP.top, CUP.w, CUP.h, g); return g; });
    const glow = FX.map((_, r) => el('rect', { x: MAT.x(r) - 4, y: MAT.y - 4, width: MAT.w + 8, height: MAT.h + 8, rx: 34, fill: 'none', stroke: C.gold, 'stroke-width': 8, opacity: 0 }, worldA));
    // how many pencils are in each cup so far (١ … ٤)
    const counts = FX.map((_, r) => { const g = el('g', {}, worldA); el('circle', { cx: 0, cy: 0, r: 38, fill: C.white, stroke: C.ten, 'stroke-width': 5 }, g);
      const n = ann(txt('', 0, 3, 48, C.tenDark, g)); tr(g, CUPX(r), BADGE_Y); return { g, n }; });
    // the groups of the multiplication: two groups of six, then three groups of four (each ringed, its size on a badge)
    const frame = (cx: number, cy: number, w: number, h: number, n: number, ly: number) => {
      const g = el('g', {}, worldA), ring = el('rect', { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 24, fill: 'none', stroke: C.grp, 'stroke-width': 6 }, g);
      const lb = el('g', {}, g); el('circle', { cx: 0, cy: 0, r: 30, fill: C.white, stroke: C.grp, 'stroke-width': 4 }, lb);
      setNum(ann(txt('', 0, 3, 40, C.grpText, lb)), n); tr(lb, cx, ly); return { g, ring, lb, ly, cx };
    };
    const frames2 = G2X.map(x => frame(x, ROW_Y + PL / 2, 232, PL + 40, 6, ROW_Y + PL + 56));
    const frames3 = FX.map((_, r) => frame(CUPX(r), GRP_Y + PL / 2, 130, PL + 36, 4, GRP_Y - 50));
    const qMark = ann(txt('؟', 500, 370, 100, C.grpText, worldA));

    // ================= world B: the four cards
    const worldB = el('g', {}, a.hero);
    const tiles = TILE.map((p, i) => {
      const g = el('g', {}, worldB);
      el('rect', { x: -TW / 2, y: -TH / 2, width: TW, height: TH, rx: 34, fill: C.card, stroke: C.line, 'stroke-width': 4 }, g);
      ann(txt(['المتر', 'الكيلوجرام', 'الأسبوع والسنة', 'الأشكال'][i], 0, -TH / 2 + 50, 40, C.hundDark, g));
      tr(g, p.x, p.y); return g;
    });
    // card 1: a cloth measured with a metre stick, three times
    const clothClip = el('clipPath', { id: 'clothC' }, a.defs); el('rect', { x: -190, y: 10, width: 380, height: 90, rx: 10 }, clothClip);
    img('art/school/g2-math/cloth.webp', -190, -40, 380, 232, tiles[0], { 'clip-path': 'url(#clothC)', preserveAspectRatio: 'xMidYMid slice' });
    const sticks = [0, 1, 2].map(k => { const g = el('g', {}, tiles[0]);
      el('rect', { x: 0, y: 0, width: 122, height: 30, rx: 6, fill: '#F2C94C', stroke: '#B9902A', 'stroke-width': 2 }, g);
      for (let j = 1; j < 10; j++) el('rect', { x: j * 12.2 - 1, y: 0, width: 2, height: 11, fill: '#8A6A1A' }, g);
      setNum(ann(txt('', 61, 172, 34, C.tenDark, g)), k + 1); tr(g, 190 - (k + 1) * 126 + 2, -30); return g; });
      // (the number sits under the cloth, not on its edge: live check Dec 13)
    // card 2: a scale; the meat comes down; the reading
    const sc = el('g', {}, tiles[1]);
    el('rect', { x: -150, y: 40, width: 300, height: 110, rx: 20, fill: '#E8E2D6', stroke: '#A59A86', 'stroke-width': 3 }, sc);
    el('rect', { x: -175, y: 22, width: 350, height: 22, rx: 10, fill: '#C9C1B1', stroke: '#A59A86', 'stroke-width': 3 }, sc);
    el('rect', { x: -110, y: 66, width: 220, height: 64, rx: 12, fill: '#24382B' }, sc);
    const zero = ann(txt('', 0, 98, 38, '#9BF0B0', sc)), reading = ann(txt('', 0, 98, 34, '#9BF0B0', sc)); setNum(zero, 0); setNum(reading, '١ كيلوجرام');
    const meat = img('art/school/g2-math/meat.webp', -70, -130, 140, 155, tiles[1]);
    // card 3: seven days, twelve months
    const days = Array.from({ length: 7 }, (_, i) => el('rect', { x: 165 - i * 55 - 46, y: -100, width: 46, height: 46, rx: 10, fill: C.white, stroke: C.line, 'stroke-width': 3 }, tiles[2]));
    const dayN = ann(txt('', 0, -20, 34, C.tenDark, tiles[2]));
    const months = Array.from({ length: 12 }, (_, i) => el('rect', { x: 165 - (i % 6) * 66 - 56, y: 20 + Math.floor(i / 6) * 62, width: 56, height: 50, rx: 10, fill: C.white, stroke: C.line, 'stroke-width': 3 }, tiles[2]));
    const monN = ann(txt('', 0, 165, 34, C.hundDark, tiles[2]));
    // card 4: a triangle, a square, a circle
    const tri = el('path', { d: 'M130 -40 L190 60 L70 60 Z', fill: 'none', stroke: C.grp, 'stroke-width': 9, 'stroke-linejoin': 'round' }, tiles[3]);
    const sq = el('path', { d: 'M-50 -40 H50 V60 H-50 Z', fill: 'none', stroke: C.ten, 'stroke-width': 9, 'stroke-linejoin': 'round' }, tiles[3]);
    const ci = el('path', { d: 'M-130 -40 A50 50 0 1 0 -130 60 A50 50 0 1 0 -130 -40 Z', fill: 'none', stroke: C.hund, 'stroke-width': 9 }, tiles[3]);

    // ================= world C: the staircase of 22 lessons, the star, the medal
    const worldC = el('g', {}, a.hero);
    const steps = Array.from({ length: STEPS }, (_, i) => el('rect', { x: SX(i) - 20.5, y: SY(i), width: 41, height: 960 - SY(i), rx: 3, fill: i < 11 ? C.ten : C.sand }, worldC));
    const here = el('circle', { cx: SX(10), cy: SY(10) - 28, r: 16, fill: C.goldLight, stroke: C.gold, 'stroke-width': 4 }, worldC);
    const starPath = (r: number) => Array.from({ length: 10 }, (_, i) => { const an = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; return `${(Math.cos(an) * rr).toFixed(1)} ${(Math.sin(an) * rr).toFixed(1)}`; }).join(' L');
    const star = el('path', { d: 'M' + starPath(42) + 'Z', fill: C.goldLight, stroke: C.gold, 'stroke-width': 5, 'stroke-linejoin': 'round' }, worldC);
    const medal = el('g', {}, worldC);
    el('path', { d: 'M-70 60 L-110 250 L-60 220 L-30 270 L0 90 Z', fill: C.grp }, medal);
    el('path', { d: 'M70 60 L110 250 L60 220 L30 270 L0 90 Z', fill: C.ten }, medal);
    el('circle', { cx: 0, cy: 0, r: 130, fill: C.gold }, medal);
    el('circle', { cx: 0, cy: 0, r: 108, fill: C.goldLight, stroke: '#C98B1E', 'stroke-width': 5 }, medal);
    el('path', { d: 'M' + starPath(62) + 'Z', fill: C.gold, opacity: 0.9 }, medal);
    const banner = el('g', {}, worldC);
    el('rect', { x: -230, y: -50, width: 460, height: 100, rx: 30, fill: C.white, stroke: C.hund, 'stroke-width': 6 }, banner);
    ann(txt('فارس الأرقام', 0, 4, 58, C.hundDark, banner));
    const MED = { x: CXW + 10, y: 260 };   // over the middle of the staircase, so the medal and its title sit centred on a phone (live check Dec 13)

    // ================= the symbol strip (logical 1000 × 220)
    const card = el('rect', { x: -470, y: -92, width: 940, height: 184, rx: 46, fill: C.white, stroke: '#E2D6C2', 'stroke-width': 3 }, a.sym);
    const S = (s: string, col: string, size = 104) => { const e = txt('', 0, 6, size, col, a.sym); setNum(e, s); return e; };
    const s12 = S('١٢', C.grpText), s3 = S('٣', C.tenDark), sQ = S('؟', C.ink);
    const e6 = S('٢ × ٦ = ١٢', C.ink, 96), e34 = S('٣ × ٤ = ١٢', C.ink, 96), eD = S('١٢ ÷ ٣ = ؟', C.ink, 96), eD4 = S('١٢ ÷ ٣ = ٤', C.tenDark, 96);
    const wM = S('المتر', C.hundDark, 92), wK = S('الكيلوجرام', C.hundDark, 88), wW = S('الأسبوع = ٧ أيام', C.ink, 80), wY = S('السنة = ١٢ شهرًا', C.ink, 80);
    const wF = S('فارس الأرقام', C.hundDark, 92);
    const SYM = [s12, s3, sQ, e6, e34, eD, eD4, wM, wK, wW, wY, wF];
    const rise = (e: Element, t: number, on: number, off = Infinity, x = 0) => {
      const k = P(t, on, 0.26, 'oc') * (1 - P(t, off, 0.18, 'ic'));
      op(e, k); if (k > 0) e.setAttribute('transform', `translate(${x} ${(1 - k) * 12})`);
      return k;
    };
    const popS = (k: number) => (k <= 0 ? 0.6 : lerp(0.6, 1, E.ob(k)));
    const pulseK = (t: number, at: number) => P(t, at, 0.15) * (1 - P(t, at + 0.15, 0.2));

    return (t: number) => {
      // ---------- the worlds
      op(worldA, 1 - P(t, W.then3 + 0.6, 0.4, 'ic'));
      op(worldB, P(t, W.then3 - 0.4, 0.3) * (1 - P(t, W.atEnd + 0.5, 0.4, 'ic')));
      op(worldC, P(t, W.atEnd - 0.5, 0.3));

      // ---------- ١ twelve pencils drop into one row; the friends come, each beside their cup
      const toRows2 = P(t, W.six, 0.8, 'ioc'), toG3 = P(t, W.helps, 0.8, 'ioc');
      const inCupNow = [0, 0, 0];
      pens.forEach((g, i) => {
        const arrive = P(t, 0.05 + i * 0.08, 0.4, 'oc');
        const a0 = row1(i), b = rows2(i), c3 = grp3(i);
        let x = lerp(lerp(a0.x, b.x, toRows2), c3.x, toG3), y = lerp(lerp(a0.y, b.y, toRows2), c3.y, toG3) - 160 * (1 - arrive);
        let r = 0;
        // the deal: pencil c of group r goes into cup r in round c
        const row = Math.floor(i / 4), col = i % 4, k = col * 3 + row, q = P(t, DEAL(k), LAND, 'ioc'), to = inCup(row, col);
        if (q > 0) { x = lerp(x, to.x, q); y = lerp(y, to.y, q) - 40 * Math.sin(Math.PI * q); r = lerp(0, to.r, q); }
        if (q >= 1) inCupNow[row]++;
        op(g, Math.min(1, arrive * 2)); tr(g, x, y, PS, r);
      });
      mats.forEach((m, i) => op(m, 0.75 * P(t, W.three + i * 0.18, 0.35)));
      friends.forEach((g, i) => { const k = P(t, W.three + i * 0.18, 0.35); op(g, k); tr(g, AVX(i), FY, popS(k)); });
      cups.forEach((g, i) => op(g, P(t, W.friends + i * 0.12, 0.3)));
      glow.forEach((e, i) => op(e, Math.max(pulseK(t, W.like + i * 0.22), pulseK(t, W.four + 0.1))));
      op(qMark, P(t, W.how, 0.3) * (1 - P(t, W.finish, 0.3)));
      const fr = (f: { g: SVGGElement; ring: SVGRectElement; lb: SVGGElement; ly: number; cx: number }, on: number, off: number) => {
        const k = P(t, on, 0.45, 'ios'); draw(f.ring, k); op(f.g, (k > 0 ? 1 : 0) * (1 - P(t, off, 0.3)));
        const l = P(t, on + 0.3, 0.3); op(f.lb, l); tr(f.lb, f.cx, f.ly, popS(l));
      };
      frames2.forEach((f, i) => fr(f, W.six + 0.75 + i * 0.25, W.helps - 0.1));
      frames3.forEach((f, i) => fr(f, W.helps + 0.8 + i * 0.2, DEAL(0) - 0.15));
      counts.forEach((c, r) => {
        const n = inCupNow[r]; op(c.g, n ? 1 : 0); if (n) setNum(c.n, n);
        tr(c.g, CUPX(r), BADGE_Y, (n ? 1 : 0.6) * (1 + 0.18 * Math.max(...[0, 1, 2, 3].map(c => pulseK(t, DEAL(c * 3 + r) + LAND)), pulseK(t, W.four + r * 0.12))));
      });

      // ---------- ٣ the four cards
      tiles.forEach((g, i) => { const k = P(t, [W.measure, W.weigh, W.know, W.draw][i], 0.35); op(g, k); tr(g, TILE[i].x, TILE[i].y, popS(k)); });
      sticks.forEach((g, k) => { const q = P(t, W.measureB + 0.2 + k * 0.42, 0.3, 'oc'); op(g, q); tr(g, 190 - (k + 1) * 126 + 2 + 30 * (1 - q), -30); });
      const drop = P(t, W.weighB, 0.55, 'oc');
      set(meat, { y: lerp(-170, -128, drop) }); op(meat, P(t, W.weighB - 0.3, 0.3));
      op(reading, P(t, W.kilo, 0.25)); op(zero, 1 - P(t, W.kilo, 0.25));
      days.forEach((d, i) => set(d, { fill: t >= W.days + i * 0.14 ? C.tenSoft : C.white, stroke: t >= W.days + i * 0.14 ? C.ten : C.line }));
      const nd = days.filter((_, i) => t >= W.days + i * 0.14).length; setNum(dayN, nd ? String(nd) : '');
      months.forEach((m, i) => set(m, { fill: t >= W.year + i * 0.06 ? '#E6DAF5' : C.white, stroke: t >= W.year + i * 0.06 ? C.hund : C.line }));
      const nm = months.filter((_, i) => t >= W.year + i * 0.06).length; setNum(monN, nm ? String(nm) : '');
      [tri, sq, ci].forEach((e, i) => { const k = P(t, W.shapes + i * 0.3, 0.5, 'ios'); draw(e as SVGElement, k); op(e, k > 0 ? 1 : 0); });

      // ---------- ٤ the staircase, the star, the medal
      steps.forEach((s, i) => { const k = P(t, W.atEnd + i * 0.035, 0.3, 'oc'); op(s, k); s.setAttribute('transform', `translate(0 ${40 * (1 - k)})`); });
      op(here, P(t, W.atEnd + 0.5, 0.3));
      const sk = P(t, W.challenge, 0.35), fly = P(t, W.title, 0.8, 'ioc');
      const sx = SX(STEPS - 1), sy = SY(STEPS - 1) - 60;
      op(star, sk * (1 - fly)); tr(star, sx, sy, popS(sk) * (1 + 0.15 * pulseK(t, W.waits)));
      op(medal, fly); tr(medal, lerp(sx, MED.x, fly), lerp(sy, MED.y, fly) - 80 * Math.sin(Math.PI * fly), lerp(0.3, 1, fly) * (1 + 0.05 * pulseK(t, W.ready)));
      const bk = P(t, W.knight, 0.3); op(banner, bk); tr(banner, MED.x, MED.y + 255, popS(bk));

      // ---------- the symbol strip
      SYM.forEach(e => op(e, 0));
      const ks = [
        rise(s12, t, W.pencils, W.finish, 230), rise(s3, t, W.friends, W.finish, -230), rise(sQ, t, W.share, W.finish),
        rise(e6, t, W.six + 0.4, W.then), rise(e34, t, W.multB, W.divB - 0.1), rise(eD, t, W.divB, W.four), rise(eD4, t, W.four, W.then3),
        rise(wM, t, W.metre, W.weighB), rise(wK, t, W.kilo, W.know), rise(wW, t, W.week, W.months), rise(wY, t, W.year, W.draw), rise(wF, t, W.knight),
      ];
      op(card, Math.max(...ks));
    };
  },
};

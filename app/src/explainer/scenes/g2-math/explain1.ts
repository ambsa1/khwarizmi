// الصف الثاني · الرياضيات · الشرح الأول (قبل د01). 47.4 s of narration (شرح1.mp3, شرح1-توقيت.json, as recorded), then a
// silent tail of TAIL s in which the closing question is answered on screen (review item 6).
// Rebuilt 2026-12-06 after the owner's reviews: the airliner is ONLY the hook (and a short return for the closing question);
// the ideas themselves live in their own worlds, joined by smooth transitions (02أ القسم ٥):
//   ١ الخطّاف   a real airliner (public-domain drawing, ./airliner.svg) on the tarmac: hundreds of windows light up;
//              a zoom bubble shows ONE row of 10 seats, counted, then its 10 passengers.
//   ⟶ push     the plane takes off; the desk comes in from the right.
//   ٢ الرحلة    things a child can count (owner-approved storyboard «لوحة-لقطات-العد-بالأقلام»): ten pencils, counted one by
//              one, tied with a band = a bundle of ten; bundles fill ten slots on «عَشَرةً عَشَرة»; the ten bundles go
//              into a box (= a hundred); boxes, each labelled «١٠٠», fill ten slots; a big band ties ten boxes = a thousand.
//              The strip says each step as a rule: ١٠ آحاد = ١ عشرة · ١٠ عشرات = ١ مئة · ١٠ مئات = ١ ألف.
//              Pencil: the shapes of Openclipart 214636 «Color Pencil» (GusEinstein, CC0); boxes: ./box-open.svg,
//              ./box-closed.svg (Openclipart 15871 / 15872, mcol, CC0).
//   ⟶ push     the whole scene slides right to left into the balloon world.
//   ٣ الفكرة    balloons: two join (٣ + ٢ = ٥), one floats away (٥ − ١ = ٤), 7 against 4 (٧ > ٤), ٤ + ٤ + ٤ -> ×.
//   ⟶ push     back to the airliner, parked, with a bubble on its cabin:
//   ٤ الدعوة    3 rows of 4 seats -> ٣ × ٤ = ؟, left open while the voice ends; then (no voice) the three rows are ringed
//              as three groups of four, counted ٤، ٨، ١٢, and the ؟ becomes ١٢ (٣ × ٤ = 3 groups of 4, as in د07).
// Every number drawn goes through setNum (bigger zero, air between digits: review item 44).
// Book colours: tens teal, hundreds and the thousand purple, groups coral. Every beat starts on a word start.
import { P, E, cl, lerp, setNum, type Api, type Scene, type Win } from '../../core';
import AIRLINER from './airliner.svg?raw';   // "Airliner" by sagism, openclipart.org/detail/169030, Public Domain (CC0)
import BOX_OPEN from './box-open.svg?raw';   // "open box" by mcol, openclipart.org/detail/15871, CC0
import BOX_CLOSED from './box-closed.svg?raw';   // "closed box" by mcol, openclipart.org/detail/15872, CC0

const C = {
  skyTop: '#CFE3F2', skyLow: '#EEF5FA', paper: '#FBF3E4', tarmac: '#C9CFD6', runway: '#FFFFFF', ink: '#26364A', soft: '#6B7A8C',
  floor: '#F2EADB', seat: '#8FA3B8', seatBack: '#6F849B', seatArm: '#5E7289',
  ten: '#178F7A', tenDark: '#0E6B5B', tenLight: '#3FB39C', tenSoft: '#CDEBE3',
  hund: '#7B4FB8', hundDark: '#5A3391', hundLight: '#A27BDA',
  grp: '#E2643F', grpText: '#B23E1C', grpLight: '#F49A7C', skin: '#8A5A3C', shirt: '#E2643F', white: '#FFFFFF',
  window: '#7F8790', windowLit: '#FFD15C',
};
// ---- word starts (s) from شرح1-توقيت.json (the narration as recorded, not edited)
const W = {
  plane: 2.08, hundreds: 3.6, crew: 6.96, count: 8.16, people: 9.28,
  hello: 11.4, book: 13.16, big: 16.08, tens1: 18.28, tens2: 19.16,
  then: 20.2, hund1: 20.48, hund2: 21.32, until: 22.2, thousand: 23.4,
  learn: 24.8, add: 25.92, sub: 26.48, know: 27.48, bigger: 29.2, when: 30.12,
  rep1: 30.48, rep2: 31.44, rep3: 32.4, faster: 33.84, mult: 36.16, three: 37.8,
  four: 40.48, howMany: 42.24, answer: 45.0, go: 46.08, end: 47.4,
};
/** the voice ends at W.end; the answer of the closing question is shown after it, in silence */
const REV = W.end + 0.45;                                         // the first row is ringed
const ANS = REV + 1.9;                                            // ؟ -> ١٢
export const TAIL = 3.4;
export const TOTAL = W.end + TAIL;

/** the captions write the spoken numbers as digits (review item 55): narration word -> what the caption shows */
export const SAY_NUM: Record<string, string> = { 'عَشَرةً': '١٠', 'عَشَرة،': '١٠،', 'مِئةً': '١٠٠', 'مِئة،': '١٠٠،', 'ألف.': '١٠٠٠.', 'ثلاثة': '٣', 'أربعة': '٤' };
/** shown on the stage before the start (no voice: a short line of what the explainer is about) */
export const POSTER = 'نعدّ بالعشرات والمئات حتى ١٠٠٠، ونتعرّف على الضرب';
const BACK = 36.85;   // the push back to the airliner (arrives on «ثلاثة»)
const PEN = (i: number) => 12.55 + i * 0.42;                      // pencil i arrives
const LANDB = (k: number) => W.tens2 + 0.39 + k * 0.08;            // bundle k+2 lands («عَشَرةً عَشَرة»)
const INBOX = 20.55, CLOSE = 21.0;                                // the ten bundles go into the box; it closes on «مِئةً»
const BOXON = (j: number) => W.hund2 + 0.3 + (j - 1) * 0.1;       // box j+1 lands («مِئةً مِئة»)

// ---- world A: the airliner (drawing units 511.82 × 177.33, nose on the left = the way an Arabic reader looks ahead)
const PL = { x: 50, y: 380, s: 900 / 511.82 };
const plPt = (x: number, y: number) => ({ x: PL.x + x * PL.s, y: PL.y + y * PL.s });
const LENS1 = { x: 430, y: 175, r: 235 };
const CABIN1 = plPt(300, 128);
// seats seen from above (the passengers face the top of the bubble)
const S1 = { w: 34, h: 46, gap: 4, aisle: 18, groups: [3, 4, 3] };
const rowXs = (s: { w: number; gap: number; aisle: number; groups: number[] }, cx: number) => {
  const total = s.groups.reduce((a, n) => a + n * s.w + (n - 1) * s.gap, 0) + s.aisle * (s.groups.length - 1);
  const xs: number[] = []; let x = cx + total / 2 - s.w;      // index 0 = the right-most seat (counting starts on the right)
  s.groups.forEach((n, g) => { for (let i = 0; i < n; i++) { xs.push(x); x -= s.w + s.gap; } x += s.gap; if (g < s.groups.length - 1) x -= s.aisle; });
  return xs;
};
const SEAT1_X = rowXs(S1, LENS1.x), SEAT1_Y = LENS1.y - S1.h / 2;

// ---- world B: the desk. A pencil is 50 wide and PH long (tip at 0,0); a bundle is ten pencils side by side.
const PH = 320, PS = 0.9;                                      // pencil length; pencil scale while they are counted one by one
const penX = (i: number, sp: number) => (4.5 - i) * sp;        // pencil 0 on the right (counting starts on the right)
const BS = 0.3, BW = 524 * BS, BH = PH * BS;                   // a bundle in its slot
const slotB = (i: number) => ({ x: 500 + (2 - (i % 5)) * (BW + 22), y: 330 + Math.floor(i / 5) * (BH + 60) });   // top centre
const BOXW = 400, BOXH = BOXW * 40.938 / 51.089, BX = { x: 500, y: 790 };   // the box of a hundred (centre)
const KS = 170 / BOXW;                                         // a box in its slot
const slotK = (j: number) => ({ x: 500 + (2 - (j % 5)) * 188, y: 398 + Math.floor(j / 5) * 186 });   // centre

// ---- world C: balloons
const CX = 1520;                       // next to world B, so the push shows the next world coming in
// ---- world D: the airliner again, parked, with a bubble on 3 rows of 4 seats
const DX = 2620, PL2 = { x: DX - 350, y: 690, s: 700 / 511.82 };
const LENS2 = { x: DX, y: 420, r: 225 };
const S2 = { w: 46, h: 56, gap: 6, aisle: 26, groups: [2, 2], pitch: 74 };
const SEAT2_X = rowXs(S2, LENS2.x), SEAT2_Y0 = LENS2.y - 125;

// ---- the camera (02أ القسم ٦): windows per moment; moves 0.8–1.2 s, easeInOutSine
type Key = { at: number; d: number; P: Win; L?: Win };
const KEYS: Key[] = [
  { at: 0, d: 0, P: { x: 500, y: 560, w: 940, h: 760 }, L: { x: 500, y: 540, w: 1040, h: 560 } },
  { at: W.crew - 0.2, d: 1.0, P: { x: 490, y: 380, w: 940, h: 1000 }, L: { x: 480, y: 360, w: 1050, h: 860 } },
  { at: W.hello + 0.15, d: 1.2, P: { x: 500, y: 430, w: 800, h: 620 }, L: { x: 500, y: 430, w: 1000, h: 560 } },
  { at: W.tens2 - 0.05, d: 0.8, P: { x: 500, y: 610, w: 980, h: 960 }, L: { x: 500, y: 600, w: 1240, h: 860 } },
  { at: W.hund2 - 0.1, d: 0.8, P: { x: 500, y: 480, w: 1000, h: 800 }, L: { x: 500, y: 480, w: 1160, h: 600 } },
  { at: W.learn, d: 1.0, P: { x: CX, y: 420, w: 790, h: 900 }, L: { x: CX, y: 450, w: 980, h: 680 } },
  { at: BACK, d: 0.95, P: { x: DX, y: 560, w: 940, h: 1000 }, L: { x: DX, y: 560, w: 1000, h: 800 } },
];
function camera(t: number, portrait: boolean): Win {
  let w = portrait ? KEYS[0].P : (KEYS[0].L ?? KEYS[0].P);
  for (let i = 1; i < KEYS.length; i++) {
    const k = KEYS[i]; if (t < k.at) break;
    const to = portrait ? k.P : (k.L ?? k.P), p = E.ios(cl((t - k.at) / k.d));
    w = { x: lerp(w.x, to.x, p), y: lerp(w.y, to.y, p), w: lerp(w.w, to.w, p), h: lerp(w.h, to.h, p) };
  }
  return w;
}

/** reduced motion: each beat jumps to its settled picture (start of beat -> time its picture is complete) */
export const STILLS: [number, number][] = [
  [0, 0.01], [W.plane, 3.4], [W.hundreds, 5.0], [W.crew, 8.0], [W.count, 9.2], [W.people, 10.0], [W.hello, 13.0],
  [PEN(0), PEN(9) + 0.5], [W.tens1 - 0.2, W.tens1 + 0.5], [W.tens2 - 0.05, LANDB(8) + 0.3],
  [INBOX - 0.3, CLOSE + 0.45], [W.hund2 - 0.1, BOXON(9) + 0.3],
  [W.thousand - 0.3, W.thousand + 0.6],
  [W.learn, W.learn + 1.1], [W.add, W.add + 0.55], [W.sub, W.sub + 0.9], [W.know, W.know + 1.1], [W.bigger, W.bigger + 0.5],
  [W.when, W.when + 0.3], [W.rep1, W.rep1 + 0.5], [W.rep2, W.rep2 + 0.5], [W.rep3, W.rep3 + 0.5], [W.faster, W.faster + 1.0],
  [W.mult, W.mult + 0.6], [BACK, BACK + 1.15], [W.three, W.three + 1.4], [W.four, W.four + 1.1],
  [W.howMany, W.howMany + 0.8], [W.answer, W.answer + 0.6], [W.go, W.end],
  [REV, REV + 0.55], [REV + 0.6, REV + 1.15], [REV + 1.2, REV + 1.75], [ANS, TOTAL],
];

const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`; };

/** a seat seen from above, with an optional passenger (head and shoulders) */
function seat(a: Api, p: Element, x: number, y: number, w: number, h: number) {
  const g = a.el('g', {}, p);
  a.el('rect', { x: x - 2, y: y + 4, width: w + 6, height: h, rx: w * 0.3, fill: '#2B2118', opacity: 0.12 }, g);   // soft shadow on the floor
  a.el('rect', { x: x - 3, y: y + h * 0.18, width: 5, height: h * 0.66, rx: 2.5, fill: C.seatArm }, g);
  a.el('rect', { x: x + w - 2, y: y + h * 0.18, width: 5, height: h * 0.66, rx: 2.5, fill: C.seatArm }, g);
  a.el('rect', { x, y, width: w, height: h * 0.8, rx: w * 0.28, fill: C.seat }, g);
  a.el('rect', { x: x - 1, y: y + h * 0.7, width: w + 2, height: h * 0.3, rx: w * 0.2, fill: C.seatBack }, g);
  a.el('rect', { x: x + w * 0.15, y: y + h * 0.06, width: w * 0.7, height: h * 0.1, rx: h * 0.05, fill: C.white, opacity: 0.25 }, g);   // cushion light
  const who = a.el('g', {}, g);
  a.el('ellipse', { cx: x + w / 2, cy: y + h * 0.66, rx: w * 0.46, ry: h * 0.17, fill: C.shirt }, who);
  a.el('circle', { cx: x + w / 2, cy: y + h * 0.5, r: w * 0.27, fill: C.skin }, who);
  a.el('path', { d: `M${x + w * 0.24} ${y + h * 0.47} a${w * 0.27} ${w * 0.27} 0 0 1 ${w * 0.52} 0 z`, fill: '#2B2118' }, who);   // hair
  return { g, who };
}

/** a zoom bubble: rim, floor, a pointer to the spot it magnifies; content goes in `inner` (clipped to the circle) */
function bubble(a: Api, p: Element, l: { x: number; y: number; r: number }, to: { x: number; y: number }, id: string) {
  const g = a.el('g', {}, p);
  const ang = Math.atan2(to.y - l.y, to.x - l.x), bx = l.x + Math.cos(ang) * l.r, by = l.y + Math.sin(ang) * l.r;
  const ptr = a.el('path', { d: `M${bx - 26} ${by} L${to.x} ${to.y} L${bx + 26} ${by} Z`, fill: C.white, opacity: 0.85 }, g);
  a.el('circle', { cx: to.x, cy: to.y, r: 9, fill: C.white, stroke: C.ink, 'stroke-width': 4 }, g);
  const clip = a.el('clipPath', { id }, a.defs); a.el('circle', { cx: l.x, cy: l.y, r: l.r }, clip);
  a.el('circle', { cx: l.x, cy: l.y, r: l.r + 10, fill: C.white }, g);
  const inner = a.el('g', { 'clip-path': `url(#${id})` }, g);
  a.el('rect', { x: l.x - l.r, y: l.y - l.r, width: 2 * l.r, height: 2 * l.r, fill: C.floor }, inner);
  a.el('rect', { x: l.x - l.r, y: l.y - l.r, width: 22, height: 2 * l.r, fill: '#E3D7C2' }, inner);        // cabin walls
  a.el('rect', { x: l.x + l.r - 22, y: l.y - l.r, width: 22, height: 2 * l.r, fill: '#E3D7C2' }, inner);
  a.el('circle', { cx: l.x, cy: l.y, r: l.r + 4, fill: 'none', stroke: C.ink, 'stroke-width': 8 }, g);
  return { g, inner, ptr };
}

/** a balloon: body + shine + knot (the string is drawn separately, to its bunch's hand) */
function balloon(a: Api, p: Element) {
  const g = a.el('g', {}, p);
  const s = a.el('path', { d: '', fill: 'none', stroke: '#8A7A6A', 'stroke-width': 3, 'stroke-linecap': 'round' }, p);
  p.appendChild(g);   // the body above its string
  a.el('path', { d: 'M0 -46 C26 -46 36 -24 36 -6 C36 20 16 38 0 42 C-16 38 -36 20 -36 -6 C-36 -24 -26 -46 0 -46 Z', fill: 'url(#balloon)' }, g);
  a.el('path', { d: 'M0 -46 C26 -46 36 -24 36 -6 C36 20 16 38 0 42', fill: 'none', stroke: C.grpText, 'stroke-width': 2, opacity: 0.25 }, g);   // shade edge
  a.el('path', { d: 'M-5 41 Q0 44 5 41 L4 48 Q0 50 -4 48 Z', fill: C.grpText }, g);                                                        // the knot
  a.el('path', { d: 'M-20 -30 Q-24 -14 -16 -2', fill: 'none', stroke: C.white, 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.55 }, g); // shine
  a.el('circle', { cx: -14, cy: -36, r: 3.5, fill: C.white, opacity: 0.7 }, g);
  return { g, s };
}

export const scene: Scene = {
  total: TOTAL,
  window: camera,
  build(a) {
    const { el, txt, op, set, tr, ann, draw } = a;

    // ---- background: sky (part 1 and 4) and the book's warm paper (parts 2–3), screen-wide
    const grad = el('linearGradient', { id: 'sky1', x1: 0, y1: 0, x2: 0, y2: 1 }, a.defs);
    el('stop', { offset: 0, 'stop-color': C.skyTop }, grad); el('stop', { offset: 1, 'stop-color': C.skyLow }, grad);
    const sky = el('rect', { x: 0, y: 0, width: 10, height: 10, fill: 'url(#sky1)' }, a.bg);
    const paper = el('rect', { x: 0, y: 0, width: 10, height: 10, fill: C.paper }, a.bg);
    a.onLayout((_, Wd, Hd) => { set(sky, { width: Wd, height: Hd }); set(paper, { width: Wd, height: Hd }); });

    // ================= world A: the airliner on the tarmac
    const worldA = el('g', {}, a.hero);
    const cloud = (x: number, y: number, s: number) => { const g = el('g', {}, worldA); tr(g, x, y, s);
      for (const [cx, cy, r] of [[0, 0, 34], [38, -14, 42], [80, 0, 32], [40, 12, 34]]) el('circle', { cx, cy, r, fill: C.white, opacity: 0.9 }, g); return g; };
    const clouds = [cloud(120, 160, 1.1), cloud(760, 110, 0.9), cloud(860, 330, 0.7)];
    // the ground: a soft patch of tarmac that fades into the sky (no hard edges cut by the frame) and a contact shadow
    const tg = el('radialGradient', { id: 'tarmacSoft' }, a.defs);
    [[0, 0.95], [0.6, 0.7], [1, 0]].forEach(([o, k]) => el('stop', { offset: o, 'stop-color': C.tarmac, 'stop-opacity': k }, tg));
    const soil = (p: Element, cx: number, cy: number, rx: number) => {
      el('ellipse', { cx, cy: cy + 30, rx, ry: rx * 0.17, fill: 'url(#tarmacSoft)' }, p);
      return el('ellipse', { cx, cy: cy + 4, rx: rx * 0.62, ry: 12, fill: '#2B2118', opacity: 0.12 }, p); };
    const ground = el('g', {}, worldA);
    const shadow1 = soil(ground, PL.x + 450, PL.y + 177 * PL.s, 620);   // the contact shadow travels with the plane
    // the drawing itself (inlined so its 104 windows can light up)
    const plane = el('g', {}, worldA), drawing = el('g', { id: 'airliner' }, plane);   // `drawing` stays untransformed (reused by <use>)
    const src = new DOMParser().parseFromString(AIRLINER, 'image/svg+xml').documentElement;
    for (const n of Array.from(src.childNodes)) drawing.appendChild(document.importNode(n, true));
    const windows = Array.from(plane.querySelectorAll('rect')).filter(r => +(r.getAttribute('width') ?? 99) < 3.2 && +(r.getAttribute('height') ?? 99) < 4)
      .map(r => ({ r, x: (r as SVGRectElement).x.baseVal.value })).sort((p, q) => p.x - q.x).map(o => o.r);
    const b1 = bubble(a, worldA, LENS1, CABIN1, 'lens1');
    const row1 = SEAT1_X.map(x => seat(a, b1.inner, x, SEAT1_Y, S1.w, S1.h));
    const cnt = el('g', {}, b1.g); el('rect', { x: -50, y: -32, width: 100, height: 64, rx: 20, fill: C.white, stroke: C.ten, 'stroke-width': 5 }, cnt);
    setNum(ann(txt('', 0, 3, 40, C.tenDark, cnt)), 10); tr(cnt, LENS1.x, LENS1.y + 120);

    // ================= world B: the desk — pencils, bundles of ten, boxes of a hundred, ten boxes = a thousand
    const worldB = el('g', {}, a.hero);
    // the pencil (Openclipart 214636 «Color Pencil», GusEinstein, CC0): four body strips, the wood cone, the lead; tip at 0,0
    const cone = el('linearGradient', { id: 'penCone', gradientUnits: 'userSpaceOnUse', x1: 260, y1: 632.36, x2: 290, y2: 622.36 }, a.defs);
    el('stop', { offset: 0, 'stop-color': '#deaa87' }, cone); el('stop', { offset: 1, 'stop-color': '#ffe6d5' }, cone);
    const pen = el('g', { id: 'pen' }, a.defs), penIn = el('g', { transform: 'translate(-275 -582.36)' }, pen), BODY = PH - 70;
    [[250, 10, '#d4aa00'], [260, 15, '#fc0'], [275, 15, '#ffd42a'], [290, 10, '#ffe680']].forEach(([x, w, f]) =>
      el('rect', { x, y: 642.36, width: w, height: BODY, fill: f }, penIn));
    el('rect', { x: 250, y: 642.36 + BODY - 4, width: 50, height: 14, rx: 3, fill: '#b38f00' }, penIn);
    el('path', { d: 'm 250,642.3622 c 2.20838,3.96035 3.45802,12.13915 9.32538,0 7.0061,8.80979 12.0177,8.11775 15.95403,0 7.0125,12.15708 11.34491,6.61808 14.50365,0 3.40565,4.85175 10.21694,7.97853 10.21694,0 l -15,-35 -20,0 z', fill: 'url(#penCone)' }, penIn);
    el('path', { d: 'm 265,607.3622 5,-25 c 3.9228,-2.32892 7.17734,-1.63765 10,0 l 5,25 c -0.17101,4.68331 -2.02618,1.86445 -3.6671,0 -1.06186,1.88713 -1.45084,6.46579 -4.60092,0 -1.91707,3.10456 -3.89527,5.00684 -6.22478,0 -3.70376,2.28315 -4.11983,0.548 -5.5072,0 z', fill: '#b38f00' }, penIn);
    // the band of a bundle: teal, with «١٠» on a white label (the band = "these ten belong together")
    const band = (p: Element) => { const g = el('g', {}, p);
      el('rect', { x: -262, y: PH * 0.5, width: 524, height: 70, rx: 22, fill: C.ten, stroke: C.tenDark, 'stroke-width': 5 }, g);
      el('rect', { x: -70, y: PH * 0.5 - 8, width: 140, height: 86, rx: 24, fill: C.white, stroke: C.tenDark, 'stroke-width': 5 }, g);
      setNum(txt('', 0, PH * 0.5 + 38, 66, C.tenDark, g), 10); return g; };
    const bundleDef = el('g', { id: 'bundle' }, a.defs);
    for (let i = 0; i < 10; i++) el('use', { href: '#pen', x: penX(i, 50), y: 0 }, bundleDef);
    band(bundleDef);
    // the boxes (Openclipart 15871 / 15872, mcol, CC0) as symbols, drawn centred at 0,0, BOXW wide
    const symbol = (id: string, raw: string) => { const src = new DOMParser().parseFromString(raw, 'image/svg+xml').documentElement;
      const s = el('symbol', { id, viewBox: src.getAttribute('viewBox') ?? '0 0 51.089 40.9' }, a.defs);
      for (const n of Array.from(src.childNodes)) s.appendChild(document.importNode(n, true)); };
    symbol('boxOpen', BOX_OPEN); symbol('boxClosed', BOX_CLOSED);
    // the first ten: separate pencils (counted), then pushed together and tied
    const first = el('g', {}, worldB);
    const pens = Array.from({ length: 10 }, () => el('use', { href: '#pen' }, first));
    const firstBand = band(first);
    // bundles 2…10 (drawn behind the box: they go into it)
    const bundles = Array.from({ length: 9 }, () => el('use', { href: '#bundle' }, worldB));
    const boxOpen = el('g', {}, worldB);
    el('use', { href: '#boxOpen', x: -210, y: -210 * 40.821 / 51.089, width: 420, height: 420 * 40.821 / 51.089 }, boxOpen);
    // ten closed boxes, each with its purple «١٠٠» sticker. The sticker grows as the box shrinks into its slot, so every
    // box in the thousand still says what it holds (review item 55: the boxes used to show blank stickers)
    const STK = { x: -BOXW / 2 + BOXW * 0.4, y: -BOXH / 2 + BOXH * 0.6, big: 0.77, slot: 1.52 };
    const boxes = Array.from({ length: 10 }, () => { const g = el('g', {}, worldB);
      el('ellipse', { cx: 0, cy: BOXH * 0.47, rx: BOXW * 0.5, ry: BOXH * 0.08, fill: '#2B2118', opacity: 0.1 }, g);
      el('use', { href: '#boxClosed', x: -BOXW / 2, y: -BOXH / 2, width: BOXW, height: BOXH }, g);
      const st = el('g', {}, g); tr(st, STK.x, STK.y, STK.big);
      el('rect', { x: -100, y: -46, width: 200, height: 92, rx: 22, fill: C.white, stroke: C.hund, 'stroke-width': 7 }, st);
      const num = ann(txt('', 0, 4, 62, C.hundDark, st)); setNum(num, 100);
      return { g, st, num }; });
    // the big band round ten boxes, with «١٠٠٠»
    const strap = el('rect', { x: 18, y: 296, width: 964, height: 392, rx: 44, fill: 'none', stroke: C.hund, 'stroke-width': 18 }, worldB);
    const thou = el('g', {}, worldB); el('rect', { x: -150, y: -52, width: 300, height: 104, rx: 34, fill: C.white, stroke: C.hund, 'stroke-width': 8 }, thou);
    setNum(ann(txt('', 0, 4, 70, C.hundDark, thou)), 1000);

    // ================= world C: balloons
    const worldC = el('g', {}, a.hero);
    const bg2 = el('radialGradient', { id: 'balloon', cx: 0.36, cy: 0.3, r: 0.75 }, a.defs);
    el('stop', { offset: 0, 'stop-color': C.grpLight }, bg2); el('stop', { offset: 0.55, 'stop-color': C.grp }, bg2); el('stop', { offset: 1, 'stop-color': '#C24E2C' }, bg2);
    // where the strings of a bunch meet: a small ribbon bow (drawn at 0,0, placed with tr)
    const hand = (_x: number, _y: number) => { const g = el('g', {}, worldC);
      el('path', { d: 'M0 0 L-22 -12 Q-26 0 -22 12 Z M0 0 L22 -12 Q26 0 22 12 Z', fill: C.ten, stroke: C.tenDark, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
      el('path', { d: 'M-3 4 L-12 26 M3 4 L12 26', stroke: C.ten, 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
      el('circle', { cx: 0, cy: 0, r: 6, fill: C.tenDark }, g); return g; };
    // bunch A: add / take away; bunch B: the bigger group; then three equal bunches of four
    const A_SLOT = [[-62, -250], [0, -282], [62, -250], [-31, -340], [31, -340]];
    const balA = A_SLOT.map(() => balloon(a, worldC));
    const B_SLOT = [[-70, -240], [0, -260], [70, -240], [-105, -320], [-35, -335], [35, -335], [105, -320]];
    const balB = B_SLOT.map(() => balloon(a, worldC));
    const Q_SLOT = [[-36, -250], [36, -250], [-36, -330], [36, -330]];
    const QX = [CX + 250, CX, CX - 250];
    const balQ = QX.map(() => Q_SLOT.map(() => balloon(a, worldC)));
    const hands = { A: hand(0, 0), B: hand(0, 0), Q: QX.map(() => hand(0, 0)) };
    const glowB = el('ellipse', { cx: 0, cy: 0, rx: 175, ry: 150, fill: 'none', stroke: C.grp, 'stroke-width': 8, opacity: 0 }, worldC);
    const fast = el('rect', { x: CX - 370, y: 150, width: 740, height: 440, rx: 40, fill: 'none', stroke: C.grp, 'stroke-width': 8, 'stroke-dasharray': '1' }, worldC);
    const place = (b: { g: SVGGElement; s: SVGPathElement }, x: number, y: number, hx: number, hy: number, k: number, sc = 1) => {
      op(b.g, k); op(b.s, k); if (k <= 0) return;
      tr(b.g, x, y, sc * (0.6 + 0.4 * E.ob(Math.min(1, k * 1.0))));
      set(b.s, { d: `M${x} ${y + 46 * sc} Q${(x + hx) / 2 + 12} ${(y + hy) / 2} ${hx} ${hy}` });
    };

    // ================= world D: the airliner again, parked, 3 rows of 4 seats
    const worldD = el('g', {}, a.hero);
    soil(worldD, DX, PL2.y + 177 * PL2.s, 500);
    const plane2 = el('use', { href: '#airliner' }, worldD); tr(plane2, PL2.x, PL2.y, PL2.s);
    const b2 = bubble(a, worldD, LENS2, { x: PL2.x + 260 * PL2.s, y: PL2.y + 128 * PL2.s }, 'lens2');
    const grid = [0, 1, 2].map(r => SEAT2_X.map(x => seat(a, b2.inner, x, SEAT2_Y0 + r * S2.pitch, S2.w, S2.h)));
    const rowNum = [0, 1, 2].map(r => { const g = el('g', {}, worldD); el('circle', { cx: 0, cy: 0, r: 36, fill: C.ink }, g); setNum(ann(txt('', 0, 2, 46, C.white, g)), r + 1);
      tr(g, LENS2.x + LENS2.r + 58, SEAT2_Y0 + r * S2.pitch + S2.h / 2); return g; });
    const colY = SEAT2_Y0 + 2 * S2.pitch + S2.h + 14;
    const colBr = el('path', { d: `M${SEAT2_X[0] + S2.w} ${colY} v14 H${SEAT2_X[3]} v-14`, fill: 'none', stroke: C.grp, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, b2.inner);
    const colLbl = el('g', {}, worldD); el('rect', { x: -38, y: -28, width: 76, height: 56, rx: 18, fill: C.white, stroke: C.grp, 'stroke-width': 4 }, colLbl);
    setNum(ann(txt('', 0, 2, 36, C.grpText, colLbl)), 4); tr(colLbl, LENS2.x, colY + 52);
    // the answer (after the voice): each row ringed as one group of four, counted ٤، ٨، ١٢ beside the bubble
    const rowCy = (r: number) => SEAT2_Y0 + r * S2.pitch + S2.h / 2;
    const rings = [0, 1, 2].map(r => el('rect', { x: SEAT2_X[3] - 12, y: rowCy(r) - S2.h / 2 - 5, width: SEAT2_X[0] + S2.w - SEAT2_X[3] + 24, height: S2.h + 10,
      rx: 20, fill: 'none', stroke: C.grp, 'stroke-width': 5 }, b2.inner));
    const skips = [0, 1, 2].map(r => { const g = el('g', {}, worldD);
      el('rect', { x: -48, y: -30, width: 96, height: 60, rx: 18, fill: C.white, stroke: C.grp, 'stroke-width': 4 }, g);
      setNum(ann(txt('', 0, 2, 40, C.grpText, g)), (r + 1) * 4); tr(g, LENS2.x - LENS2.r - 64, rowCy(r)); return g; });

    // ================= the symbol strip (logical 1000 × 220): one card, built right to left
    const card = el('rect', { x: -470, y: -92, width: 940, height: 184, rx: 46, fill: C.white, stroke: '#D5DEE7', 'stroke-width': 3 }, a.sym);
    const S = (s: string, col: string, size = 118) => { const e = txt('', 0, 6, size, col, a.sym); setNum(e, s); return e; };
    // the rule of each step on the desk, said while it happens (review item 55: the explainer teaches, not only plays)
    const pv = [S('١٠ آحاد = ١ عشرة', C.tenDark, 84), S('١٠ عشرات = ١ مئة', C.hundDark, 84), S('١٠ مئات = ١ ألف', C.hundDark, 84)];
    const sAdd = S('٣ + ٢ = ٥', C.ink, 108), sSub = S('٥ − ١ = ٤', C.ink, 108);   // the balloons: 3 and 2 join, then 1 floats away
    const cmpL = S('٧', C.grpText, 124), cmpR = S('٤', C.grpText, 124);
    const cmpS = el('path', { d: 'M-24 -34 L24 0 L-24 34', fill: 'none', stroke: C.ink, 'stroke-width': 14, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, a.sym);   // «>» drawn, so the page's right-to-left text never mirrors it: it opens toward the bigger number (٧, on the side of the bigger bunch)
    const grp = [250, 0, -250].map(() => S('٤', C.grpText, 118)), gp = [125, -125].map(() => S('+', C.ink, 84));
    const sTimes = S('×', C.ink, 130);
    const e3 = S('٣', C.ink), eX = S('×', C.ink), e4 = S('٤', C.grpText), eEq = S('=', C.ink), eQ = S('؟', C.grpText), e12 = S('١٢', C.tenDark);
    const SYM = [...pv, sAdd, sSub, cmpL, cmpR, cmpS, ...grp, ...gp, sTimes, e3, eX, e4, eEq, eQ, e12];
    const rise = (e: Element, t: number, on: number, off = Infinity, x = 0) => {
      const k = P(t, on, 0.26, 'oc') * (1 - P(t, off, 0.18, 'ic'));
      op(e, k); if (k > 0) e.setAttribute('transform', `translate(${x} ${(1 - k) * 12})`);
    };
    const popS = (k: number) => (k <= 0 ? 0.6 : lerp(0.6, 1, E.ob(k)));
    const pulseK = (t: number, at: number) => P(t, at, 0.15) * (1 - P(t, at + 0.15, 0.15));

    return (t: number) => {
      // ---------- the worlds come and go
      const aOut = P(t, W.hello + 0.55, 0.45, 'ic');                     // world A leaves after take-off
      op(worldA, 1 - aOut);
      op(paper, P(t, W.hello + 0.2, 0.9, 'ios') * (1 - P(t, BACK, 0.9, 'ios')));
      op(worldB, P(t, W.hello, 0.05) * (1 - P(t, W.learn + 1.0, 0.3, 'ic')));
      op(worldC, P(t, W.hello, 0.05) * (1 - P(t, BACK + 1.0, 0.3, 'ic')));
      op(worldD, P(t, W.mult, 0.05));

      // ---------- ١ the airliner: arrives, windows light up, the crew's bubble, ten seats counted, ten passengers
      const arr = P(t, W.plane, 1.3, 'oc');
      const up = P(t, W.hello + 0.05, 1.0, 'ic');                    // take-off: forward (left) and up
      tr(plane, PL.x + 700 * (1 - arr) - 1300 * up, PL.y - 420 * up, PL.s, -9 * P(t, W.hello + 0.05, 0.9, 'ios'));
      op(plane, P(t, W.plane, 0.25));
      clouds.forEach((c, i) => tr(c, [120, 760, 860][i] - t * (6 + i * 3), [160, 110, 330][i], [1.1, 0.9, 0.7][i]));
      op(ground, P(t, W.plane, 0.8) * (1 - P(t, W.hello, 0.6, 'ic')));
      tr(shadow1, 700 * (1 - arr), 0); op(shadow1, 0.12 * (1 - up));
      const n = windows.length;
      windows.forEach((w, i) => { const k = P(t, W.hundreds + (i / n) * 0.9, 0.2); w.style.fill = mix(C.window, C.windowLit, k); });
      const bub = P(t, W.crew, 0.35) * (1 - P(t, W.hello, 0.35, 'ic'));
      op(b1.g, bub); if (bub > 0) b1.g.setAttribute('transform', `translate(${LENS1.x} ${LENS1.y}) scale(${popS(P(t, W.crew, 0.35))}) translate(${-LENS1.x} ${-LENS1.y})`);
      row1.forEach((s, i) => {
        const c = pulseK(t, W.count + i * 0.09);
        s.g.setAttribute('transform', `translate(${SEAT1_X[i] + S1.w / 2} ${SEAT1_Y + S1.h / 2}) scale(${1 + 0.18 * c}) translate(${-SEAT1_X[i] - S1.w / 2} ${-SEAT1_Y - S1.h / 2})`);
        op(s.who, P(t, W.people + i * 0.05, 0.25));
      });
      op(cnt, P(t, W.count + 0.95, 0.25));

      // ---------- push: the plane has taken off; the desk comes in from the right
      tr(worldB, 1100 * (1 - P(t, W.hello + 0.3, 1.0, 'ios')), 0);
      // ---------- ٢ ten pencils arrive one by one, are pushed together and tied: a bundle of ten
      // the tied bundle stays in the middle of the desk; it shrinks there (round its own centre) and only then slides to
      // the first slot, before bundle 2 lands (review item 70: it never sits off-centre at rest)
      const tie = P(t, W.tens1 - 0.25, 0.4, 'ioc'), shrink = P(t, W.tens2 - 0.16, 0.25, 'ioc'), slide = P(t, W.tens2 + 0.09, 0.28, 'ioc');
      const sp = lerp(70 / PS, 50, tie);
      pens.forEach((g, i) => { const k = P(t, PEN(i), 0.35, 'oc'); op(g, Math.min(1, k * 3)); set(g, { x: penX(i, sp), y: -60 * (1 - k) }); });
      const bk = P(t, W.tens1, 0.35, 'oc'), by = PH * 0.5 + 35;
      op(firstBand, bk > 0 ? 1 : 0); firstBand.setAttribute('transform', `translate(0 ${by}) scale(${Math.max(bk, 0.001)} 1) translate(0 ${-by})`);
      // ten bundles side by side (right to left), then all ten go into the box
      const mouth = (i: number) => ({ x: BX.x + (i - 4.5) * 14, y: BX.y - BOXH * 0.22 });
      const placeB = (g: Element, i: number, x: number, y: number, s: number, k: number) => {
        const st = INBOX + i * 0.03, q = P(t, st, 0.4, 'ic'), m = mouth(i);
        tr(g, lerp(x, m.x, q), lerp(y, m.y, q) - 140 * Math.sin(Math.PI * q), lerp(s, BS * 0.55, q));
        op(g, k * (1 - P(t, st + 0.28, 0.12)));
      };
      const s0 = slotB(0);
      const fs = lerp(PS, BS, shrink), fcy = lerp(300 + PH * PS / 2, s0.y + BH / 2, slide);
      placeB(first, 0, lerp(500, s0.x, slide), fcy - PH * fs / 2, fs, P(t, PEN(0), 0.05));
      bundles.forEach((g, k) => { const land = P(t, LANDB(k), 0.28, 'oc'), s = slotB(k + 1);
        placeB(g, k + 1, s.x, s.y - 70 * (1 - land), BS, Math.min(1, land * 3)); });
      // the box of a hundred: open, takes the ten bundles, closes; its «١٠٠» sticker comes with «مِئةً»
      const ob = P(t, INBOX - 0.3, 0.3, 'oc');
      op(boxOpen, ob * (1 - P(t, CLOSE, 0.2))); tr(boxOpen, BX.x, BX.y + 40 * (1 - ob));
      // ten boxes: the first is the closed box; at «مِئة،» it goes to its place and the others follow (right to left)
      boxes.forEach((b, j) => {
        const s = slotK(j);
        if (j === 0) {
          const go = P(t, W.hund2 - 0.05, 0.55, 'ioc');
          op(b.g, P(t, CLOSE, 0.2)); tr(b.g, lerp(BX.x, s.x, go), lerp(BX.y, s.y, go), lerp(1, KS, go));
          const stk = P(t, CLOSE + 0.1, 0.3);
          op(b.st, stk); tr(b.st, STK.x, STK.y, lerp(STK.big, STK.slot, go) * popS(stk));
        } else {
          const land = P(t, BOXON(j), 0.26, 'oc');
          op(b.g, Math.min(1, land * 3)); tr(b.g, s.x, s.y - 70 * (1 - land), KS); tr(b.st, STK.x, STK.y, STK.slot);
        }
      });
      // ten boxes, one big band: a thousand
      draw(strap, P(t, W.thousand - 0.1, 0.6, 'ios')); op(strap, P(t, W.thousand - 0.1, 0.05));
      op(thou, P(t, W.thousand + 0.1, 0.26)); tr(thou, 500, 296, popS(P(t, W.thousand + 0.1, 0.3)));

      // ---------- ٣ balloons
      const inA = P(t, W.learn + 0.5, 0.4), outAB = P(t, W.when - 0.15, 0.5, 'ic');
      const toCmp = P(t, W.know, 0.6, 'ioc');
      const ax = lerp(CX, CX + 200, toCmp), ay = 640;
      tr(hands.A, ax, ay - 380 * outAB); op(hands.A, inA * (1 - outAB));
      balA.forEach((b, i) => {
        let [x, y] = [ax + A_SLOT[i][0], ay + A_SLOT[i][1]], k = inA, hx = ax, hy = ay;
        if (i >= 3) { const j = P(t, W.add + (i - 3) * 0.08, 0.6, 'ioc'); k = P(t, W.add - 0.05, 0.2);
          x = lerp(CX + 520, x, j); y = lerp(ay - 520, y, j) - Math.sin(Math.PI * j) * 40; }
        if (i === 4) { const o = P(t, W.sub, 1.0, 'ic'); y -= 520 * o; x += 30 * Math.sin(o * 6); hy = lerp(ay, y + 140, P(t, W.sub, 0.15)); hx = lerp(ax, x + 6, P(t, W.sub, 0.15)); k *= 1 - P(t, W.sub + 0.7, 0.3); }
        if (i < 4 && toCmp > 0) { const q = [[-40, -250], [40, -250], [-40, -330], [40, -330]][i]; x = lerp(x, ax + q[0], toCmp); y = lerp(y, ay + q[1], toCmp); }
        y -= 380 * outAB; hy -= i === 4 ? 0 : 380 * outAB;
        place(b, x, y, hx, hy, k * (1 - outAB) * (1 - 0.6 * P(t, W.bigger, 0.3)));
      });
      const inB = P(t, W.know + 0.3, 0.45), bx = CX - 190, big = P(t, W.bigger, 0.3);
      tr(hands.B, bx, ay - 380 * outAB); op(hands.B, inB * (1 - outAB));
      balB.forEach((b, i) => place(b, bx + B_SLOT[i][0] * (1 + 0.06 * big), ay + B_SLOT[i][1] * (1 + 0.06 * big) - 380 * outAB, bx, ay - 380 * outAB,
        P(t, W.know + 0.3 + i * 0.05, 0.35) * (1 - outAB)));
      op(glowB, big * (1 - outAB)); set(glowB, { cx: bx, cy: ay - 300 });
      QX.forEach((qx, j) => {
        const on = [W.rep1, W.rep2, W.rep3][j], k = P(t, on, 0.35), rise0 = 140 * (1 - P(t, on, 0.6, 'oc'));
        tr(hands.Q[j], qx, ay + rise0); op(hands.Q[j], k);
        balQ[j].forEach((b, i) => place(b, qx + Q_SLOT[i][0], ay + Q_SLOT[i][1] + rise0, qx, ay + rise0, P(t, on + i * 0.06, 0.3)));
      });
      draw(fast, P(t, W.faster, 0.7, 'ios')); op(fast, P(t, W.faster, 0.05));

      // ---------- ٤ back to the airliner: three rows of four seats
      const b2k = P(t, BACK + 0.55, 0.35);
      op(b2.g, b2k); if (b2k > 0) b2.g.setAttribute('transform', `translate(${LENS2.x} ${LENS2.y}) scale(${popS(b2k)}) translate(${-LENS2.x} ${-LENS2.y})`);
      grid.forEach((row, r) => row.forEach((s, i) => {
        op(s.who, P(t, W.three + r * 0.15 + i * 0.04, 0.25));
        const c = Math.max(r === 0 ? pulseK(t, W.four + 0.15 + i * 0.13) : 0, pulseK(t, W.howMany), pulseK(t, REV + r * 0.6 + 0.1 + i * 0.07), pulseK(t, ANS));
        const cx = SEAT2_X[i] + S2.w / 2, cy = SEAT2_Y0 + r * S2.pitch + S2.h / 2;
        s.g.setAttribute('transform', `translate(${cx} ${cy}) scale(${1 + 0.14 * c}) translate(${-cx} ${-cy})`);
      }));
      rowNum.forEach((g, r) => { const k = P(t, W.three + r * 0.15, 0.3); op(g, k); tr(g, LENS2.x + LENS2.r + 58, SEAT2_Y0 + r * S2.pitch + S2.h / 2, popS(k)); });
      draw(colBr, P(t, W.four, 0.5, 'ios')); op(colBr, P(t, W.four, 0.05)); op(colLbl, P(t, W.four + 0.4, 0.26));
      // the answer, after the voice: three groups of four -> ٤، ٨، ١٢
      rings.forEach((e, r) => { const k = P(t, REV + r * 0.6, 0.45, 'ios'); draw(e, k); op(e, k > 0 ? 1 : 0); });
      skips.forEach((g, r) => { const k = P(t, REV + r * 0.6 + 0.25, 0.3); op(g, k); tr(g, LENS2.x - LENS2.r - 64, rowCy(r), popS(k) * (1 + 0.12 * pulseK(t, ANS))); });

      // ---------- symbol strip
      SYM.forEach(e => op(e, 0));
      // ١٠ آحاد = ١ عشرة while the bundle is tied; ١٠ عشرات = ١ مئة while the bundles go into the box; ١٠ مئات = ١ ألف with the band
      const PV: [number, number][] = [[W.tens1, INBOX - 0.05], [INBOX + 0.05, W.thousand - 0.25], [W.thousand + 0.1, W.learn]];
      pv.forEach((e, i) => rise(e, t, PV[i][0], PV[i][1]));
      // the white card is there only while it holds something
      op(card, Math.max(P(t, W.tens1 - 0.1, 0.26) * (1 - P(t, W.learn, 0.18)), P(t, W.add - 0.2, 0.3)));
      rise(sAdd, t, W.add, W.sub + 0.35); rise(sSub, t, W.sub + 0.35, W.know + 0.3);
      rise(cmpR, t, W.know + 0.4, W.when, 170); rise(cmpL, t, W.know + 0.7, W.when, -170); rise(cmpS, t, W.bigger, W.when);
      grp.forEach((g, i) => rise(g, t, [W.rep1, W.rep2, W.rep3][i], W.mult - 0.1, [250, 0, -250][i]));
      gp.forEach((g, i) => rise(g, t, [W.rep2, W.rep3][i] - 0.05, W.mult - 0.1, i ? -125 : 125));
      rise(sTimes, t, W.mult, BACK + 0.4);
      rise(e3, t, W.three, Infinity, 250); rise(eX, t, W.three + 0.6, Infinity, 110); rise(e4, t, W.four, Infinity, -30);
      rise(eEq, t, W.howMany, Infinity, -170); rise(eQ, t, W.howMany + 0.1, ANS, -300);
      const a12 = P(t, ANS + 0.05, 0.4); op(e12, a12); if (a12 > 0) e12.setAttribute('transform', `translate(-300 0) scale(${popS(a12)})`);
      const pulse = (e: Element, at: number, x: number) => { const k = pulseK(t, at); if (t > at) e.setAttribute('transform', `translate(${x} 0) scale(${1 + 0.08 * k})`); };
      pulse(eX, W.answer, 110);
    };
  },
};

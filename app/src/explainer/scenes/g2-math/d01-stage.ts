// الصف الثاني · الرياضيات · د01 «العشرات حتى ١٠٠»: the lesson's stage, on the shared core (regions, camera, 16px floor).
// World: the date shop. A tied sack holds exactly ten dates; touched, its dates come out and become a column of ten dots
// (concrete -> picture), the column is a «ten»; the tens/ones board turns columns and dots into digits (picture -> symbol).
// Book-wide fixed colours of the place-value counter (2-الدروس-التفاعلية.md: «العدّاد بتلاتة أعمدة بألوان ثابتة»):
//   آحاد orange · عشرات teal · مئات purple (from د02). The sack and the dates are the concrete world (neutral browns).
// The stage is declarative like the explainers: render(t) draws everything from the model and the times things happened.
import { AR, E, P, cl, lerp, setNum, type Api, type Scene, type Win } from '../../core';

export const COL = {
  wall: '#F3E6D0', shelf: '#B07A45', shelfDark: '#8A5A2E', sack: '#D8B57E', sackEdge: '#A9834B', sackShade: '#C49E66',
  date: '#6E3418', ink: '#3A2A1C', white: '#FFFFFF',
  ten: '#178F7A', tenText: '#0E6B5B', tenSoft: '#CDEBE3',
  one: '#E07A2E', oneText: '#A64E0F', oneSoft: '#FBE0C8',
  glow: '#FFC24A',
};
export type Mode = 'predict' | 'discover' | 'board' | 'shelf' | 'bags10' | 'tens-ones' | 'number-line' | 'tens-seq' | 'recall' | 'blank';
type Item = { kind: 'col' | 'dot'; place: 'tray' | 'tens' | 'ones'; at: number; from: { x: number; y: number }; slot: number };
export type Model = {
  mode: Mode; modeAt: number;
  opened: number[];                // time each sack was opened (NaN = closed)
  tappable: number[];              // sacks the child may touch now (they glow)
  label1: number;                  // time the «١٠» label over the first sack appears (NaN = hidden)
  items: Item[]; selected: number; boardDone: number;
  shelf: (number | null)[]; shelfAt: number[]; nextSlot: number;
  hintAt: number; solvedAt: number; seqAnswer: number;
  seq: { labels: string[]; answer: number; text: string; arrow: boolean };   // the row of labelled sacks (tens-seq)
  sym: { text: string; color: string; at: number } | null;
};
const N = NaN;
const SEQ_Q4 = { labels: ['١٠', '٢٠', '٣٠', '؟'], answer: 3, text: '٤٠', arrow: true };
export const blankModel = (): Model => ({
  mode: 'predict', modeAt: 0, opened: Array(10).fill(N), tappable: [], label1: N,
  items: [], selected: -1, boardDone: N, shelf: Array(10).fill(null), shelfAt: Array(10).fill(N), nextSlot: -1,
  hintAt: N, solvedAt: N, seqAnswer: N, sym: null, seq: SEQ_Q4,
});

// ---- geometry: two shelves of five sacks (the same in portrait and landscape: a compact block)
const SX = [860, 680, 500, 320, 140], SY = [210, 470];
const sackPos = (i: number) => ({ x: SX[i % 5], y: SY[Math.floor(i / 5)] });
const DOT_R = 9, DOT_STEP = 21;
// the real drawings (public/art/school/g2-math, CC0 from Openclipart, see credits.json): a tied sack and one date
const ART = (f: string) => new URL('art/school/g2-math/' + f, document.baseURI).href;
const SACK_W = 150, SACK_H = SACK_W * 420 / 313, DATE_W = 36, DATE_H = DATE_W * 83 / 140;
const MOUTH = (i: number) => { const p = sackPos(i); return { x: p.x, y: p.y + 92 - SACK_H + 70 }; };   // where the tie is
/** position of date k of sack i when it peeks from the sack mouth (3-4-3) and when it stands in the ten-column */
const colPos = (cx: number, cy: number, k: number) => ({ x: cx, y: cy + 95 - k * DOT_STEP });
// board: tens on the left, ones on the right (as the digits of ٤٢ are written); the tray below
const ZONE = { tens: { x: 40, y: 40, w: 520, h: 400 }, ones: { x: 590, y: 40, w: 370, h: 400 } };
const TRAY_Y = 560;
const WIN: Record<string, Win> = {
  sacks: { x: 500, y: 350, w: 1000, h: 640 },
  board: { x: 500, y: 330, w: 1000, h: 680 },
  line: { x: 500, y: 330, w: 1000, h: 420 },
};

export function createD01Stage(onSack: (i: number) => void, onBoard: (done: boolean) => void) {
  const m = blankModel();
  let now = 0;
  const scene: Scene = {
    total: Infinity,
    window: () => (m.mode === 'board' ? WIN.board : m.mode === 'number-line' ? WIN.line : WIN.sacks),
    build(a: Api) {
      const { el, txt, op, set, tr, ann } = a;
      const bg = el('rect', { x: 0, y: 0, width: 10, height: 10, fill: COL.wall }, a.bg);
      a.onLayout((_, W, H) => set(bg, { width: W, height: H }));
      // shelves (wood) behind the sacks
      const shelves = SY.map(() => el('g', {}, a.hero));
      shelves.forEach((g, r) => { el('rect', { x: 30, y: SY[r] + 92, width: 940, height: 26, rx: 8, fill: COL.shelf }, g); el('rect', { x: 30, y: SY[r] + 114, width: 940, height: 10, rx: 4, fill: COL.shelfDark }, g); });

      // ---- sacks with ten dates each; each date can leave the sack and become a dot of the ten-column
      const sacks = Array.from({ length: 10 }, (_, i) => {
        const p = sackPos(i), g = el('g', {}, a.hero);
        const glow = el('ellipse', { cx: p.x, cy: p.y + 10, rx: 92, ry: 104, fill: COL.glow, opacity: 0 }, g);
        const body = el('image', { href: ART('sack.webp'), x: p.x - SACK_W / 2, y: p.y + 92 - SACK_H, width: SACK_W, height: SACK_H }, g);
        const hit = el('rect', { x: p.x - 90, y: p.y - 115, width: 180, height: 215, fill: 'transparent', style: 'cursor:pointer' }, g);
        hit.addEventListener('click', () => onSack(i));
        return { g, glow, body, hit };
      });
      // each date: the drawing while it is a date, a teal dot once it stands in the ten-column (concrete -> picture)
      const dates = Array.from({ length: 10 }, () => Array.from({ length: 10 }, () => { const g = el('g', {}, a.hero);
        const img = el('image', { href: ART('date.webp'), x: -DATE_W / 2, y: -DATE_H / 2, width: DATE_W, height: DATE_H }, g);
        const dot = el('circle', { cx: 0, cy: 0, r: DOT_R, fill: COL.ten }, g); return { g, img, dot }; }));
      const label1 = el('g', {}, a.hero);
      el('rect', { x: -44, y: -28, width: 88, height: 56, rx: 18, fill: COL.white, stroke: COL.ten, 'stroke-width': 4 }, label1);
      setNum(ann(txt('', 0, 2, 36, COL.tenText, label1)), 10);

      // ---- the tens/ones board
      const board = el('g', {}, a.hero);
      const zone = (z: { x: number; y: number; w: number; h: number }, name: string, soft: string, ink: string) => {
        const g = el('g', {}, board);
        el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 28, fill: soft, stroke: ink, 'stroke-width': 4 }, g);
        ann(txt(name, z.x + z.w / 2, z.y + 40, 34, ink, g, 700));
        const digit = txt('', z.x + z.w / 2, z.y + z.h - 52, 80, ink, g);
        return { g, digit, hit: el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, fill: 'transparent' }, g) };
      };
      const zTens = zone(ZONE.tens, 'عشرات', COL.tenSoft, COL.tenText), zOnes = zone(ZONE.ones, 'آحاد', COL.oneSoft, COL.oneText);
      const itemsG = el('g', {}, a.hero);
      const itemEls: SVGGElement[] = [];
      const placeOf = (it: Item, idx: number) => {
        if (it.place === 'tray') { const cols = m.items.filter(x => x.kind === 'col'); const ci = cols.indexOf(it);
          return it.kind === 'col' ? { x: 850 - ci * 95, y: TRAY_Y } : { x: 380 - (idx - cols.length) * 80, y: TRAY_Y + 40 }; }
        const same = m.items.filter(x => x.place === it.place && x.kind === it.kind && x.at <= it.at && x !== it).length;
        return it.place === 'tens' ? { x: ZONE.tens.x + 80 + same * 90, y: 230 } : { x: ZONE.ones.x + 110 + same * 70, y: 230 };
      };
      // drag (with a tap-then-tap alternative): items follow the finger; release over the right zone places them
      const sceneXY = (ev: PointerEvent) => { const pt = a.svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const c = a.hero.getScreenCTM(); return c ? pt.matrixTransform(c.inverse()) : { x: 0, y: 0 }; };
      let drag: { i: number; x: number; y: number; moved: boolean; sx: number; sy: number } | null = null;
      const zoneAt = (x: number, y: number) => (['tens', 'ones'] as const).find(k => { const z = ZONE[k]; return x >= z.x - 24 && x <= z.x + z.w + 24 && y >= z.y - 24 && y <= z.y + z.h + 24; });
      const tryPlace = (i: number, z: 'tens' | 'ones' | undefined, from: { x: number; y: number }) => {
        const it = m.items[i]; if (!z) { it.from = from; it.at = now; return; }
        const ok = (z === 'tens') === (it.kind === 'col');
        it.from = from; it.at = now;
        if (ok) it.place = z;   // a wrong zone: the piece settles back calmly to the tray
        m.selected = -1;
        const done = m.items.every(x => x.place !== 'tray');
        if (done && isNaN(m.boardDone)) m.boardDone = now;
        onBoard(done);
      };
      [zTens, zOnes].forEach((z, zi) => z.hit.addEventListener('click', () => { if (m.selected >= 0) { const it = m.items[m.selected]; tryPlace(m.selected, zi ? 'ones' : 'tens', placeOf(it, m.selected)); } }));
      a.svg.addEventListener('pointermove', ev => { if (!drag) return; const p = sceneXY(ev); if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 10) drag.moved = true; drag.x = p.x; drag.y = p.y; });
      a.svg.addEventListener('pointerup', ev => {
        if (!drag) return; const d = drag; drag = null; const p = sceneXY(ev);
        if (!d.moved) { m.selected = m.selected === d.i ? -1 : d.i; return; }
        tryPlace(d.i, zoneAt(p.x, p.y), { x: p.x, y: p.y });
      });
      const buildItems = () => {
        while (itemsG.firstChild) itemsG.removeChild(itemsG.firstChild); itemEls.length = 0;
        m.items.forEach((it, i) => {
          const g = el('g', {}, itemsG);
          if (it.kind === 'col') { el('rect', { x: -22, y: -118, width: 44, height: 236, rx: 22, fill: COL.white, stroke: COL.ten, 'stroke-width': 3 }, g); for (let k = 0; k < 10; k++) el('circle', { cx: 0, cy: 95 - k * DOT_STEP, r: DOT_R, fill: COL.ten }, g); }
          else { el('circle', { cx: 0, cy: 0, r: 30, fill: COL.white, stroke: COL.one, 'stroke-width': 3 }, g); el('circle', { cx: 0, cy: 0, r: 13, fill: COL.one }, g); }
          el('rect', { x: -48, y: it.kind === 'col' ? -130 : -48, width: 96, height: it.kind === 'col' ? 260 : 96, fill: 'transparent', style: 'cursor:grab;touch-action:none' }, g)
            .addEventListener('pointerdown', ev => { if (m.mode !== 'board' || it.place !== 'tray') return; const p = sceneXY(ev); drag = { i, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false }; (ev.target as Element).setPointerCapture?.(ev.pointerId); });
          itemEls.push(g);
        });
      };
      let builtItems = 0;

      // ---- the shelf of the try stage: ten slots, each filled with a sack card «١٠» … «١٠٠»
      const shelfG = el('g', {}, a.hero);
      const slots = Array.from({ length: 10 }, (_, i) => {
        const p = sackPos(i), g = el('g', {}, shelfG);
        const box = el('rect', { x: p.x - 70, y: p.y - 80, width: 140, height: 170, rx: 20, fill: 'none', stroke: COL.sackEdge, 'stroke-width': 4, 'stroke-dasharray': '10 10' }, g);
        const fill = el('g', {}, g);
        el('rect', { x: p.x - 70, y: p.y - 80, width: 140, height: 170, rx: 20, fill: COL.white, stroke: COL.ten, 'stroke-width': 4 }, fill);
        const num = ann(txt('', p.x, p.y + 30, 64, COL.tenText, fill));
        const mini = el('g', {}, fill);
        return { g, box, fill, num, mini, p };
      });

      // ---- figures of the challenge questions
      const lineG = el('g', {}, a.hero);
      el('line', { x1: 80, y1: 330, x2: 920, y2: 330, stroke: COL.ink, 'stroke-width': 6, 'stroke-linecap': 'round' }, lineG);
      const LX = (n: number) => 120 + (n - 15) * 152;
      for (let n = 15; n <= 20; n++) { el('line', { x1: LX(n), y1: 305, x2: LX(n), y2: 355, stroke: COL.ink, 'stroke-width': 5 }, lineG); setNum(ann(txt('', LX(n), 410, 54, COL.ink, lineG)), n); }
      const mark17 = el('circle', { cx: LX(17), cy: 330, r: 20, fill: COL.one }, lineG);
      const hop = el('path', { d: `M${LX(17)} 300 Q${(LX(17) + LX(18)) / 2} 200 ${LX(18)} 300`, fill: 'none', stroke: COL.ten, 'stroke-width': 7, 'stroke-linecap': 'round' }, lineG);
      const hopLbl = ann(txt('', (LX(17) + LX(18)) / 2, 212, 36, COL.tenText, lineG)); setNum(hopLbl, `+${AR(1)}`);
      const mark18 = el('circle', { cx: LX(18), cy: 330, r: 20, fill: COL.ten }, lineG);
      // tens-ones figure: three columns and seven single dates
      const toG = el('g', {}, a.hero);
      // three tied sacks (three tens) on the left, seven loose dates (seven ones) on the right, as ٣٧ is written
      const toCols = [0, 1, 2].map(c => { const g = el('g', {}, toG);
        el('image', { href: ART('sack.webp'), x: -SACK_W / 2, y: -SACK_H / 2, width: SACK_W, height: SACK_H }, g); tr(g, 110 + c * 150, 330); return g; });
      const toGlow = el('rect', { x: 20, y: 205, width: 480, height: 250, rx: 30, fill: 'none', stroke: COL.glow, 'stroke-width': 10 }, toG);
      const toDots = Array.from({ length: 7 }, (_, k) => { const g = el('g', {}, toG);
        el('image', { href: ART('date.webp'), x: -DATE_W, y: -DATE_H, width: DATE_W * 2, height: DATE_H * 2 }, g); tr(g, 620 + (k % 4) * 95, 290 + Math.floor(k / 4) * 90); return g; });
      // tens sequence: sacks labelled ١٠ ٢٠ ٣٠ and the next one
      const seqG = el('g', {}, a.hero);
      const SW = 200, SH = SW * SACK_H / SACK_W;
      const seq = [0, 1, 2, 3].map(j => { const g = el('g', {}, seqG), x = 860 - j * 240, y = 330;
        el('image', { href: ART('sack.webp'), x: x - SW / 2, y: y + 130 - SH, width: SW, height: SH }, g);
        el('rect', { x: x - 66, y: y + 34, width: 132, height: 82, rx: 22, fill: COL.white, stroke: COL.ten, 'stroke-width': 5 }, g);
        const t = ann(txt('', x, y + 77, 60, COL.tenText, g)); return { g, t }; });
      const seqArrow = el('path', { d: 'M340 175 Q260 95 180 175', fill: 'none', stroke: COL.ten, 'stroke-width': 7, 'stroke-linecap': 'round' }, seqG);
      const seqLbl = ann(txt('', 260, 100, 48, COL.tenText, seqG)); setNum(seqLbl, `+${AR(10)}`);

      // ---- symbol strip
      const card = el('rect', { x: -460, y: -88, width: 920, height: 176, rx: 44, fill: COL.white, stroke: '#E4D3B6', 'stroke-width': 3 }, a.sym);
      const symT = txt('', 0, 6, 112, COL.ink, a.sym);

      const popS = (k: number) => (k <= 0 ? 0.6 : lerp(0.6, 1, E.ob(k)));
      return (t: number) => {
        now = t;
        const md = m.mode, sacksMode = md === 'predict' || md === 'discover' || md === 'bags10' || md === 'recall';
        const fade = P(t, m.modeAt, 0.25);
        shelves.forEach(g => op(g, sacksMode ? fade : 0));
        // sacks and their dates
        sacks.forEach((s, i) => {
          const o = m.opened[i], opened = !isNaN(o), done = opened ? P(t, o + (i === 0 ? 2.6 : 0.9), 0.5, 'ioc') : 0;
          op(s.g, sacksMode ? fade * (1 - 0.8 * done) : 0);
          const tap = m.tappable.includes(i) && !opened;
          op(s.glow, tap ? 0.35 + 0.25 * Math.sin(t * 4) ** 2 : md === 'bags10' && !isNaN(m.hintAt) ? 0.45 * P(t, m.hintAt + i * 0.1, 0.25) : 0);
          (s.hit as SVGElement).style.pointerEvents = tap ? 'auto' : 'none';
          dates[i].forEach((d, k) => {
            const pk = MOUTH(i), sp = sackPos(i);
            const cp = colPos(sp.x, sp.y - 20, k);
            // first sack: the narrator counts the dates one by one (0.24 s each); later sacks: all ten together (a ten)
            const st = opened ? o + (i === 0 ? k * 0.24 : k * 0.04) : Infinity;
            const j = P(t, st, 0.4, 'ioc'), x = lerp(pk.x, cp.x, j), y = lerp(pk.y, cp.y, j) - Math.sin(Math.PI * j) * 40;
            tr(d.g, x, y, lerp(0.5, 1, j)); op(d.img, 1 - done); op(d.dot, done);
            op(d.g, sacksMode && j > 0 ? fade : 0);   // a closed sack shows no dates
          });
        });
        op(label1, !isNaN(m.label1) && sacksMode ? P(t, m.label1, 0.26) : 0);
        if (!isNaN(m.label1)) { const p = sackPos(0); tr(label1, p.x, p.y - 172, popS(P(t, m.label1, 0.3))); }
        // board
        op(board, md === 'board' ? fade : 0); op(itemsG, md === 'board' ? fade : 0);
        if (md === 'board' && builtItems !== m.items.length) { buildItems(); builtItems = m.items.length; }
        if (md === 'board') {
          m.items.forEach((it, i) => {
            const g = itemEls[i]; if (!g) return;
            const to = placeOf(it, i), k = P(t, it.at, 0.45, 'ioc');
            let x = lerp(it.from.x, to.x, k), y = lerp(it.from.y, to.y, k) - Math.sin(Math.PI * k) * (it.place === 'tray' ? 0 : 50);
            if (drag?.i === i && drag.moved) { x = drag.x; y = drag.y; }
            const sc = it.place === 'tray' && it.kind === 'col' ? 0.72 : 1;
            g.setAttribute('transform', `translate(${x} ${y}) scale(${sc * (m.selected === i ? 1.08 : 1)})`);
          });
          const nT = m.items.filter(x => x.place === 'tens').length, nO = m.items.filter(x => x.place === 'ones').length;
          setNum(zTens.digit, nT ? AR(nT) : ''); setNum(zOnes.digit, nO ? AR(nO) : '');
        }
        // shelf
        op(shelfG, md === 'shelf' ? fade : 0);
        slots.forEach((s, i) => {
          const v = m.shelf[i];
          op(s.fill, v == null ? 0 : P(t, m.shelfAt[i], 0.3));
          if (v != null) { setNum(s.num, v); tr(s.fill, s.p.x * (1 - popS(P(t, m.shelfAt[i], 0.35))), s.p.y * (1 - popS(P(t, m.shelfAt[i], 0.35))), popS(P(t, m.shelfAt[i], 0.35))); }
          set(s.box, { stroke: i === m.nextSlot ? COL.ten : COL.sackEdge, 'stroke-width': i === m.nextSlot ? 7 : 4 });
        });
        // number line (after 17)
        op(lineG, md === 'number-line' ? fade : 0);
        op(mark17, 1);
        const hk = isNaN(m.hintAt) ? 0 : P(t, m.hintAt, 0.6, 'ios');
        a.draw(hop, Math.max(hk, isNaN(m.solvedAt) ? 0 : P(t, m.solvedAt, 0.6, 'ios'))); op(hop, hk > 0 || !isNaN(m.solvedAt) ? 1 : 0);
        op(hopLbl, Math.max(hk, isNaN(m.solvedAt) ? 0 : 1) > 0.9 ? 1 : 0);
        op(mark18, isNaN(m.solvedAt) ? 0 : P(t, m.solvedAt + 0.5, 0.3));
        // tens-ones
        op(toG, md === 'tens-ones' ? fade : 0);
        toCols.forEach((g, c) => op(g, P(t, m.modeAt + c * 0.08, 0.3)));
        toDots.forEach((d, k) => op(d, P(t, m.modeAt + 0.3 + k * 0.05, 0.3)));
        op(toGlow, isNaN(m.hintAt) ? 0 : P(t, m.hintAt, 0.25));
        // tens sequence
        op(seqG, md === 'tens-seq' ? fade : 0);
        seq.forEach((s, j) => { op(s.g, P(t, m.modeAt + j * 0.1, 0.3));
          setNum(s.t, j === m.seq.answer && !isNaN(m.solvedAt) ? m.seq.text : m.seq.labels[j]); });
        const sk = isNaN(m.hintAt) || !m.seq.arrow ? 0 : P(t, m.hintAt + 0.2, 0.5, 'ios');
        a.draw(seqArrow, sk); op(seqArrow, sk > 0 ? 1 : 0); op(seqLbl, sk > 0.9 ? 1 : 0);
        // symbol strip
        const sy = m.sym; op(card, sy ? P(t, sy.at - 0.1, 0.2) : 0);   // no empty card
        if (sy) { setNum(symT, sy.text); set(symT, { fill: sy.color }); const k = P(t, sy.at, 0.28); op(symT, k); symT.setAttribute('transform', `translate(0 ${(1 - k) * 12})`); }
        else op(symT, 0);
        void cl;
      };
    },
  };

  // ---- controller used by the lesson screen
  const ctl = {
    model: m,
    now: () => now,
    mode(md: Mode) { m.mode = md; m.modeAt = now; m.hintAt = N; m.solvedAt = N; m.tappable = []; m.sym = null; m.selected = -1;
      if (md === 'board') {
        const cols: Item[] = [0, 1, 2, 3].map(s => ({ kind: 'col', place: 'tray', at: now, from: { x: 850 - s * 95, y: TRAY_Y }, slot: s }));
        const dots: Item[] = [0, 1].map(s => ({ kind: 'dot', place: 'tray', at: now, from: { x: 380 - s * 80, y: TRAY_Y + 40 }, slot: s }));
        m.items = [...cols, ...dots]; m.boardDone = N;
      }
      if (md === 'tens-seq') m.seq = SEQ_Q4;
      if (md === 'shelf') { m.shelf = Array(10).fill(null); m.shelfAt = Array(10).fill(N); m.nextSlot = 0; }
      if (md === 'predict' || md === 'bags10') m.opened = Array(10).fill(N);
      if (md === 'recall') m.opened = Array(10).fill(-10);
    },
    open(i: number) { m.opened[i] = now; if (i === 0) m.label1 = now + 2.7; },
    setTappable(ix: number[]) { m.tappable = ix; },
    sym(text: string, color: string) { m.sym = { text, color, at: now }; },
    clearSym() { m.sym = null; },
    shelfPut(slot: number, value: number) { m.shelf[slot] = value; m.shelfAt[slot] = now; m.nextSlot = slot + 1 < 10 ? slot + 1 : -1; },
    seq(labels: string[], answer: number, text: string) { m.seq = { labels, answer, text, arrow: false }; },
    shelfClear() { m.shelf = Array(10).fill(null); m.shelfAt = Array(10).fill(N); m.nextSlot = 0; },
    hint() { m.hintAt = now; },
    solved() { m.solvedAt = now; },
  };
  return { scene, ctl };
}
export type D01Stage = ReturnType<typeof createD01Stage>;

// The general figure library of the curriculum lessons (الصف الثاني · الرياضيات د02 onward).
// One declarative model (Fig) -> one SVG (viewBox 800×480). Every lesson, task and question is data on these kinds; a
// new kind of picture is added here once and serves every book. Real objects are licensed drawings in art/school/g2-math
// (credits.json); mathematical things (beads, dots, number lines, boards, columns) are drawn here.
// Tappable parts carry the class `gf-tap` and call onTap(target).
import { motion } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AR } from '../explainer/core';

export const FC = {
  ink: '#3A2A1C', soft: '#8C7A64', line: '#D9C7A8', paper: '#FFFDF8',
  one: '#E07A2E', oneText: '#A64E0F', ten: '#178F7A', tenText: '#0E6B5B', hun: '#6C4AB6', hunText: '#4E3390',
  gold: '#E2A93B', glow: '#FFC24A', right: '#2E9B57', dot: '#E07A2E',
};
const PLACE = [{ c: FC.hun, t: FC.hunText, n: 'مئات' }, { c: FC.ten, t: FC.tenText, n: 'عشرات' }, { c: FC.one, t: FC.oneText, n: 'آحاد' }];
const ART = (f: string) => new URL('art/school/g2-math/' + f + '.webp', document.baseURI).href;
// natural size of each drawing (w/h) so pictures keep their shape
const RATIO: Record<string, number> = { ream: 579 / 444, box: 562 / 412, tree: 844 / 1028, hand: 520 / 669, shoes: 544 / 493, cart: 720 / 450,
  cup: 236 / 314, orange: 1, rabbit: 359 / 290, frog: 355 / 382, kangaroo: 720 / 681, sack: 313 / 420, date: 140 / 83 };
export type Img = keyof typeof RATIO;
const DIG = (s: string | number) => (typeof s === 'number' ? AR(s) : s);

export type Fig = (
  | { k: 'groups'; img: Img; n: number; per: number; on: number[]; tap?: number[]; inner?: 'oranges' | 'balls' | 'pencils'; totals?: boolean;
      merged?: string; eq?: string; eqLit?: boolean; cols?: number }
  | { k: 'abacus'; beads: [number, number, number]; tap?: ('h' | 't' | 'o')[]; parts?: boolean[]; number?: boolean }
  | { k: 'column'; a: number; b: number; op: '+' | '−'; shown: number; carry?: boolean; borrow?: boolean; focus?: number }
  | { k: 'line'; max: number; step: number; hops: number; done: number; animal: 'rabbit' | 'frog' | 'kangaroo'; marks?: number; tap?: boolean }
  | { k: 'board'; max: number; lit: number[] }
  | { k: 'table'; n: number; rows: (number | null)[]; focus?: number }
  | { k: 'compare'; a: string; b: string; sign: string | null; lit?: number; tap?: boolean }
  | { k: 'array'; rows: number; cols: number; label?: string; tap?: boolean; second?: { rows: number; cols: number; label?: string } }
  | { k: 'seq'; items: string[]; blank: number }
  | { k: 'eq'; text: string; tap?: boolean; lit?: boolean }
  | { k: 'order'; slots: (string | null)[] }
  | { k: 'place'; digits: (string | null)[]; number?: string; focus?: number }
  | { k: 'pic'; img: Img; n: number }
  | { k: 'mark'; text: string }
) & { hint?: boolean; answer?: string | null };

const W = 800, H = 480;
const T = ({ x, y, s = 40, c = FC.ink, w = 800, a = 'middle', children }: { x: number; y: number; s?: number; c?: string; w?: number; a?: 'middle' | 'start' | 'end'; children: ReactNode }) =>
  <text x={x} y={y} fontSize={s} fill={c} fontWeight={w} textAnchor={a} dominantBaseline="central" style={{ fontFamily: "'Baloo Bhaijaan 2', Alexandria, sans-serif" }}>{children}</text>;
const pop = { initial: { opacity: 0, scale: 0.6 }, animate: { opacity: 1, scale: 1 }, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const } };
const Glow = ({ x, y, w, h, r = 18, on }: { x: number; y: number; w: number; h: number; r?: number; on?: boolean }) => on
  ? <motion.rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={FC.glow} strokeWidth={6} initial={{ opacity: 0.3 }} animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 1.3, repeat: Infinity }} />
  : null;
const blankOr = (s: string, ans?: string | null) => (s === '□' && ans ? ans : s);

const CONTENT: Partial<Record<Fig['k'], (f: Fig) => [number, number, number, number]>> = {
  abacus: () => [130, 20, 540, 470], compare: () => [50, 150, 700, 230], place: () => [170, 30, 460, 330],
  seq: () => [40, 150, 720, 200], eq: () => [50, 150, 700, 180], line: () => [0, 150, 800, 260], order: () => [20, 120, 760, 350],
  column: f => { const c = f as Extract<Fig, { k: 'column' }>, n = String(Math.max(c.a, c.b, c.op === '+' ? c.a + c.b : c.a)).length, w = n * 86 + 230; return [400 - w / 2 - 30, 30, w, 420]; },
};
/** On a tall stage (a phone held upright) pictures laid out in rows (groups, tables) use a tall canvas, 800×TALL;
 *  the other kinds keep 800×480 and sit in its middle. */
const TALL = 1000;
export function GFig({ fig, onTap, label }: { fig: Fig; onTap?: (t: string) => void; label: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [tall, setTall] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setTall(e.contentRect.height > e.contentRect.width * 1.05));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const rows = tall && (fig.k === 'groups' || fig.k === 'table' || fig.k === 'pic');
  // on a tall stage the other kinds are framed tight on what they draw, so they fill the phone's width
  const box = tall && !rows ? CONTENT[fig.k]?.(fig) : null;
  const vb = !tall ? `0 0 ${W} ${H}` : rows ? `0 0 ${W} ${TALL}` : box ? box.join(' ') : `0 ${-(TALL - H) / 4} ${W} ${H + (TALL - H) / 2}`;
  return (
    <svg ref={ref} className="stage-svg gfig" viewBox={vb} preserveAspectRatio="xMidYMid meet" role="img" aria-label={label}>
      {body(fig, t => onTap?.(t), rows ? TALL : H)}
    </svg>
  );
}

function body(f: Fig, tap: (t: string) => void, h: number): ReactNode {
  switch (f.k) {
    case 'groups': return <Groups f={f} tap={tap} h={h} />;
    case 'abacus': return <Abacus f={f} tap={tap} />;
    case 'column': return <Column f={f} />;
    case 'line': return <Line f={f} tap={tap} />;
    case 'board': return <Board f={f} />;
    case 'table': return <Table f={f} h={h} />;
    case 'compare': return <Compare f={f} tap={tap} />;
    case 'array': return <ArrayFig f={f} tap={tap} />;
    case 'seq': return <Seq f={f} />;
    case 'eq': return (
      <g className={f.tap ? 'gf-tap' : ''} onClick={() => f.tap && tap('eq')} style={{ cursor: f.tap ? 'pointer' : undefined }}>
        <rect x={60} y={170} width={680} height={140} rx={28} fill={FC.paper} stroke={f.lit ? FC.gold : FC.line} strokeWidth={f.lit ? 5 : 3} />
        <Glow x={54} y={164} w={692} h={152} r={32} on={f.tap} />
        <motion.g key={f.text} {...pop}><T x={400} y={240} s={f.text.length > 16 ? 54 : 72}>{f.text.replace('□', f.answer ?? '□')}</T></motion.g>
      </g>);
    case 'order': return <Order f={f} />;
    case 'mark': return <T x={400} y={240} s={150} c="#E6D5B8">{f.text}</T>;
    case 'place': return <Place f={f} />;
    case 'pic': return <Groups f={{ k: 'groups', img: f.img, n: f.n, per: 1, on: [] }} tap={tap} h={h} />;
  }
}

// ------------------------------------------------------------------ groups of real things (count by the group)
function Groups({ f, tap, h }: { f: Extract<Fig, { k: 'groups' }>; tap: (t: string) => void; h: number }) {
  const tall = h > H;
  const cols = tall ? (f.n <= 3 ? f.n : f.n % 3 === 0 && f.n > 6 ? 3 : 2) : f.cols ?? (f.n <= 5 ? f.n : Math.ceil(f.n / 2)), rows = Math.ceil(f.n / cols);
  const eqY = h - 100;
  const top = f.eq != null ? 30 : 40, bottom = f.eq != null ? eqY - 20 : h - 40;
  const cw = 760 / cols, ch = (bottom - top) / rows;
  const r = RATIO[f.img];
  const lab = f.totals !== false ? 42 : 0;
  const box = Math.min(cw * 0.86, (ch - lab) * 0.9 * r);
  const iw = box, ih = box / r;
  const order = f.on;     // opening order (running totals follow it)
  return (
    <g>
      {Array.from({ length: f.n }, (_, i) => {
        const c = i % cols, rr = Math.floor(i / cols);
        const cx = 780 - cw * (c + 0.5), cy = top + ch * rr + (ch - lab) / 2;   // right to left
        const open = order.includes(i), canTap = f.tap?.includes(i);
        const x = cx - iw / 2, y = cy - ih / 2;
        const k = order.indexOf(i);
        return (
          <motion.g key={i} className={canTap ? 'gf-tap' : ''} data-i={i} onClick={() => canTap && tap('g' + i)} style={{ cursor: canTap ? 'pointer' : undefined }}
            animate={f.merged ? { x: 400 - cx, y: (top + bottom) / 2 - 40 - cy, scale: 0.55, opacity: 0.9 } : { x: 0, y: 0, scale: 1, opacity: f.on.length && !open && !canTap ? 0.55 : 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: f.merged ? i * 0.04 : 0 }}>
            <rect x={x - 6} y={y - 6} width={iw + 12} height={ih + 12} rx={16} fill={open ? 'rgba(255,194,74,.16)' : 'transparent'} />
            <Glow x={x - 8} y={y - 8} w={iw + 16} h={ih + 16} on={canTap} />
            <image href={ART(f.img)} x={x} y={y} width={iw} height={ih} />
            {f.inner === 'oranges' && Array.from({ length: f.per }, (_, j) => {
              const a = (j / f.per) * Math.PI * 2 + 0.6, rx = iw * 0.24, ry = ih * 0.14, s = iw * 0.2;
              return <image key={j} href={ART('orange')} x={cx + Math.cos(a) * rx - s / 2} y={y + ih * 0.27 + Math.sin(a) * ry - s / 2} width={s} height={s} />;
            })}
            {f.inner === 'balls' && Array.from({ length: f.per }, (_, j) => (
              <circle key={j} cx={cx - iw * 0.22 + j * iw * 0.2} cy={y + ih * 0.2} r={iw * 0.09} fill={['#E0533D', '#2F7FD1', '#3BA55C'][j % 3]} stroke="#fff" strokeWidth={2} />))}
            {f.inner === 'pencils' && Array.from({ length: f.per }, (_, j) => {
              const px = x + iw * 0.12 + j * iw * 0.068;
              return <g key={j}><rect x={px} y={y - ih * 0.18} width={iw * 0.05} height={ih * 0.45} fill={['#E0533D', '#2F7FD1', '#3BA55C', '#E2A93B', '#8E5BD1'][j % 5]} />
                <path d={`M${px} ${y - ih * 0.18} l${iw * 0.025} ${-ih * 0.08} l${iw * 0.025} ${ih * 0.08}z`} fill="#F1D3A2" /></g>;
            })}
            {open && f.totals !== false && !f.merged && (
              <motion.g {...pop}><T x={cx} y={cy + ih / 2 + 26} s={38} c={FC.tenText}>{AR((k + 1) * f.per)}</T></motion.g>)}
          </motion.g>
        );
      })}
      {f.merged && <motion.g initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
        <T x={400} y={h - 70} s={84} c={FC.hunText}>{f.merged}</T></motion.g>}
      {f.eq != null && <g className={f.eqLit ? 'gf-tap' : ''} onClick={() => f.eqLit && tap('eq')} style={{ cursor: f.eqLit ? 'pointer' : undefined }}>
        <rect x={60} y={eqY} width={680} height={84} rx={22} fill={FC.paper} stroke={FC.line} strokeWidth={3} />
        <Glow x={54} y={eqY - 6} w={692} h={96} r={26} on={f.eqLit} />
        <motion.g key={f.eq} {...pop}><T x={400} y={eqY + 42} s={52}>{f.eq}</T></motion.g></g>}
    </g>
  );
}

// ------------------------------------------------------------------ the bead abacus: hundreds, tens, ones (fixed colours)
function Abacus({ f, tap }: { f: Extract<Fig, { k: 'abacus' }>; tap: (t: string) => void }) {
  const X = [250, 400, 550], base = 400, bead = 26;
  const val = f.beads[0] * 100 + f.beads[1] * 10 + f.beads[2];
  return (
    <g>
      <rect x={150} y={base} width={500} height={22} rx={8} fill="#9A6A3A" />
      {f.number !== false && <g>
        {String(val).padStart(3, '0').split('').map((d, i) => (i === 0 && val < 100) || (i === 1 && val < 10) ? null
          : <T key={i + d} x={360 + i * 40} y={60} s={64} c={PLACE[i].t}>{AR(+d)}</T>)}
      </g>}
      {X.map((x, i) => {
        const key = (['h', 't', 'o'] as const)[i], canTap = f.tap?.includes(key), n = f.beads[i];
        return (
          <g key={i} className={canTap ? 'gf-tap' : ''} data-rod={key} onClick={() => canTap && tap(key)} style={{ cursor: canTap ? 'pointer' : undefined }}>
            <rect x={x - 60} y={110} width={120} height={300} fill="transparent" />
            <rect x={x - 4} y={120} width={8} height={base - 120} rx={4} fill="#7A5A3A" />
            <Glow x={x - 52} y={112} w={104} h={base - 106} on={canTap} />
            {Array.from({ length: n }, (_, j) => {
              const b = Math.min(bead, (base - 124) / Math.max(n, 1));
              return <motion.ellipse key={j} cx={x} rx={44} ry={b / 2 - 1} fill={PLACE[i].c} stroke="#fff" strokeWidth={2}
                initial={{ cy: 120, opacity: 0 }} animate={{ cy: base - b / 2 - j * b, opacity: 1 }} transition={{ duration: 0.35 }} />;
            })}
            <T x={x} y={base + 50} s={26} c={PLACE[i].t} w={700}>{PLACE[i].n}</T>
            {f.parts?.[i] && n > 0 && <motion.g {...pop}><T x={x} y={base + 92} s={40} c={PLACE[i].t}>{AR(n * [100, 10, 1][i])}</T></motion.g>}
          </g>
        );
      })}
    </g>
  );
}

// ------------------------------------------------------------------ column addition / subtraction (digits right-aligned)
function Column({ f }: { f: Extract<Fig, { k: 'column' }> }) {
  const res = f.op === '+' ? f.a + f.b : f.a - f.b;
  const len = Math.max(String(f.a).length, String(f.b).length, String(res).length);
  const dx = 86, right = 400 + (len * dx) / 2 - dx / 2;
  const xs = (i: number) => right - i * dx;                      // i = place from the right (0 = ones)
  const digs = (n: number) => String(n).split('').reverse().map(Number);
  const A = digs(f.a), B = digs(f.b), R = digs(res);
  const carry: number[] = [], borrow: number[] = [];
  if (f.op === '+') { let c = 0; for (let i = 0; i < len; i++) { const s = (A[i] ?? 0) + (B[i] ?? 0) + c; c = s >= 10 ? 1 : 0; if (c) carry.push(i + 1); } }
  else { let b = 0; for (let i = 0; i < len; i++) { const d = (A[i] ?? 0) - b - (B[i] ?? 0); b = d < 0 ? 1 : 0; if (b) borrow.push(i); } }
  return (
    <g>
      {Array.from({ length: len }, (_, i) => (
        <rect key={i} x={xs(i) - 38} y={40} width={76} height={400} rx={16} fill={['rgba(224,122,46,.08)', 'rgba(23,143,122,.08)', 'rgba(108,74,182,.08)'][i] ?? 'none'}
          stroke={f.focus === i ? FC.gold : 'none'} strokeWidth={4} />))}
      {A.map((d, i) => <T key={'a' + i} x={xs(i)} y={130} s={76} c={PLACE[2 - i]?.t ?? FC.ink}>{AR(d)}</T>)}
      {B.map((d, i) => <T key={'b' + i} x={xs(i)} y={240} s={76} c={PLACE[2 - i]?.t ?? FC.ink}>{AR(d)}</T>)}
      <T x={xs(len - 1) - 80} y={240} s={70}>{f.op}</T>
      <rect x={xs(len - 1) - 110} y={298} width={right - xs(len - 1) + 150} height={6} rx={3} fill={FC.ink} />
      {f.carry && carry.filter(i => i < len && f.shown >= i).map(i => <motion.g key={'c' + i} {...pop}><T x={xs(i) + 24} y={66} s={34} c={FC.gold}>{AR(1)}</T></motion.g>)}
      {f.borrow && borrow.filter(i => f.shown >= i).map(i => <motion.g key={'w' + i} {...pop}>
        <T x={xs(i) - 30} y={74} s={30} c={FC.gold}>{AR(1)}</T>
        <path d={`M${xs(i + 1) - 30} ${100} l60 50`} stroke={FC.gold} strokeWidth={4} /></motion.g>)}
      {Array.from({ length: R.length }, (_, i) => i < f.shown
        ? <motion.g key={'r' + i} {...pop}><T x={xs(i)} y={370} s={76} c={FC.right}>{AR(R[i])}</T></motion.g>
        : <rect key={'r' + i} x={xs(i) - 30} y={336} width={60} height={68} rx={10} fill="none" stroke={f.focus === i ? FC.gold : FC.line} strokeWidth={4} strokeDasharray={f.focus === i ? '0' : '8 6'} />)}
    </g>
  );
}

// ------------------------------------------------------------------ number line with equal hops (an animal lands on each)
function Line({ f, tap }: { f: Extract<Fig, { k: 'line' }>; tap: (t: string) => void }) {
  const x0 = 60, x1 = 740, y = 330, X = (v: number) => x0 + ((x1 - x0) * v) / f.max;
  const every = f.max <= 12 ? 1 : f.max <= 30 ? (f.step >= 3 ? f.step : 2) : f.step;
  const pos = f.done * f.step, r = RATIO[f.animal], ah = 96, aw = ah * r;
  return (
    <g className={f.tap ? 'gf-tap' : ''} onClick={() => f.tap && tap('hop')} style={{ cursor: f.tap ? 'pointer' : undefined }}>
      <rect x={20} y={60} width={760} height={380} fill="transparent" />
      <rect x={x0 - 10} y={y - 3} width={x1 - x0 + 20} height={6} rx={3} fill={FC.ink} />
      {Array.from({ length: f.max + 1 }, (_, v) => (
        <g key={v}>
          <rect x={X(v) - 1.5} y={y - (v % every === 0 ? 14 : 8)} width={3} height={v % every === 0 ? 28 : 16} fill={FC.ink} />
          {v % every === 0 && <T x={X(v)} y={y + 44} s={30} c={v > 0 && v % f.step === 0 && v <= pos ? FC.tenText : FC.soft}>{AR(v)}</T>}
        </g>))}
      {Array.from({ length: f.done }, (_, k) => {
        const a = X(k * f.step), b = X((k + 1) * f.step), m = (a + b) / 2, hgt = Math.min(140, (b - a) * 0.9);
        return <motion.path key={k} d={`M${a} ${y - 6} Q${m} ${y - hgt} ${b} ${y - 6}`} fill="none" stroke={FC.gold} strokeWidth={5} strokeLinecap="round"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }} />;
      })}
      {Array.from({ length: f.done }, (_, k) => <T key={'n' + k} x={(X(k * f.step) + X((k + 1) * f.step)) / 2} y={y - Math.min(140, (X(f.step) - X(0)) * 0.9) / 2 - 30} s={30} c={FC.oneText}>{AR(f.step)}</T>)}
      <motion.image href={ART(f.animal)} width={aw} height={ah} animate={{ x: X(pos) - aw / 2, y: y - ah - 4 }} initial={false} transition={{ duration: 0.45, ease: 'easeOut' }} />
      {f.tap && <Glow x={X(pos) - aw / 2 - 8} y={y - ah - 12} w={aw + 16} h={ah + 16} on />}
    </g>
  );
}

// ------------------------------------------------------------------ number board (10 a row)
function Board({ f }: { f: Extract<Fig, { k: 'board' }> }) {
  const rows = Math.ceil(f.max / 10), s = Math.min(72, 420 / rows), x0 = 400 + 5 * s;
  return (
    <g>
      {Array.from({ length: f.max }, (_, i) => {
        const v = i + 1, c = i % 10, r = Math.floor(i / 10), on = f.lit.includes(v);
        return <g key={v}>
          <rect x={x0 - (c + 1) * s + 3} y={30 + r * s + 3} width={s - 6} height={s - 6} rx={10} fill={on ? FC.gold : FC.paper} stroke={FC.line} strokeWidth={2} />
          <T x={x0 - (c + 0.5) * s} y={30 + (r + 0.5) * s} s={s * 0.42} c={on ? '#fff' : FC.soft}>{AR(v)}</T>
        </g>;
      })}
    </g>
  );
}

// ------------------------------------------------------------------ a times table, some products hidden
function Table({ f, h }: { f: Extract<Fig, { k: 'table' }>; h: number }) {
  const one = h > H;     // tall: one column of ten rows
  return (
    <g>
      {f.rows.map((p, i) => {
        const col = one ? 0 : i < 5 ? 0 : 1, r = one ? i : i % 5, x = one ? 400 : col === 0 ? 590 : 210, y = one ? 56 + r * 94 : 60 + r * 86;
        const k = one ? 1.45 : 1;     // one column on a phone: wider rows, bigger digits
        return <g key={i}>
          <rect x={x - 170 * k} y={y - 36 * (one ? 1.2 : 1)} width={340 * k} height={72 * (one ? 1.2 : 1)} rx={16} fill={FC.paper} stroke={f.focus === i ? FC.gold : FC.line} strokeWidth={f.focus === i ? 5 : 2} />
          <T x={x + 60 * k} y={y} s={40 * (one ? 1.3 : 1)}>{`${AR(f.n)} × ${AR(i + 1)} =`}</T>
          {p == null ? <rect x={x - 140 * k} y={y - 30} width={84 * k} height={60} rx={10} fill="none" stroke={f.focus === i ? FC.gold : FC.line} strokeWidth={4} strokeDasharray="8 6" />
            : <motion.g key={'v' + i + p} {...pop}><T x={x - 98 * k} y={y} s={42 * (one ? 1.3 : 1)} c={FC.tenText}>{AR(p)}</T></motion.g>}
        </g>;
      })}
    </g>
  );
}

// ------------------------------------------------------------------ comparing two numbers place by place
function Compare({ f, tap }: { f: Extract<Fig, { k: 'compare' }>; tap: (t: string) => void }) {
  const num = (s: string, cx: number) => {
    const d = s.split(''), w = 54;
    return d.map((ch, i) => {
      const place = 3 - d.length + i;
      return <g key={i}>
        {f.lit === place && <motion.rect x={cx + (i - (d.length - 1) / 2) * w - 30} y={180} width={60} height={110} rx={12} fill="rgba(255,194,74,.28)" {...pop} />}
        <T x={cx + (i - (d.length - 1) / 2) * w} y={236} s={88} c={PLACE[place]?.t ?? FC.ink}>{ch}</T>
      </g>;
    });
  };
  // the sign is drawn as the page shows it in right-to-left text (a mirrored glyph): its mouth opens toward the larger number
  const raw = f.sign ?? f.answer, sign = raw ? ({ "<": ">", ">": "<" } as Record<string, string>)[raw] ?? raw : raw;
  return (
    <g className={f.tap ? 'gf-tap' : ''} onClick={() => f.tap && tap('sign')} style={{ cursor: f.tap ? 'pointer' : undefined }}>
      {num(f.b, 190)}{num(f.a, 610)}
      <rect x={350} y={186} width={100} height={100} rx={20} fill={FC.paper} stroke={f.tap ? FC.gold : FC.line} strokeWidth={4} strokeDasharray={sign ? '0' : '9 7'} />
      {sign && <motion.g key={sign} {...pop}><T x={400} y={234} s={80} c={FC.gold}>{sign}</T></motion.g>}
      {['مئات', 'عشرات', 'آحاد'].map((n, i) => f.lit === i ? <T key={n} x={400} y={350} s={30} c={PLACE[i].t}>{`نقارن ${n === 'مئات' ? 'المئات' : n === 'عشرات' ? 'العشرات' : 'الآحاد'}`}</T> : null)}
    </g>
  );
}

// ------------------------------------------------------------------ rows of dots (multiplication as rows)
function ArrayFig({ f, tap }: { f: Extract<Fig, { k: 'array' }>; tap: (t: string) => void }) {
  const one = (a: { rows: number; cols: number; label?: string }, cx: number, w: number, key: string) => {
    const s = Math.min(54, w / Math.max(a.cols, 1), 300 / Math.max(a.rows, 1)), x0 = cx + ((a.cols - 1) * s) / 2, y0 = 220 - ((a.rows - 1) * s) / 2;
    return <g key={key}>
      {Array.from({ length: a.rows * a.cols }, (_, i) => {
        const r = Math.floor(i / a.cols), c = i % a.cols;
        return <motion.circle key={i} cx={x0 - c * s} cy={y0 + r * s} r={s * 0.36} fill={FC.dot} stroke="#fff" strokeWidth={2}
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.015 }} />;
      })}
      {a.label && <T x={cx} y={430} s={44}>{a.label}</T>}
    </g>;
  };
  return <g className={f.tap ? 'gf-tap' : ''} onClick={() => f.tap && tap('array')} style={{ cursor: f.tap ? 'pointer' : undefined }}>
    <rect x={0} y={0} width={800} height={480} fill="transparent" />
    {f.second ? <>{one(f, 590, 320, 'a')}{one(f.second, 210, 320, 'b')}</> : one(f, 400, 640, 'a')}
    {f.tap && <Glow x={30} y={40} w={740} h={420} r={30} on />}
  </g>;
}

// ------------------------------------------------------------------ a sequence with one missing item
function Seq({ f }: { f: Extract<Fig, { k: 'seq' }> }) {
  const n = f.items.length, w = Math.min(160, 720 / n);
  return <g>{f.items.map((it, i) => {
    const x = 400 + ((n - 1) / 2 - i) * w, blank = i === f.blank;
    return <g key={i}>
      <rect x={x - w / 2 + 8} y={170} width={w - 16} height={120} rx={20} fill={blank ? 'none' : FC.paper} stroke={blank ? FC.gold : FC.line} strokeWidth={4} strokeDasharray={blank && !f.answer ? '10 8' : '0'} />
      <T x={x} y={232} s={it.length > 3 ? 44 : 60} c={blank ? FC.right : FC.ink}>{blank ? (f.answer ?? '؟') : it}</T>
      {f.hint && i > 0 && <T x={x + w / 2} y={330} s={26} c={FC.oneText}>›</T>}
    </g>;
  })}</g>;
}

function Order({ f }: { f: Extract<Fig, { k: 'order' }> }) {
  const n = f.slots.length, w = Math.min(170, 740 / n);
  return <g>
    {f.slots.map((v, i) => {
      const x = 400 + ((n - 1) / 2 - i) * w, h = 90 + i * (140 / Math.max(n - 1, 1));
      return <g key={i}>
        <rect x={x - w / 2 + 8} y={400 - h} width={w - 16} height={h} rx={14} fill={v ? 'rgba(23,143,122,.14)' : 'rgba(0,0,0,.04)'} stroke={FC.line} strokeWidth={3} />
        {v && <motion.g key={v} {...pop}><T x={x} y={400 - h - 40} s={v.length > 3 ? 40 : 52} c={FC.tenText}>{v}</T></motion.g>}
      </g>;
    })}
    <rect x={30} y={398} width={740} height={8} rx={4} fill="#B07A45" />
    <T x={700} y={445} s={26} c={FC.soft}>الأصغر</T><T x={100} y={445} s={26} c={FC.soft}>الأكبر</T>
  </g>;
}

function Place({ f }: { f: Extract<Fig, { k: 'place' }> }) {
  return <g>
    {f.number && <T x={400} y={70} s={80}>{f.number}</T>}
    {PLACE.map((p, i) => {
      const x = 250 + i * 150, d = f.digits[i];
      return <g key={i}>
        <rect x={x - 62} y={150} width={124} height={190} rx={20} fill={FC.paper} stroke={f.focus === i ? FC.gold : p.c} strokeWidth={f.focus === i ? 6 : 3} />
        <T x={x} y={190} s={28} c={p.t} w={700}>{p.n}</T>
        {d ? <motion.g key={d} {...pop}><T x={x} y={270} s={84} c={p.t}>{d}</T></motion.g>
          : <rect x={x - 32} y={234} width={64} height={72} rx={12} fill="none" stroke={FC.line} strokeWidth={4} strokeDasharray="8 6" />}
      </g>;
    })}
  </g>;
}

// ------------------------------------------------------------------ a picture for any question, read from its text
const EN = (s: string) => s.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
/** The figure for a question: × -> rows of dots (shown with the hint or the answer), + / − -> columns, a □ b -> compare,
 *  a sequence -> boxes; otherwise the lesson's own picture. */
export function figFor(q: string, fallback: Fig, answer?: string, noun?: RegExp): Fig | null {
  const t = EN(q).replace(/_{2,}/g, '□');
  let m = t.match(/(\d+|□)\s*×\s*(\d+|□)\s*=\s*(\d+|□)?/);
  if (m) {
    const a = +m[1], b = +m[2], p = m[3] ? +m[3] : NaN;
    if (a && b) return { k: 'array', rows: a, cols: b };
    const known = a || b; if (known && p) return { k: 'array', rows: p / known, cols: known };
  }
  m = t.match(/^(\d{2,})\s*([+−-])\s*(\d{2,})\s*=\s*□/);
  if (m) return { k: 'column', a: +m[1], b: +m[3], op: m[2] === '+' ? '+' : '−', shown: 0 };
  m = t.match(/^(\d+)\s*□\s*(\d+)$/);
  if (m) {
    const A = m[1], B = m[2], len = Math.max(A.length, B.length);
    const a = A.padStart(len, '0'), b = B.padStart(len, '0'); let lit = 0; while (lit < len - 1 && a[lit] === b[lit]) lit++;
    return { k: 'compare', a: AR(+A), b: AR(+B), sign: null, lit: lit + (3 - len) };
  }
  const parts = q.split(/[،,]\s*/).map(s => s.trim()).filter(Boolean);
  if (parts.length >= 3 && parts.every(p => /^([٠-٩]+|□|___|ثمّ؟|؟)$/.test(p))) {
    const blank = parts.findIndex(p => !/^[٠-٩]+$/.test(p));
    return { k: 'seq', items: parts.map(p => (/^[٠-٩]+$/.test(p) ? p : '؟')), blank: blank < 0 ? parts.length - 1 : blank, answer: answer ?? null };
  }
  // place value: the abacus of the number in the question («٤٣٦ = …», «٨ مئات و٩ آحاد»)
  if (fallback.k === 'abacus') {
    const big = t.match(/\d{3}/);
    if (big) return { k: 'abacus', beads: [+big[0][0], +big[0][1], +big[0][2]], number: false };
    const h = q.match(/([٠-٩]+)\s*مئات/), te = q.match(/([٠-٩]+)\s*عشرات/), o = q.match(/([٠-٩]+)\s*آحاد/);
    if (h || te || o) return { k: 'abacus', beads: [h ? +EN(h[1]) : 0, te ? +EN(te[1]) : 0, o ? +EN(o[1]) : 0], number: false };
  }
  // «٦ مئات» / «٧ عربات…»: the lesson's own things, as many as the question says
  const n = t.match(/^(\d+)\s+(\S+)/);
  if (n && noun && noun.test(n[2]) && fallback.k === 'groups' && +n[1] >= 1 && +n[1] <= 12) return { ...fallback, n: +n[1], on: [], tap: [], eq: undefined };
  // a story of equal groups («٥ بطّات، عند كلِّ بطّة زهرتان»): as many rows as groups, as many dots in a row as each holds
  const story = t.match(/^(\d+)\s+\S+،[^؟]*?\S*كل\S*\s+\S+\s+(\d+|\S+?ان)(?=[.\s،؟]|$)/);
  if (story) {
    const rows = +story[1], per = /^\d+$/.test(story[2]) ? +story[2] : 2;
    if (rows >= 1 && rows <= 12 && per >= 1 && per <= 10) return { k: 'array', rows, cols: per };
  }
  void DIG; void blankOr;
  // nothing in the question to draw: the lesson's own tool when it is a general one (abacus, two numbers), else nothing
  return fallback.k === 'groups' || fallback.k === 'pic' ? null : fallback;
}

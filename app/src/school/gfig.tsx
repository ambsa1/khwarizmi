// The general figure library of the curriculum lessons (الصف الثاني · الرياضيات د02 onward).
// One declarative model (Fig) -> one SVG (drawn on an 800×480 canvas, framed tight on what it draws). Every lesson, task
// and question is data on these kinds; a new kind of picture is added here once and serves every book. Real objects are
// licensed drawings in art/school/g2-math (credits.json) or simple drawings made here (date palm, basin, pupil, duck,
// sheep, egg, flower, sweet, grandmother and her house); mathematical things (beads, dots, number lines, boards, columns)
// are drawn here.
// Rules every kind keeps (review of December 2026):
//  - a × b is always «a groups of b» (a rows, b in each row), as د07 teaches (٣ × ٤ = ٤ + ٤ + ٤);
//  - a picture shows exactly the quantities of its question, fits its frame, and never prints the answer before the
//    child answers (help appears with `hint`, the full answer with `answer`);
//  - numbers go through svgDigits (a readable zero, spaced digits); comparison signs are drawn paths (digits.tsx);
//  - a touchable part is a real button: Tab reaches it, Enter / Space touch it, a ring shows the focus, it has a name.
import { motion } from 'framer-motion';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { AR } from '../explainer/core';
import { SignIcon, SignPath, svgDigits, type Sign } from './digits';
import '../styles/g2-fig.css';

export const FC = {
  ink: '#3A2A1C', soft: '#8C7A64', line: '#D9C7A8', paper: '#FFFDF8',
  one: '#E07A2E', oneText: '#A64E0F', ten: '#178F7A', tenText: '#0E6B5B', hun: '#6C4AB6', hunText: '#4E3390',
  gold: '#E2A93B', glow: '#FFC24A', right: '#2E9B57', dot: '#E07A2E', carry: '#C2185B', focus: '#2F7FD1',
};
const PLACE = [{ c: FC.hun, t: FC.hunText, n: 'مئات' }, { c: FC.ten, t: FC.tenText, n: 'عشرات' }, { c: FC.one, t: FC.oneText, n: 'آحاد' }];
const ART = (f: string) => new URL('art/school/g2-math/' + f + '.webp', document.baseURI).href;
// natural size of each drawing (w/h) so pictures keep their shape
const RATIO: Record<string, number> = { ream: 579 / 444, box: 562 / 412, tree: 844 / 1028, hand: 520 / 669, shoes: 544 / 493, cart: 720 / 450,
  cup: 236 / 314, orange: 1, rabbit: 359 / 290, frog: 355 / 382, kangaroo: 720 / 681, sack: 313 / 420, date: 140 / 83,
  apple: 448 / 480, cookie: 452 / 480, tray: 480 / 177, coin: 1, plate: 480 / 246, notebook: 364 / 480, ring: 480 / 234,
  meat: 433 / 480, ball: 479 / 480, ruler: 480 / 210, cloth: 480 / 293, pen: 480 / 269,
  // drawn here, no picture file: a plain counter, and the things the pictures above do not have (the old palm picture
  // was a coconut palm; the date palm of the book is drawn)
  dot: 1, palm: 0.8, basin: 2.2, pupil: 0.4, duck: 1.1, sheep: 1.3, egg: 0.78, flower: 0.7, sweet: 1.6 };
export type Img = keyof typeof RATIO;
/** names for screen readers: one, many */
const NAME: Record<string, [string, string]> = {
  ream: ['رزمة ورق', 'رزم ورق'], box: ['علبة', 'علب'], tree: ['شجرة', 'أشجار'], hand: ['يد', 'أيادٍ'], shoes: ['زوج أحذية', 'أزواج أحذية'],
  cart: ['عربة', 'عربات'], cup: ['كوب', 'أكواب'], orange: ['برتقالة', 'برتقالات'], rabbit: ['أرنب', 'أرانب'], frog: ['ضفدع', 'ضفادع'],
  kangaroo: ['كنغر', 'كناغر'], sack: ['كيس', 'أكياس'], date: ['تمرة', 'تمرات'], apple: ['تفاحة', 'تفاحات'], cookie: ['قطعة كعك', 'قطع كعك'],
  tray: ['صينية', 'صوانٍ'], coin: ['عملة', 'عملات'], plate: ['طبق', 'أطباق'], notebook: ['كراسة', 'كراسات'], ring: ['خاتم', 'خواتم'],
  meat: ['قطعة لحم', 'قطع لحم'], ball: ['كرة', 'كرات'], ruler: ['مسطرة', 'مساطر'], cloth: ['قماش', 'قماش'], pen: ['قلم', 'أقلام'],
  dot: ['نقطة', 'نقاط'], palm: ['نخلة', 'نخلات'], basin: ['حوض', 'أحواض'], pupil: ['تلميذ', 'تلاميذ'], duck: ['بطّة', 'بطّات'],
  sheep: ['شاة', 'أغنام'], egg: ['بيضة', 'بيضات'], flower: ['زهرة', 'زهرات'], sweet: ['قطعة حلوى', 'قطع حلوى'],
};
const nm = (img: Img, many = false) => (NAME[img] ?? ['شيء', 'أشياء'])[many ? 1 : 0];

export type Fig = (
  | { k: 'groups'; img: Img; n: number; per: number; on: number[]; tap?: number[]; inner?: 'oranges' | 'balls' | 'pencils' | 'cookies'; totals?: boolean;
      merged?: string; eq?: string; eqLit?: boolean; cols?: number }
  // fly: a bead moves between the rods (carry: ten ones became one ten; borrow: one ten became ten ones); bundle: the ten ones circled
  | { k: 'abacus'; beads: [number, number, number]; tap?: ('h' | 't' | 'o')[]; parts?: boolean[]; number?: boolean; fly?: 'carry' | 'borrow'; bundle?: boolean }
  // missing 'b': «a + □ = c» (the second number in boxes, shown with the answer)
  | { k: 'column'; a: number; b: number; op: '+' | '−'; shown: number; carry?: boolean; borrow?: boolean; focus?: number; missing?: 'b' }
  | { k: 'line'; max: number; step: number; hops: number; done: number; animal: 'rabbit' | 'frog' | 'kangaroo'; marks?: number; tap?: boolean; label?: string }
  | { k: 'board'; max: number; lit: number[] }
  | { k: 'table'; n: number; rows: (number | null)[]; focus?: number; tap?: number; flip?: number }
  // lit: the place lit now (a discovery); cue: the place lit only with the hint or the answer (a question)
  | { k: 'compare'; a: string; b: string; sign: string | null; lit?: number; cue?: number; tap?: boolean }
  // cover: a question's rows drawn as bands with their count (or «؟»), dots only with the hint — nothing to count the answer from
  | { k: 'array'; rows: number; cols: number; label?: string; tap?: boolean; img?: Img; second?: { rows: number; cols: number; label?: string };
      cover?: 'cols' | 'ask' | 'rows' }
  | { k: 'seq'; items: string[]; blank: number }
  | { k: 'eq'; text: string; tap?: boolean; lit?: boolean }
  | { k: 'order'; slots: (string | null)[] }
  | { k: 'place'; digits: (string | null)[]; number?: string; focus?: number }
  | { k: 'pic'; img: Img; n: number }
  | { k: 'mark'; text: string }
  // sharing out (deal: one to each holder a round) or taking out equal groups (take: `per` at a time)
  | { k: 'share'; total: number; groups: number; moved: number; mode: 'deal' | 'take'; per?: number; item: Img; holder?: Img; label?: string; tap?: boolean; askTotal?: boolean; quiet?: boolean }
  | { k: 'grid'; rows: number; cols: number; cells?: [number, number][]; tap?: [number, number] }
  | { k: 'measure'; units: number; done: number; tap?: boolean }
  | { k: 'split'; whole: string; part: string; n: number; shown: boolean; tap?: boolean }
  | { k: 'scale'; obj?: Img; on?: boolean; reading?: string; pans?: [string | null, string | null]; tap?: boolean }
  | { k: 'clock'; hours: number; tap?: boolean }
  | { k: 'strip'; items: (string | null)[]; lit?: number[]; focus?: number; tap?: number; num?: boolean; label?: string }
  | { k: 'shapes'; items: Shape[]; lit?: (string | null)[]; tap?: number[] }
  | { k: 'poly'; sides: number; lit: number; name?: string; tap?: boolean }
  // a word problem: n holders, each with a tag saying how many it has (per may be «؟»); total: the whole, when the question
  // gives it. With the hint each holder shows its things; with the answer, the running totals (or the share found)
  | { k: 'tags'; n: number; per: string; holder?: Img | null; item?: Img; unit?: string; money?: boolean; total?: string }
  // د21: the two roads to grandmother's house; lit: the road(s) drawn in colour
  | { k: 'roads'; lit?: ('straight' | 'winding')[] }
) & { hint?: boolean; answer?: string | null };

export type Shape = 'straight' | 'slant' | 'wave' | 'arc' | 'circle' | 'blob' | 'open' | 'scurve' | 'rect' | 'p3' | 'p4' | 'p5' | 'p6' | 'p7';

const W = 800, H = 480;
const FONT = { fontFamily: "'Baloo Bhaijaan 2', Alexandria, sans-serif" };
const T = ({ x, y, s = 40, c = FC.ink, w = 800, a = 'middle', children }: { x: number; y: number; s?: number; c?: string; w?: number; a?: 'middle' | 'start' | 'end'; children: ReactNode }) =>
  <text x={x} y={y} fontSize={s} fill={c} fontWeight={w} textAnchor={a} dominantBaseline="central" style={FONT}>{svgDigits(children, s)}</text>;
const pop = { initial: { opacity: 0, scale: 0.6 }, animate: { opacity: 1, scale: 1 }, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const } };
const Glow = ({ x, y, w, h, r = 18, on }: { x: number; y: number; w: number; h: number; r?: number; on?: boolean }) => on
  ? <motion.rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke={FC.glow} strokeWidth={6} initial={{ opacity: 0.3 }} animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 1.3, repeat: Infinity }} />
  : null;
const isSign = (s: string | null | undefined): s is Sign => s === '<' || s === '>' || s === '=';
/** Western digits and plain spaces (the book's text keeps some words together with no-break spaces), for reading a question */
const EN = (s: string) => s.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[\u00a0\u202f\u2007\u2009]/g, ' ');
const numIn = (s?: string | null) => { const m = s ? EN(s).match(/\d+/) : null; return m ? +m[0] : NaN; };

// ------------------------------------------------------------------ touchable parts: a real button for every child
/** when a part was touched from the keyboard, the next picture puts the focus on its own touchable part */
const kbd = { at: 0 };
type GProps = ComponentProps<typeof motion.g>;
/** a touchable part when `on` (focusable, named, Enter / Space, a focus ring round `ring`); a plain group otherwise */
function Tap({ on, name, act, ring, children, ...rest }: { on?: boolean; name: string; act: () => void; ring?: [number, number, number, number, number?]; children?: ReactNode } & Omit<GProps, 'onClick' | 'children'>) {
  if (!on) return <motion.g {...rest}>{children}</motion.g>;
  return (
    <motion.g {...rest} className="gf-tap" tabIndex={0} role="button" aria-label={name} onClick={act}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); kbd.at = Date.now(); act(); } }}>
      {/* the whole ring is the touch target, not only the drawn lines inside it (a thin pan or a line was hard to hit) */}
      {ring && <rect x={ring[0]} y={ring[1]} width={ring[2]} height={ring[3]} fill="transparent" pointerEvents="all" />}
      {children}
      {ring && <rect className="gf-ring" x={ring[0] - 6} y={ring[1] - 6} width={ring[2] + 12} height={ring[3] + 12} rx={ring[4] ?? 20} fill="none" stroke={FC.focus} strokeWidth={5} strokeDasharray="12 7" />}
    </motion.g>
  );
}

// ------------------------------------------------------------------ framing: always tight on what is drawn
// (it used to switch between this box and the whole 800×480 canvas when the stage changed shape, so the figure jumped
// smaller when the panel under it grew after an answer: review item 60)
const CONTENT: Partial<Record<Fig['k'], (f: Fig) => [number, number, number, number]>> = {
  abacus: f => ((f as Extract<Fig, { k: 'abacus' }>).parts?.some(Boolean) ? [120, 14, 570, 500] : [120, 14, 570, 460]),
  array: () => [24, 20, 752, 444], compare: () => [40, 150, 720, 230], place: () => [170, 26, 460, 324],
  seq: () => [40, 150, 720, 200], eq: () => [46, 156, 708, 168], line: () => [10, 140, 780, 330], order: () => [20, 110, 760, 360],
  measure: () => [20, 70, 760, 360], split: () => [20, 60, 760, 330], mark: () => [200, 120, 400, 240], board: () => [30, 20, 740, 450],
  scale: f => ((f as Extract<Fig, { k: 'scale' }>).pans ? [60, 20, 680, 460] : [150, 20, 500, 430]), clock: () => [150, 10, 500, 470],
  poly: () => [140, 0, 520, 480], shapes: f => ((f as Extract<Fig, { k: 'shapes' }>).items.length <= 2 ? [20, 90, 760, 300] : [0, 0, 800, 480]),
  column: f => { const c = f as Extract<Fig, { k: 'column' }>, n = String(Math.max(c.a, c.b, c.op === '+' ? c.a + c.b : c.a)).length, w = n * 86 + 230; return [400 - w / 2 - 30, 14, w + 30, 456]; },
};
/** On a tall stage (a phone held upright) pictures laid out in rows (groups, tables…) use a tall canvas, 800×TALL. */
const TALL = 1000;
const ROWS = new Set<Fig['k']>(['groups', 'table', 'pic', 'share', 'grid', 'strip', 'tags', 'array']);
export function figView(fig: Fig, tall: boolean, aspect = 0): { vb: string; h: number } {
  if (tall && ROWS.has(fig.k)) return { vb: `0 0 ${W} ${TALL}`, h: TALL };
  // a nearly square stage (an exam question on a phone) draws rows of things as tall as the stage, so each is big, not a thin strip in the middle (live check Dec 13)
  if (aspect >= 0.85 && ROWS.has(fig.k)) { const h = Math.min(TALL, Math.round(W * aspect / 10) * 10); return { vb: `0 0 ${W} ${h}`, h }; }
  const [x, y, w, h] = CONTENT[fig.k]?.(fig) ?? [0, 0, W, H], pad = 0.02 * Math.max(w, h);
  return { vb: [x - pad, y - pad, w + 2 * pad, h + 2 * pad].map(v => +v.toFixed(1)).join(' '), h: H };
}
/** does the picture have a part to touch now? (then it is a group of buttons for screen readers, not one image) */
export function figTaps(f: Fig): boolean {
  switch (f.k) {
    case 'groups': return !!f.tap?.length || !!f.eqLit;
    case 'abacus': case 'shapes': return !!f.tap?.length;
    case 'table': case 'strip': return f.tap != null;
    case 'grid': return !!f.tap;
    case 'line': case 'compare': case 'array': case 'eq': case 'share': case 'measure': case 'split': case 'scale': case 'clock': case 'poly': return !!f.tap;
    default: return false;
  }
}

export function GFig({ fig, onTap, label }: { fig: Fig; onTap?: (t: string) => void; label: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [tall, setTall] = useState(false);
  const [aspect, setAspect] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    // a margin both ways, so a small change of the stage does not swap the layout back and forth
    const ro = new ResizeObserver(([e]) => { const { width: w, height: h } = e.contentRect; if (w && h) { setTall(t => (t ? h > w * 0.95 : h > w * 1.1)); setAspect(a => (Math.abs(h / w - a) > 0.04 ? h / w : a)); } });
    ro.observe(el); return () => ro.disconnect();
  }, []);
  // a part touched from the keyboard: the touchable part of the next picture takes the focus (the old one is gone)
  useEffect(() => {
    if (Date.now() - kbd.at > 2500) return;
    const t = setTimeout(() => (ref.current?.querySelector('.gf-tap') as SVGGElement | null)?.focus(), 60);
    return () => clearTimeout(t);
  }, [fig]);
  const { vb, h } = figView(fig, tall, aspect);
  return (
    <svg ref={ref} className="stage-svg gfig" viewBox={vb} preserveAspectRatio={tall ? 'xMidYMax meet' : 'xMidYMid meet'} role={figTaps(fig) ? 'group' : 'img'} aria-label={describe(fig) ?? label}>
      {body(fig, t => onTap?.(t), h)}
    </svg>
  );
}

/** the picture alone, at a given layout (no stage, no touch): for still copies and checks */
export function figSvg(fig: Fig, tall = false) {
  const { vb, h } = figView(fig, tall);
  return <svg className="gfig" viewBox={vb} xmlns="http://www.w3.org/2000/svg">{body(fig, () => undefined, h)}</svg>;
}

function body(f: Fig, tap: (t: string) => void, h: number): ReactNode {
  switch (f.k) {
    case 'groups': return <Groups f={f} tap={tap} h={h} />;
    case 'abacus': return <Abacus f={f} tap={tap} />;
    case 'column': return <Column f={f} />;
    case 'line': return <Line f={f} tap={tap} />;
    case 'board': return <Board f={f} />;
    case 'table': return <Table f={f} h={h} tap={tap} />;
    case 'compare': return <Compare f={f} tap={tap} />;
    case 'array': return <ArrayFig f={f} tap={tap} h={h} />;
    case 'seq': return <Seq f={f} />;
    case 'eq': return (
      <Tap on={f.tap} name={f.text.replace('□', 'فراغ')} act={() => tap('eq')} ring={[60, 170, 680, 140, 28]}>
        <rect x={60} y={170} width={680} height={140} rx={28} fill={FC.paper} stroke={f.lit ? FC.gold : FC.line} strokeWidth={f.lit ? 5 : 3} />
        <Glow x={54} y={164} w={692} h={152} r={32} on={f.tap} />
        <motion.g key={f.text} {...pop}><T x={400} y={240} s={f.text.length > 16 ? 54 : 72}>{f.text.replace('□', f.answer ?? '□')}</T></motion.g>
      </Tap>);
    case 'order': return <Order f={f} />;
    case 'mark': return isSign(f.text) ? <SignPath sign={f.text} x={400} y={240} size={170} color="#E6D5B8" /> : <T x={400} y={240} s={150} c="#E6D5B8">{f.text}</T>;
    case 'place': return <Place f={f} />;
    case 'pic': return <Groups f={{ k: 'groups', img: f.img, n: f.n, per: 1, on: [] }} tap={tap} h={h} />;
    case 'share': return <Share f={f} tap={tap} h={h} />;
    case 'grid': return <Grid f={f} tap={tap} h={h} />;
    case 'measure': return <Measure f={f} tap={tap} />;
    case 'split': return <Split f={f} tap={tap} />;
    case 'scale': return <Scale f={f} tap={tap} />;
    case 'clock': return <Clock f={f} tap={tap} />;
    case 'strip': return <Strip f={f} tap={tap} h={h} />;
    case 'shapes': return <Shapes f={f} tap={tap} />;
    case 'poly': return <Poly f={f} tap={tap} />;
    case 'tags': return <Tags f={f} h={h} />;
    case 'roads': return <Roads f={f} />;
  }
}

// ------------------------------------------------------------------ simple drawings in the style of the pictures
/** one thing in the box (x, y, w, h): a picture file, or a drawing made here (drawn in a box 100 wide, 100/ratio tall) */
function Thing({ img, x, y, w, h }: { img: Img; x: number; y: number; w: number; h: number }) {
  const d = DRAWING[img];
  if (!d) return <image href={ART(img)} x={x} y={y} width={w} height={h} />;
  return <g transform={`translate(${x} ${y}) scale(${w / 100})`}>{d}</g>;
}
const bunch = (bx: number, by: number) => <g key={bx}>
  <path d={`M${bx} ${by - 10} Q${bx + 1} ${by - 4} ${bx} ${by}`} stroke="#B07A2A" strokeWidth={2.4} fill="none" />
  {[[0, 0], [-4.5, 4], [4.5, 4], [-7, 9], [0, 8.5], [7, 9], [-4, 13.5], [4, 13.5], [0, 18]].map(([dx, dy], i) => (
    <ellipse key={i} cx={bx + dx} cy={by + 2 + dy} rx={3.2} ry={4} fill={i % 3 === 1 ? '#9C4A1A' : i % 3 === 2 ? '#C4621E' : '#E08A2C'} stroke="#7A3A12" strokeWidth={0.6} />))}
</g>;
const FRONDS: [number, number, number, number][] = [[-48, 52, -30, 30], [-44, 22, -22, 6], [-20, 4, -6, -2], [6, -2, 20, 4], [22, 6, 44, 22], [30, 30, 48, 52], [-36, 40, -40, 64], [36, 40, 40, 64]];
const DRAWING: Record<string, ReactNode> = {
  dot: <circle cx={50} cy={50} r={36} fill={FC.dot} stroke="#fff" strokeWidth={6} />,
  // a date palm: a ringed trunk, drooping fronds, and orange-brown dates hanging in bunches under the crown
  palm: <g transform="translate(50 30)">
    <path d="M-6 95 L-4 2 L4 2 L6 95 Z" fill="#8B5A2B" />
    {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M-5.6 ${10 + i * 8} q5.6 3 11.2 0`} stroke="#6B4220" strokeWidth={1.6} fill="none" />)}
    {FRONDS.map(([ex, ey, cx, cy], i) => <path key={i} d={`M0 0 Q${cx} ${cy - 8} ${ex} ${ey} Q${cx + (ex > 0 ? -4 : 4)} ${cy + 2} 0 2 Z`} fill={i % 2 ? '#3E8E3E' : '#5DAA4A'} stroke="#2F6B2F" strokeWidth={0.8} />)}
    {bunch(-12, 6)}{bunch(12, 6)}{bunch(0, 10)}
  </g>,
  // a basin of earth for planting (حوض)
  basin: <g><ellipse cx={50} cy={25} rx={48} ry={19} fill="#8C5E34" /><ellipse cx={50} cy={23} rx={40} ry={13} fill="#A97845" />
    <path d="M24 20 q6 -4 12 0 M58 26 q6 -4 12 0" stroke="#8C5E34" strokeWidth={2} fill="none" /></g>,
  // a pupil in a school shirt (drawn 62 wide, scaled to the box)
  pupil: <g transform="scale(1.6)">
    <rect x={18} y={70} width={10} height={86} rx={5} fill="#2D3A55" /><rect x={34} y={70} width={10} height={86} rx={5} fill="#2D3A55" />
    <path d="M10 48 Q31 30 52 48 L54 100 H8 Z" fill="#2F7FD1" /><rect x={2} y={52} width={10} height={40} rx={5} fill="#2F7FD1" /><rect x={50} y={52} width={10} height={40} rx={5} fill="#2F7FD1" />
    <circle cx={31} cy={24} r={18} fill="#B07A4F" /><path d="M13 22 Q14 4 31 5 Q48 4 49 22 Q40 12 31 13 Q22 12 13 22 Z" fill="#2B1D12" />
    <circle cx={25} cy={25} r={2.2} fill="#2B1D12" /><circle cx={37} cy={25} r={2.2} fill="#2B1D12" /><path d="M25 32 q6 4 12 0" stroke="#2B1D12" strokeWidth={2} fill="none" strokeLinecap="round" />
  </g>,
  duck: <g>
    <ellipse cx={46} cy={60} rx={40} ry={25} fill="#F2C94C" stroke="#C99A1E" strokeWidth={2} /><path d="M18 56 q16 -14 34 0" stroke="#C99A1E" strokeWidth={2.4} fill="none" />
    <circle cx={74} cy={30} r={17} fill="#F2C94C" stroke="#C99A1E" strokeWidth={2} /><path d="M88 30 l12 4 l-12 5 z" fill="#E07A2E" /><circle cx={78} cy={26} r={2.8} fill="#2B1D12" />
    <path d="M34 84 v6 h-8 M58 84 v6 h-8" stroke="#E07A2E" strokeWidth={3} fill="none" strokeLinecap="round" />
  </g>,
  sheep: <g>
    {[[30, 36], [48, 30], [66, 36], [24, 52], [44, 54], [64, 52], [78, 46]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={16} fill="#F7F3EA" stroke="#CFC6B2" strokeWidth={1.6} />)}
    <ellipse cx={86} cy={32} rx={11} ry={13} fill="#3A2A1C" /><circle cx={89} cy={29} r={2} fill="#fff" />
    {[30, 44, 60, 72].map(x => <rect key={x} x={x - 3} y={62} width={6} height={14} rx={3} fill="#3A2A1C" />)}
  </g>,
  egg: <g><ellipse cx={50} cy={64} rx={44} ry={58} fill="#F6E7C8" stroke="#C9A877" strokeWidth={4} /><ellipse cx={36} cy={42} rx={9} ry={14} fill="#FFFBF0" /></g>,
  flower: <g transform="translate(15 0)"><path d="M35 140 V58" stroke="#3E8E3E" strokeWidth={5} /><path d="M35 104 q16 -16 26 -8 q-12 14 -26 8" fill="#5DAA4A" />
    {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; return <circle key={i} cx={35 + Math.cos(a) * 17} cy={40 + Math.sin(a) * 17} r={14} fill="#E86A92" stroke="#C24A72" strokeWidth={1.5} />; })}
    <circle cx={35} cy={40} r={11} fill="#F2C94C" /></g>,
  sweet: <g><path d="M2 14 L26 31 L2 48 Z M98 14 L74 31 L98 48 Z" fill="#E86A92" /><ellipse cx={50} cy={31} rx={28} ry={21} fill="#E2533D" />
    <path d="M36 22 q14 -8 28 0" stroke="#FFD3C7" strokeWidth={4} fill="none" strokeLinecap="round" /></g>,
};

// ------------------------------------------------------------------ groups of real things (count by the group)
function Groups({ f, tap, h }: { f: Extract<Fig, { k: 'groups' }>; tap: (t: string) => void; h: number }) {
  const tall = h > H;
  // on a tall phone screen a few wide things (trays) stack one under another, so each is big enough to count what is on it
  const wide = RATIO[f.img] > 1.6 && f.n <= 3;
  const cols = tall ? (wide ? 1 : f.n <= 3 ? f.n : f.n % 3 === 0 && f.n > 6 ? 3 : 2) : f.cols ?? (f.n <= 5 ? f.n : Math.ceil(f.n / 2)), rows = Math.ceil(f.n / cols);
  const eqY = h - 100;
  const top = f.eq != null ? 30 : 40, bottom = f.eq != null ? eqY - 20 : h - 40;
  const cw = 760 / cols, ch = (bottom - top) / rows;
  const r = RATIO[f.img];
  const lab = f.totals !== false ? 46 : 0;
  // what stands above the picture (cookies on a flat tray, pencils in a box) counts in its height (× the picture's width)
  const ext = f.inner === 'cookies' ? 0.32 : f.inner === 'pencils' ? 0.27 / r : 0;
  const iw = Math.min(cw * 0.86, (ch - lab) * 0.9 / (1 / r + ext)), ih = iw / r, up = ext * iw;
  // merged: the holders pile up into one tall stack in the middle, the number under it
  // (no scale here: the motion transform scales around the canvas corner, not the picture, so a scale pulls the pile apart)
  const stackStep = Math.min(ih * 0.32, Math.max(8, (bottom - top - 150 - ih) / Math.max(1, f.n - 1)));
  const order = [...f.on].sort((a, b) => a - b);     // running totals follow the holders' places (right to left), whatever was opened first
  return (
    <g>
      {Array.from({ length: f.n }, (_, i) => {
        const c = i % cols, rr = Math.floor(i / cols);
        const cx = 780 - cw * (c + 0.5), cy = top + ch * rr + (ch - lab) / 2 + up / 2;   // right to left; cy: the picture's middle
        const open = order.includes(i), canTap = f.tap?.includes(i);
        const x = cx - iw / 2, y = cy - ih / 2;
        const k = order.indexOf(i);
        return (
          <Tap key={i} on={canTap} name={`${nm(f.img)} ${AR(i + 1)}`} act={() => tap('g' + i)} ring={[x - 8, y - 8 - up, iw + 16, ih + 16 + up]} data-i={i}
            animate={f.merged ? { x: 400 - cx, y: bottom - 150 - ih * 0.5 - cy - i * stackStep, scale: 1, opacity: 1 } : { x: 0, y: 0, scale: 1, opacity: f.on.length && !open && !canTap ? 0.55 : 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: f.merged ? i * 0.04 : 0 }}>
            <rect x={x - 6} y={y - 6 - up} width={iw + 12} height={ih + 12 + up} rx={16} fill={open && !f.merged ? 'rgba(255,194,74,.16)' : 'transparent'} />
            <Glow x={x - 8} y={y - 8 - up} w={iw + 16} h={ih + 16 + up} on={canTap} />
            <Thing img={f.img} x={x} y={y} w={iw} h={ih} />
            {f.inner === 'oranges' && Array.from({ length: f.per }, (_, j) => {
              const a = (j / f.per) * Math.PI * 2 + 0.6, rx = iw * 0.24, ry = ih * 0.14, s = iw * 0.2;
              return <image key={j} href={ART('orange')} x={cx + Math.cos(a) * rx - s / 2} y={y + ih * 0.27 + Math.sin(a) * ry - s / 2} width={s} height={s} />;
            })}
            {f.inner === 'balls' && Array.from({ length: f.per }, (_, j) => (
              <circle key={j} cx={cx + ((f.per - 1) / 2 - j) * iw * 0.21} cy={y + ih * 0.2} r={iw * 0.09} fill={['#E0533D', '#2F7FD1', '#3BA55C'][j % 3]} stroke="#fff" strokeWidth={2} />))}
            {/* cookies on the tray in rows of three, the front row resting on the dish, the back row above it: big, none covering another */}
            {f.inner === 'cookies' && Array.from({ length: f.per }, (_, j) => {
              const s = iw * 0.27, c3 = j % 3, row = Math.floor(j / 3);
              return <image key={j} href={ART('cookie')} x={cx + (1 - c3) * s * 1.08 - s / 2} y={y + ih * 0.7 - row * s * 1.04 - s} width={s} height={s} />;
            })}
            {f.inner === 'pencils' && Array.from({ length: f.per }, (_, j) => {
              const px = x + iw * 0.12 + j * iw * 0.068;
              return <g key={j}><rect x={px} y={y - ih * 0.18} width={iw * 0.05} height={ih * 0.45} fill={['#E0533D', '#2F7FD1', '#3BA55C', '#E2A93B', '#8E5BD1'][j % 5]} />
                <path d={`M${px} ${y - ih * 0.18} l${iw * 0.025} ${-ih * 0.08} l${iw * 0.025} ${ih * 0.08}z`} fill="#F1D3A2" /></g>;
            })}
            {open && f.totals !== false && !f.merged && (
              <motion.g {...pop}><T x={cx} y={cy + ih / 2 + 28} s={40} c={FC.tenText}>{AR((k + 1) * f.per)}</T></motion.g>)}
          </Tap>
        );
      })}
      {f.merged && <motion.g initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
        <T x={400} y={h - 70} s={84} c={FC.hunText}>{f.merged}</T></motion.g>}
      {f.eq != null && <Tap on={f.eqLit} name={f.eq || 'الجمع'} act={() => tap('eq')} ring={[60, eqY, 680, 84, 22]}>
        <rect x={60} y={eqY} width={680} height={84} rx={22} fill={FC.paper} stroke={FC.line} strokeWidth={3} />
        <Glow x={54} y={eqY - 6} w={692} h={96} r={26} on={f.eqLit} />
        <motion.g key={f.eq} {...pop}><T x={400} y={eqY + 42} s={52}>{f.eq}</T></motion.g></Tap>}
    </g>
  );
}

// ------------------------------------------------------------------ the bead abacus: hundreds, tens, ones (fixed colours)
// Ten beads or more on a rod: the first ten stand together under a bracket «١٠», the rest above them after a gap, so 13
// or 15 ones always fit on the rod and the ten to carry (or the ten borrowed) is seen as one group.
function Abacus({ f, tap }: { f: Extract<Fig, { k: 'abacus' }>; tap: (t: string) => void }) {
  const X = [250, 400, 550], base = 400, top = 104, bead = 26, gap = 16;
  const val = f.beads[0] * 100 + f.beads[1] * 10 + f.beads[2];
  return (
    <g>
      <rect x={150} y={base} width={500} height={22} rx={8} fill="#9A6A3A" />
      {f.number !== false && <g>
        {String(val).padStart(3, '0').split('').map((d, i) => (i === 0 && val < 100) || (i === 1 && val < 10) ? null
          : <T key={i + d} x={356 + i * 44} y={56} s={64} c={PLACE[i].t}>{AR(+d)}</T>)}
      </g>}
      {X.map((x, i) => {
        const key = (['h', 't', 'o'] as const)[i], canTap = f.tap?.includes(key), n = f.beads[i];
        const group = n >= 10;
        const b = Math.min(bead, (base - top - 8 - (group ? gap : 0)) / Math.max(n, 1));
        const cyOf = (j: number) => base - b / 2 - j * b - (group && j >= 10 ? gap : 0);
        return (
          <Tap key={i} on={canTap} name={'عمود ال' + PLACE[i].n} act={() => tap(key)} ring={[x - 60, top - 6, 120, base - top + 10]} data-rod={key}>
            <rect x={x - 60} y={top} width={120} height={base - top} fill="transparent" />
            <rect x={x - 4} y={top} width={8} height={base - top} rx={4} fill="#7A5A3A" />
            <Glow x={x - 52} y={top - 6} w={104} h={base - top + 12} on={canTap} />
            {Array.from({ length: n }, (_, j) => {
              // carry: the new ten flies in from the ones rod; borrow: the ten new ones come down from the tens rod
              const from = f.fly === 'carry' && i === 1 && j === n - 1 ? { cx: X[2], cy: top + 20 }
                : f.fly === 'borrow' && i === 2 && j >= n - 10 ? { cx: X[1], cy: top + 20 } : { cx: x, cy: top + 10 };
              return <motion.ellipse key={j} rx={44} ry={Math.max(4, b / 2 - 1)} fill={PLACE[i].c} stroke="#fff" strokeWidth={2}
                initial={{ cx: from.cx, cy: from.cy, opacity: 0 }} animate={{ cx: x, cy: cyOf(j), opacity: 1 }}
                transition={{ duration: f.fly ? 0.9 : 0.35, delay: f.fly === 'borrow' && i === 2 ? Math.max(0, j - (n - 10)) * 0.05 : 0, ease: [0.22, 1, 0.36, 1] }} />;
            })}
            {group && <motion.g {...pop}>
              <path d={`M${x + 52} ${cyOf(0) + b / 2} h10 V${cyOf(9) - b / 2} h-10`} fill="none" stroke={PLACE[i].t} strokeWidth={4} strokeLinejoin="round" />
              <T x={x + 92} y={(cyOf(0) + cyOf(9)) / 2} s={38} c={PLACE[i].t}>{AR(10)}</T></motion.g>}
            {f.bundle && i === 2 && n >= 10 && <motion.rect x={x - 54} y={cyOf(9) - b / 2 - 6} width={108} height={b * 10 + 12} rx={16} fill="none" stroke={FC.carry} strokeWidth={5}
              initial={{ opacity: 0 }} animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.1, repeat: Infinity }} />}
            <T x={x} y={base + 44} s={34} c={PLACE[i].t} w={700}>{PLACE[i].n}</T>
            {f.parts?.[i] && n > 0 && <motion.g {...pop}><T x={x} y={base + 86} s={40} c={PLACE[i].t}>{AR(n * [100, 10, 1][i])}</T></motion.g>}
          </Tap>
        );
      })}
    </g>
  );
}

// ------------------------------------------------------------------ column addition / subtraction (digits right-aligned)
// As on a teacher's board: the carried ١ is as big as the digits, in its own colour, and flies from the ones answer to the
// top of the tens; a borrow strikes the digit and writes its new value above it (the tens one less, the ones e.g. ١٥).
function Column({ f }: { f: Extract<Fig, { k: 'column' }> }) {
  const res = f.op === '+' ? f.a + f.b : f.a - f.b;
  const len = Math.max(String(f.a).length, String(f.b).length, String(res).length);
  const dx = 86, right = 400 + (len * dx) / 2 - dx / 2;
  const xs = (i: number) => right - i * dx;                      // i = place from the right (0 = ones)
  const digs = (n: number) => String(n).split('').reverse().map(Number);
  const A = digs(f.a), B = digs(f.b), R = digs(res);
  const Y = { mark: 66, a: 168, b: 268, line: 318, r: 390 };
  const carry: number[] = [];
  const newTop: (number | null)[] = A.map(() => null);           // subtraction: a top digit's value after borrowing
  if (f.op === '+') { let c = 0; for (let i = 0; i < len; i++) { const s = (A[i] ?? 0) + (B[i] ?? 0) + c; c = s >= 10 ? 1 : 0; if (c) carry.push(i + 1); } }
  else { let bw = 0; for (let i = 0; i < A.length; i++) { const nb = A[i] - bw - (B[i] ?? 0) < 0 ? 1 : 0, t = A[i] - bw + nb * 10; if (t !== A[i]) newTop[i] = t; bw = nb; } }
  const ans = !!f.answer && f.missing == null;
  const shown = ans ? R.length : f.shown;
  const marks = f.carry || f.borrow || f.hint || ans;
  // a borrow is written while working on the place that needs it (the lending place one step before its own turn)
  const borrowNow = (i: number) => f.hint || ans || f.shown >= Math.max(0, i - 1);
  return (
    <g>
      {Array.from({ length: len }, (_, i) => (
        <rect key={i} x={xs(i) - 38} y={20} width={76} height={430} rx={16} fill={['rgba(224,122,46,.08)', 'rgba(23,143,122,.08)', 'rgba(108,74,182,.08)'][i] ?? 'none'}
          stroke={f.focus === i ? FC.gold : 'none'} strokeWidth={4} />))}
      {A.map((d, i) => {
        const nt = f.op === '−' && marks && newTop[i] != null && borrowNow(i) ? newTop[i] : null;
        return <g key={'a' + i}>
          <T x={xs(i)} y={Y.a} s={76} c={nt != null ? FC.soft : PLACE[2 - i]?.t ?? FC.ink}>{AR(d)}</T>
          {nt != null && <motion.g {...pop}>
            <path d={`M${xs(i) - 30} ${Y.a + 28} L${xs(i) + 30} ${Y.a - 28}`} stroke={FC.carry} strokeWidth={6} strokeLinecap="round" />
            <T x={xs(i)} y={Y.mark} s={nt >= 10 ? 48 : 60} c={FC.carry}>{AR(nt)}</T></motion.g>}
        </g>;
      })}
      {B.map((d, i) => f.missing !== 'b' ? <T key={'b' + i} x={xs(i)} y={Y.b} s={76} c={PLACE[2 - i]?.t ?? FC.ink}>{AR(d)}</T>
        : f.answer ? <motion.g key={'b' + i} {...pop}><T x={xs(i)} y={Y.b} s={76} c={FC.right}>{AR(d)}</T></motion.g>
        : <rect key={'b' + i} x={xs(i) - 30} y={Y.b - 34} width={60} height={68} rx={10} fill="none" stroke={FC.gold} strokeWidth={4} strokeDasharray="8 6" />)}
      <T x={xs(len - 1) - 80} y={Y.b} s={70}>{f.op}</T>
      <rect x={xs(len - 1) - 110} y={Y.line} width={right - xs(len - 1) + 150} height={6} rx={3} fill={FC.ink} />
      {f.op === '+' && f.missing == null && marks && carry.filter(i => i < len && shown >= i).map(i => (
        <motion.g key={'c' + i} initial={{ x: xs(i - 1) - xs(i), y: Y.r - Y.mark, opacity: 0, scale: 0.7 }} animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
          <circle cx={xs(i)} cy={Y.mark} r={32} fill="rgba(194,24,91,.10)" />
          <T x={xs(i)} y={Y.mark} s={62} c={FC.carry}>{AR(1)}</T>
        </motion.g>))}
      {f.missing === 'b'
        ? R.map((d, i) => <T key={'r' + i} x={xs(i)} y={Y.r} s={76} c={PLACE[2 - i]?.t ?? FC.ink}>{AR(d)}</T>)
        : Array.from({ length: R.length }, (_, i) => i < shown
          ? <motion.g key={'r' + i} {...pop}><T x={xs(i)} y={Y.r} s={76} c={FC.right}>{AR(R[i])}</T></motion.g>
          : <rect key={'r' + i} x={xs(i) - 30} y={Y.r - 34} width={60} height={68} rx={10} fill="none" stroke={f.focus === i ? FC.gold : FC.line} strokeWidth={4} strokeDasharray={f.focus === i ? '0' : '8 6'} />)}
    </g>
  );
}

// ------------------------------------------------------------------ number line with equal hops (an animal lands on each)
function Line({ f, tap }: { f: Extract<Fig, { k: 'line' }>; tap: (t: string) => void }) {
  const x0 = 76, x1 = 740, y = 330, X = (v: number) => x0 + ((x1 - x0) * v) / f.max;
  const every = f.max <= 12 ? 1 : f.max <= 30 ? (f.step >= 3 ? f.step : 2) : f.step;
  const pos = f.done * f.step, r = RATIO[f.animal], ah = 96, aw = ah * r;
  const hgt = Math.min(140, (X(f.step) - X(0)) * 0.9);
  // numbers as big as the room between them allows (on a phone the line is drawn at less than half size)
  const ls = Math.max(30, Math.min(46, (X(every) - X(0)) * 0.6)), hs = Math.max(32, Math.min(44, (X(f.step) - X(0)) * 0.5));
  return (
    <Tap on={f.tap} name="القفزة التالية" act={() => tap('hop')} ring={[X(pos) - aw / 2 - 8, y - ah - 12, aw + 16, ah + 16]}>
      <rect x={20} y={60} width={760} height={380} fill="transparent" />
      <rect x={x0 - 10} y={y - 3} width={x1 - x0 + 20} height={6} rx={3} fill={FC.ink} />
      {Array.from({ length: f.max + 1 }, (_, v) => (
        <g key={v}>
          <rect x={X(v) - 1.5} y={y - (v % every === 0 ? 14 : 8)} width={3} height={v % every === 0 ? 28 : 16} fill={FC.ink} />
          {v % every === 0 && <T x={X(v)} y={y + 18 + ls * 0.6} s={ls} c={v > 0 && v % f.step === 0 && v <= pos ? FC.tenText : FC.soft}>{AR(v)}</T>}
        </g>))}
      {Array.from({ length: f.done }, (_, k) => {
        const a = X(k * f.step), b = X((k + 1) * f.step), m = (a + b) / 2;
        return <motion.path key={k} d={`M${a} ${y - 6} Q${m} ${y - hgt} ${b} ${y - 6}`} fill="none" stroke={FC.gold} strokeWidth={5} strokeLinecap="round"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }} />;
      })}
      {Array.from({ length: f.done }, (_, k) => <T key={'n' + k} x={(X(k * f.step) + X((k + 1) * f.step)) / 2} y={y - hgt / 2 - 30} s={hs} c={FC.oneText}>{AR(f.step)}</T>)}
      <motion.image href={ART(f.animal)} width={aw} height={ah} animate={{ x: X(pos) - aw / 2, y: y - ah - 4 }} initial={false} transition={{ duration: 0.45, ease: 'easeOut' }} />
      {f.tap && <Glow x={X(pos) - aw / 2 - 8} y={y - ah - 12} w={aw + 16} h={ah + 16} on />}
      {f.label && f.done === f.hops && <motion.g {...pop}><T x={400} y={434} s={46} c={FC.hunText}>{f.label}</T></motion.g>}
    </Tap>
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
          <T x={x0 - (c + 0.5) * s} y={30 + (r + 0.5) * s} s={s * 0.44} c={on ? '#fff' : FC.soft}>{AR(v)}</T>
        </g>;
      })}
    </g>
  );
}

// ------------------------------------------------------------------ a times table, some products hidden
// The rows read «n × k» as the book's questions of each table do («٣ × ٧ = □» in جدول ٣); a row turned round for division
// reads «p ÷ n = k» (د15, د16: «٤ × ٥ = ٢٠ … ٢٠ ÷ ٤ = ٥»).
function Table({ f, h, tap }: { f: Extract<Fig, { k: 'table' }>; h: number; tap: (t: string) => void }) {
  const one = h > H;     // tall: one column of ten rows
  return (
    <g>
      {f.rows.map((p, i) => {
        const col = one ? 0 : i < 5 ? 0 : 1, r = one ? i : i % 5, x = one ? 400 : col === 0 ? 590 : 210, y = one ? 56 + r * 94 : 60 + r * 86;
        const k = one ? 1.45 : 1, rh = one ? 86 : 80, s = one ? 52 : 48;   // two columns: still big enough to read on a phone
        const canTap = f.tap === i;
        if (f.flip === i) return <g key={i}>
          <rect x={x - 170 * k} y={y - rh / 2} width={340 * k} height={rh} rx={16} fill="rgba(255,194,74,.22)" stroke={FC.gold} strokeWidth={5} />
          <motion.g {...pop}><T x={x} y={y} s={s} c={FC.hunText}>{`${AR(p ?? 0)} ÷ ${AR(f.n)} = ${AR(i + 1)}`}</T></motion.g></g>;
        return <Tap key={i} on={canTap} name={`${AR(f.n)} × ${AR(i + 1)}`} act={() => tap('r' + i)} ring={[x - 170 * k, y - rh / 2, 340 * k, rh, 16]}>
          <rect x={x - 170 * k} y={y - rh / 2} width={340 * k} height={rh} rx={16} fill={FC.paper} stroke={f.focus === i ? FC.gold : FC.line} strokeWidth={f.focus === i ? 5 : 2} />
          <Glow x={x - 170 * k - 6} y={y - rh / 2 - 6} w={340 * k + 12} h={rh + 12} on={canTap} />
          <T x={x + 60 * k} y={y} s={s}>{`${AR(f.n)} × ${AR(i + 1)} =`}</T>
          {p == null ? <rect x={x - 140 * k} y={y - 30} width={84 * k} height={60} rx={10} fill="none" stroke={f.focus === i ? FC.gold : FC.line} strokeWidth={4} strokeDasharray="8 6" />
            : <motion.g key={'v' + i + p} {...pop}><T x={x - 98 * k} y={y} s={one ? 55 : 50} c={FC.tenText}>{AR(p)}</T></motion.g>}
        </Tap>;
      })}
    </g>
  );
}

// ------------------------------------------------------------------ comparing two numbers place by place
// The first number of the question («٥١٩ □ ٥١٤») stands on the right, as in the book's right-to-left line; the sign is a
// drawn path whose mouth faces the bigger number as it stands on the screen: the same shape as on the answer card.
function Compare({ f, tap }: { f: Extract<Fig, { k: 'compare' }>; tap: (t: string) => void }) {
  const lit = f.lit ?? (f.hint || f.answer ? f.cue : undefined);
  const num = (s: string, cx: number) => {
    const d = s.split(''), w = 62;
    return d.map((ch, i) => {
      const place = 3 - d.length + i;
      return <g key={i}>
        {lit === place && <motion.rect x={cx + (i - (d.length - 1) / 2) * w - 32} y={180} width={64} height={112} rx={12} fill="rgba(255,194,74,.28)" {...pop} />}
        <T x={cx + (i - (d.length - 1) / 2) * w} y={236} s={88} c={PLACE[place]?.t ?? FC.ink}>{ch}</T>
      </g>;
    });
  };
  const sign = f.sign ?? f.answer ?? null;
  return (
    <Tap on={f.tap} name="المربّع بين العددين" act={() => tap('sign')} ring={[350, 186, 100, 100, 20]}>
      {num(f.b, 185)}{num(f.a, 615)}
      <rect x={350} y={186} width={100} height={100} rx={20} fill={FC.paper} stroke={f.tap ? FC.gold : FC.line} strokeWidth={4} strokeDasharray={isSign(sign) ? '0' : '9 7'} />
      {isSign(sign) && <motion.g key={sign} {...pop}><SignPath sign={sign} x={400} y={236} size={66} /></motion.g>}
      {lit != null && PLACE[lit] && <T x={400} y={350} s={34} c={PLACE[lit].t}>{`نقارن ${['المئات', 'العشرات', 'الآحاد'][lit]}`}</T>}
    </Tap>
  );
}

// ------------------------------------------------------------------ rows of dots (a × b: a rows, b in each row)
function ArrayFig({ f, tap, h = H }: { f: Extract<Fig, { k: 'array' }>; tap: (t: string) => void; h?: number }) {
  // on a tall phone stage the rows use the whole height, so each dot or picture is big enough for a child to count
  const tallSt = h > H, room = tallSt ? h - 290 : 310, cy = tallSt ? (h - 120) / 2 : 220, ly = tallSt ? h - 80 : 430, cap = tallSt ? 130 : 96;
  const covered = f.cover && !f.hint && !f.answer ? f.cover : null;
  // two arrays of the same things side by side keep one dot size, so neither looks like more
  const fit = (a: { rows: number; cols: number }, w: number) => Math.min(f.img ? cap + 4 : cap, w / Math.max(a.cols, 1), room / Math.max(a.rows, 1));
  const one = (a: { rows: number; cols: number; label?: string }, cx: number, w: number, key: string) => {
    // pictures (coins, trees) as big as the room allows
    const s = Math.min(fit(a, w), f.second ? Math.min(fit(f, 320), fit(f.second, 320)) : Infinity), x0 = cx + ((a.cols - 1) * s) / 2, y0 = cy - ((a.rows - 1) * s) / 2;
    if (covered) {
      // each row a band with how many it holds («a groups of b»), or «؟» where that is the question
      // more than six bands stand in two columns (the first on the right) so each band and its number stay big
      const rows = covered === 'rows' ? 1 : a.rows, two = covered !== 'rows' && rows > 6, rpc = two ? Math.ceil(rows / 2) : rows;
      const bs = covered === 'rows' ? 70 : Math.min(tallSt ? 90 : 64, (room + 20) / rpc), colW = two ? w / 2 : w;
      const bh = Math.min(bs * 0.82, 56), bw = Math.min(Math.max(a.cols * s, 170), colW - 16), yy = covered === 'rows' ? cy - 70 : cy - ((rpc - 1) * bs) / 2;
      return <g key={key}>
        {Array.from({ length: rows }, (_, r) => {
          const bx = two ? cx + (r < rpc ? colW / 2 : -colW / 2) : cx, by = yy + (r % rpc) * bs;
          return <motion.g key={r} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: r * 0.06 }}>
            <rect x={bx - bw / 2} y={by - bh / 2} width={bw} height={bh} rx={bh / 2} fill="rgba(224,122,46,.16)" stroke={FC.dot} strokeWidth={3} />
            <T x={bx} y={by} s={Math.min(bh * 0.75, 46)} c={FC.oneText}>{covered === 'ask' ? '؟' : AR(a.cols)}</T>
          </motion.g>; })}
        {covered === 'rows' && <g>
          <rect x={cx - bw / 2} y={cy - 20} width={bw} height={150} rx={26} fill="none" stroke={FC.dot} strokeWidth={3} strokeDasharray="10 8" />
          <T x={cx} y={cy + 55} s={64} c={FC.oneText}>؟</T></g>}
        {a.label && <T x={cx} y={ly} s={44}>{a.label}</T>}
      </g>;
    }
    return <g key={key}>
      {Array.from({ length: a.rows * a.cols }, (_, i) => {
        const r = Math.floor(i / a.cols), c = i % a.cols;
        if (f.img) { const iw = s * 0.9, ih = iw / RATIO[f.img], m = Math.max(iw, ih) / (s * 0.9);
          return <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.015 }}>
            <Thing img={f.img} x={x0 - c * s - iw / m / 2} y={y0 + r * s - ih / m / 2} w={iw / m} h={ih / m} /></motion.g>; }
        return <motion.circle key={i} cx={x0 - c * s} cy={y0 + r * s} r={s * 0.36} fill={FC.dot} stroke="#fff" strokeWidth={2}
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.015 }} />;
      })}
      {a.label && <T x={cx} y={ly} s={f.second ? 46 : 54}>{a.label}</T>}
    </g>;
  };
  return <Tap on={f.tap} name="صفوف النقاط" act={() => tap('array')} ring={[30, 40, 740, h - 60, 30]}>
    <rect x={0} y={0} width={800} height={h} fill="transparent" />
    {f.second ? <>{one(f, 590, 320, 'a')}{one(f.second, 210, 320, 'b')}</> : one(f, 400, 640, 'a')}
    {f.tap && <Glow x={30} y={40} w={740} h={h - 60} r={30} on />}
  </Tap>;
}

// ------------------------------------------------------------------ a sequence with one missing item
function Seq({ f }: { f: Extract<Fig, { k: 'seq' }> }) {
  const n = f.items.length, w = Math.min(160, 720 / n);
  return <g>{f.items.map((it, i) => {
    const x = 400 + ((n - 1) / 2 - i) * w, blank = i === f.blank;
    return <g key={i}>
      <rect x={x - w / 2 + 8} y={170} width={w - 16} height={120} rx={20} fill={blank ? 'none' : FC.paper} stroke={blank ? FC.gold : FC.line} strokeWidth={4} strokeDasharray={blank && !f.answer ? '10 8' : '0'} />
      <T x={x} y={232} s={it.length > 3 ? 44 : 60} c={blank ? FC.right : FC.ink}>{blank ? (f.answer ?? '؟') : it}</T>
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
    <T x={690} y={444} s={34} c={FC.soft}>الأصغر</T><T x={110} y={444} s={34} c={FC.soft}>الأكبر</T>
  </g>;
}

function Place({ f }: { f: Extract<Fig, { k: 'place' }> }) {
  return <g>
    {f.number && <T x={400} y={70} s={80}>{f.number}</T>}
    {PLACE.map((p, i) => {
      const x = 250 + i * 150, d = f.digits[i];
      return <g key={i}>
        <rect x={x - 62} y={150} width={124} height={190} rx={20} fill={FC.paper} stroke={f.focus === i ? FC.gold : p.c} strokeWidth={f.focus === i ? 6 : 3} />
        <T x={x} y={190} s={32} c={p.t} w={700}>{p.n}</T>
        {d ? <motion.g key={d} {...pop}><T x={x} y={270} s={d.length > 2 ? 60 : 84} c={p.t}>{d}</T></motion.g>
          : <rect x={x - 32} y={234} width={64} height={72} rx={12} fill="none" stroke={FC.line} strokeWidth={4} strokeDasharray="8 6" />}
      </g>;
    })}
  </g>;
}

// ------------------------------------------------------------------ sharing out equally (÷): a pile above, the holders below
// More than 30 things are too many to draw one by one: the pile is then one big thing with its number.
function Share({ f, tap, h }: { f: Extract<Fig, { k: 'share' }>; tap: (t: string) => void; h: number }) {
  const per = f.per ?? 1, G = f.mode === 'deal' ? f.groups : Math.ceil(f.total / per);
  // the hint starts the sharing (one to each holder, or the first group) and leaves the rest to her: it never shows the answer
  const mv = f.answer ? f.total : Math.min(f.total, Math.max(Math.min(f.moved, f.total), f.hint ? (f.mode === 'deal' ? G : per) : 0)), left = f.total - mv;
  const counts = Array.from({ length: G }, (_, i) => f.mode === 'deal' ? Math.floor(mv / G) + (i < mv % G ? 1 : 0) : Math.max(0, Math.min(per, mv - i * per)));
  const r = RATIO[f.item], many = f.total > 30;
  const pTop = 24, pH = h * 0.34, pW = f.mode === 'take' ? 560 : 700, pX = 50;
  let pc = 1, ps = 0;
  for (let c = 1; c <= Math.max(1, left); c++) { const s = Math.min(pW / c, pH / Math.ceil(left / c)); if (s > ps) { ps = s; pc = c; } }
  ps = Math.min(ps, 78);
  const pr = Math.ceil(left / pc), px0 = pX + pW / 2 + ((pc - 1) * ps) / 2, py0 = pTop + pH / 2 - ((pr - 1) * ps) / 2;
  const item = (x: number, y: number, s: number, key: string) => {
    const w = r >= 1 ? s * 0.86 : s * 0.86 * r, hh = r >= 1 ? (s * 0.86) / r : s * 0.86;
    return <motion.g key={key} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}><Thing img={f.item} x={x - w / 2} y={y - hh / 2} w={w} h={hh} /></motion.g>;
  };
  const top2 = pTop + pH + 34, bottom = h - 20;
  const cols = h > H ? Math.min(G, G === 4 ? 2 : 3) : Math.min(G, 6), rows = Math.ceil(G / cols);
  const cw = 760 / cols, chh = (bottom - top2) / rows;
  const maxPer = Math.max(1, Math.ceil(f.total / G)), gc = Math.ceil(Math.sqrt(maxPer)), gr = Math.ceil(maxPer / gc);
  const hr = f.holder ? RATIO[f.holder] : 1;
  const hold = f.holder ? Math.min(cw * 0.78, chh * 0.38 * hr) : 0, holdH = f.holder ? hold / hr : 0;
  const is = Math.min((cw * 0.8) / gc, (chh - holdH * 0.5 - 50) / gr, 62);
  const bh = pH * 0.9, bw = Math.min(bh * r, 260);
  return (
    <g>
      <Tap on={f.tap} name="الكومة: نوزّع منها" act={() => tap('pile')} ring={[pX - 10, pTop - 10, pW + 20, pH + 20, 22]}>
        <rect x={pX - 10} y={pTop - 10} width={pW + 20} height={pH + 20} rx={22} fill={left ? 'rgba(176,122,69,.08)' : 'transparent'} />
        <Glow x={pX - 14} y={pTop - 14} w={pW + 28} h={pH + 28} r={24} on={f.tap} />
        {many ? left > 0 && <g>
            <Thing img={f.item} x={420} y={pTop + (pH - bw / r) / 2} w={bw} h={bw / r} />
            <T x={330} y={pTop + pH / 2} s={88} c={FC.hunText}>{AR(left)}</T></g>
          : Array.from({ length: left }, (_, i) => item(px0 - (i % pc) * ps, py0 + Math.floor(i / pc) * ps, ps, 'p' + i))}
        {f.mode === 'take' && left > 0 && !many && <T x={705} y={pTop + pH / 2} s={72} c={FC.hunText}>{AR(left)}</T>}
        {!left && f.label && <motion.g {...pop}><T x={400} y={pTop + pH / 2} s={f.label.length > 14 ? 46 : 58} c={FC.hunText}>{f.label}</T></motion.g>}
      </Tap>
      {counts.map((n, i) => {
        const c = i % cols, rr = Math.floor(i / cols), cx = 780 - cw * (c + 0.5), y1 = top2 + chh * rr, y2 = y1 + chh - 40;
        const shown = f.mode === 'deal' || n > 0;
        return <g key={i}>
          {!f.holder && <rect x={cx - cw * 0.44} y={y1 + 4} width={cw * 0.88} height={chh - 48} rx={18} fill={shown ? 'rgba(176,122,69,.12)' : 'none'} stroke={shown ? 'none' : FC.line} strokeWidth={3} strokeDasharray="8 6" />}
          {f.holder && shown && <Thing img={f.holder} x={cx - hold / 2} y={y2 - holdH} w={hold} h={holdH} />}
          {/* on a holder the things sit in rows on top of it (filled from the bottom); without one they fill the middle of the place */}
          {Array.from({ length: n }, (_, j) => item(cx + ((gc - 1) / 2 - (j % gc)) * is,
            f.holder ? y2 - holdH * 0.55 - is * 0.35 - Math.floor(j / gc) * is * 0.82 : (y1 + y2) / 2 - 22 - ((gr - 1) * is) / 2 + Math.floor(j / gc) * is, is, 'h' + i + '-' + j))}
          {n > 0 && !(f.quiet && !f.answer && !f.label) && <T x={cx} y={y2 + 20} s={36} c={FC.tenText}>{AR(n)}</T>}
        </g>;
      })}
    </g>
  );
}

// ------------------------------------------------------------------ the big multiplication grid: a touched cell lights its row and column
function Grid({ f, tap, h }: { f: Extract<Fig, { k: 'grid' }>; tap: (t: string) => void; h: number }) {
  const tall = h > H, NV = tall ? f.cols : f.rows, NH = tall ? f.rows : f.cols;
  const w = 760 / (NH + 1), hg = (h - 40) / (NV + 1), s = Math.min(w, hg) * 0.48;
  const last = f.cells?.[f.cells.length - 1];
  const pos = (r: number, c: number) => { const vy = tall ? c : r, hx = tall ? r : c; return [780 - w * (hx + 1.5), 20 + hg * (vy + 1.5)]; };
  return (
    <g>
      {Array.from({ length: f.rows }, (_, r) => { const [, y] = pos(r, 0), [x] = pos(r, 0); const lit = last?.[0] === r;
        return tall ? <g key={'r' + r}><rect x={x - w / 2 + 3} y={23} width={w - 6} height={hg - 6} rx={10} fill={lit ? FC.gold : 'rgba(108,74,182,.12)'} /><T x={x} y={20 + hg / 2} s={s} c={lit ? '#fff' : FC.hunText}>{AR(r + 1)}</T></g>
          : <g key={'r' + r}><rect x={780 - w + 3} y={y - hg / 2 + 3} width={w - 6} height={hg - 6} rx={10} fill={lit ? FC.gold : 'rgba(108,74,182,.12)'} /><T x={780 - w / 2} y={y} s={s} c={lit ? '#fff' : FC.hunText}>{AR(r + 1)}</T></g>; })}
      {Array.from({ length: f.cols }, (_, c) => { const [x, y] = pos(0, c); const lit = last?.[1] === c;
        return tall ? <g key={'c' + c}><rect x={780 - w + 3} y={y - hg / 2 + 3} width={w - 6} height={hg - 6} rx={10} fill={lit ? FC.gold : 'rgba(23,143,122,.12)'} /><T x={780 - w / 2} y={y} s={s} c={lit ? '#fff' : FC.tenText}>{AR(c + 1)}</T></g>
          : <g key={'c' + c}><rect x={x - w / 2 + 3} y={23} width={w - 6} height={hg - 6} rx={10} fill={lit ? FC.gold : 'rgba(23,143,122,.12)'} /><T x={x} y={20 + hg / 2} s={s} c={lit ? '#fff' : FC.tenText}>{AR(c + 1)}</T></g>; })}
      <T x={780 - w / 2} y={20 + hg / 2} s={s} c={FC.soft}>×</T>
      {Array.from({ length: f.rows * f.cols }, (_, i) => {
        const r = Math.floor(i / f.cols), c = i % f.cols, [x, y] = pos(r, c);
        const shown = f.cells?.some(([a, b]) => a === r && b === c), canTap = f.tap?.[0] === r && f.tap?.[1] === c;
        const band = last && (last[0] === r || last[1] === c);
        return <Tap key={i} on={canTap} name={`الخانة ${AR(r + 1)} × ${AR(c + 1)}`} act={() => tap('cell')} ring={[x - w / 2, y - hg / 2, w, hg, 12]}>
          <rect x={x - w / 2 + 3} y={y - hg / 2 + 3} width={w - 6} height={hg - 6} rx={10} fill={shown ? 'rgba(255,194,74,.35)' : band ? 'rgba(255,194,74,.12)' : FC.paper} stroke={FC.line} strokeWidth={1.5} />
          <Glow x={x - w / 2} y={y - hg / 2} w={w} h={hg} r={12} on={canTap} />
          {shown && <motion.g {...pop}><T x={x} y={y} s={s} c={FC.ink}>{AR((r + 1) * (c + 1))}</T></motion.g>}
        </Tap>;
      })}
    </g>
  );
}

// ------------------------------------------------------------------ measuring a cloth with the metre stick, one metre at a time
// The stick is named «متر» only once it lies on the cloth: before that the picture must not answer «بأيّ وحدة؟».
function Measure({ f, tap }: { f: Extract<Fig, { k: 'measure' }>; tap: (t: string) => void }) {
  const x0 = 60, x1 = 740, u = (x1 - x0) / f.units, X = (k: number) => x1 - k * u;      // measured from the right (reading order)
  const word = (n: number) => (n === 1 ? 'متر واحد' : n === 2 ? 'متران' : `${AR(n)} أمتار`);
  return (
    <Tap on={f.tap} name="نضع عصا القياس على القماش" act={() => tap('hop')} ring={[X(f.done + 1), 92, u, 76, 14]}>
      <rect x={20} y={80} width={760} height={330} fill="transparent" />
      <image href={ART('cloth')} x={x0} y={170} width={x1 - x0} height={110} preserveAspectRatio="xMidYMid slice" />
      {Array.from({ length: f.units + 1 }, (_, k) => <g key={k}>
        <rect x={X(k) - 2} y={290} width={4} height={k <= f.done ? 30 : 16} fill={FC.ink} />
        {k <= f.done && k > 0 && <T x={X(k)} y={350} s={36} c={FC.tenText}>{AR(k)}</T>}
      </g>)}
      {Array.from({ length: Math.min(f.done + (f.done < f.units ? 1 : 0), f.units) }, (_, k) => (
        <motion.g key={k} initial={{ opacity: 0, x: 40 }} animate={{ opacity: k < f.done ? 0.55 : 1, x: 0 }} transition={{ duration: 0.4 }}>
          <rect x={X(k + 1) + 4} y={130} width={u - 8} height={30} rx={6} fill="#F2C94C" stroke="#B9902A" strokeWidth={2} />
          {Array.from({ length: 9 }, (_, j) => <rect key={j} x={X(k + 1) + 4 + ((u - 8) * (j + 1)) / 10 - 1} y={130} width={2} height={12} fill="#8A6A1A" />)}
          {k < f.done && <T x={X(k) - u / 2} y={104} s={34} c="#8A6A1A">متر</T>}
        </motion.g>))}
      {f.tap && f.done < f.units && <Glow x={X(f.done + 1)} y={92} w={u} h={76} on />}
      {f.done > 0 && <motion.g key={f.done} {...pop}><T x={400} y={400} s={46} c={FC.hunText}>{word(f.done)}</T></motion.g>}
    </Tap>
  );
}

// ------------------------------------------------------------------ one unit split into ten smaller ones (metre -> decimetres)
// With the hint the parts appear, to count; their numbers and «= ١٠ …» only in the discovery or with the answer.
function Split({ f, tap }: { f: Extract<Fig, { k: 'split' }>; tap: (t: string) => void }) {
  const x0 = 60, x1 = 740, w = (x1 - x0) / f.n, told = f.shown || !!f.answer, cut = told || f.hint;
  return (
    <Tap on={f.tap} name="نقسم الشريط" act={() => tap('split')} ring={[x0, 180, x1 - x0, 90, 12]}>
      <T x={400} y={110} s={48} c={FC.hunText}>{`١ ${f.whole}`}</T>
      {!cut && <rect x={x0} y={180} width={x1 - x0} height={90} rx={12} fill="#F2C94C" stroke="#B9902A" strokeWidth={3} />}
      {cut && Array.from({ length: f.n }, (_, i) => (
        <motion.g key={i} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
          <rect x={x1 - (i + 1) * w + 2} y={180} width={w - 4} height={90} rx={8} fill={i % 2 ? '#F2C94C' : '#E9B53A'} stroke="#B9902A" strokeWidth={2} />
          {told && <T x={x1 - (i + 0.5) * w} y={225} s={34} c="#6B4E0E">{AR(i + 1)}</T>}
        </motion.g>))}
      <Glow x={x0 - 8} y={172} w={x1 - x0 + 16} h={106} on={f.tap} />
      {told && <motion.g {...pop} transition={{ delay: 0.7 }}><T x={400} y={345} s={48} c={FC.tenText}>{`= ${AR(f.n)} ${f.part}`}</T></motion.g>}
    </Tap>
  );
}

// ------------------------------------------------------------------ scales: a weighing scale with a reading, or a two-pan balance
function Scale({ f, tap }: { f: Extract<Fig, { k: 'scale' }>; tap: (t: string) => void }) {
  if (f.pans) {
    const [a, b] = f.pans, tilt = (a ? 1 : 0) - (b ? 1 : 0), th = (tilt * 12 * Math.PI) / 180, cx = 400, cy = 150, L = 200;
    const end = (side: 1 | -1) => [cx + side * L * Math.cos(th), cy + side * L * Math.sin(th)];      // the loaded pan goes down
    const pan = (side: 1 | -1, label: string | null, i: number) => {
      const [x, y] = end(side), py = y + 150;
      const canTap = f.tap && !label;
      return <Tap key={i} on={canTap} name="الكفّة الفارغة" act={() => tap('pan')} ring={[x - 150, py - 110, 300, 190, 22]} animate={{ x: 0 }}>
        <line x1={x} y1={y} x2={x - 90} y2={py} stroke={FC.soft} strokeWidth={3} /><line x1={x} y1={y} x2={x + 90} y2={py} stroke={FC.soft} strokeWidth={3} />
        <path d={`M${x - 110} ${py} Q${x} ${py + 50} ${x + 110} ${py}Z`} fill="#C9A56A" stroke="#8C6A3A" strokeWidth={3} />
        {label && <motion.g {...pop}><rect x={x - (label.length > 10 ? 125 : 100)} y={py - 74} width={label.length > 10 ? 250 : 200} height={70} rx={12} fill="#6C6F78" /><T x={x} y={py - 39} s={label.length > 10 ? 30 : label.length > 8 ? 32 : 36} c="#fff">{label}</T></motion.g>}
        <Glow x={x - 150} y={py - 110} w={300} h={190} on={canTap} />
      </Tap>;
    };
    const [lx, ly] = end(-1), [rx, ry] = end(1);
    return <g>
      <rect x={cx - 8} y={cy} width={16} height={270} fill="#8C6A3A" /><rect x={cx - 110} y={cy + 262} width={220} height={22} rx={8} fill="#8C6A3A" />
      <motion.line x1={lx} y1={ly} x2={rx} y2={ry} stroke="#8C6A3A" strokeWidth={12} strokeLinecap="round" initial={false} animate={{ x1: lx, y1: ly, x2: rx, y2: ry }} />
      <circle cx={cx} cy={cy} r={14} fill={FC.gold} />
      {pan(1, a, 0)}{pan(-1, b, 1)}
      {a && b && <motion.g {...pop}><circle cx={400} cy={78} r={38} fill="#fff" stroke={FC.ten} strokeWidth={4} /><T x={400} y={78} s={54} c={FC.tenText}>=</T></motion.g>}
    </g>;
  }
  const obj = f.obj, r = obj ? RATIO[obj] : 1, ow = obj === 'ring' ? 150 : 200, oh = ow / r;
  return (
    <g>
      <rect x={210} y={300} width={380} height={130} rx={22} fill="#E8E2D6" stroke="#A59A86" strokeWidth={3} />
      <rect x={180} y={282} width={440} height={22} rx={10} fill="#C9C1B1" stroke="#A59A86" strokeWidth={3} />
      <rect x={290} y={330} width={220} height={74} rx={12} fill="#24382B" />
      <T x={400} y={367} s={f.reading && f.reading.length > 6 ? 32 : 40} c="#9BF0B0">{f.reading ?? AR(0)}</T>
      {obj && <Tap on={f.tap} name={`نضع ${nm(obj)} على الميزان`} act={() => tap('obj')} ring={[0, 0, ow, oh, 16]}
        initial={false} animate={f.on ? { x: 400 - ow / 2, y: 280 - oh } : { x: 520 - ow / 2, y: 130 - oh / 2 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
        <image href={ART(obj)} width={ow} height={oh} />
        <Glow x={-10} y={-10} w={ow + 20} h={oh + 20} on={f.tap} />
      </Tap>}
    </g>
  );
}

// ------------------------------------------------------------------ the clock through a whole day: the sky turns from day to night
function Clock({ f, tap }: { f: Extract<Fig, { k: 'clock' }>; tap: (t: string) => void }) {
  const t = (6 + f.hours) % 24, day = t >= 6 && t < 18, cx = 400, cy = 220, R = 160;
  const ang = 180 + f.hours * 30;      // the hour hand turns on (6 in the morning = 180°), never back
  return (
    <Tap on={f.tap} name="نحرّك عقرب الساعة" act={() => tap('clock')} ring={[cx - R - 10, cy - R - 10, 2 * R + 20, 2 * R + 20, R]}>
      <motion.rect x={150} y={10} width={500} height={470} rx={34} initial={false} animate={{ fill: day ? '#DCEEFF' : '#2C3360' }} transition={{ duration: 0.8 }} />
      {day ? <circle cx={590} cy={60} r={30} fill="#FFC24A" /> : <g><circle cx={590} cy={60} r={28} fill="#F4F1DE" /><circle cx={603} cy={52} r={24} fill="#2C3360" /></g>}
      <circle cx={cx} cy={cy} r={R} fill="#FFFDF8" stroke={FC.ink} strokeWidth={8} />
      {Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) / 12) * Math.PI * 2; return <T key={i} x={cx + Math.sin(a) * (R - 34)} y={cy - Math.cos(a) * (R - 34)} s={34}>{AR(i + 1)}</T>; })}
      <line x1={cx} y1={cy} x2={cx} y2={cy - R + 40} stroke={FC.soft} strokeWidth={6} strokeLinecap="round" />
      {/* the hour hand: its box is the hand itself, turned about its foot (the centre) */}
      <motion.g style={{ originX: 0.5, originY: 1 }} initial={false} animate={{ rotate: ang }} transition={{ duration: 0.8 }}>
        <line x1={cx} y1={cy} x2={cx} y2={cy - R + 70} stroke={FC.ink} strokeWidth={12} strokeLinecap="round" /></motion.g>
      <circle cx={cx} cy={cy} r={12} fill={FC.ink} />
      {f.tap && <Glow x={cx - R - 10} y={cy - R - 10} w={2 * R + 20} h={2 * R + 20} r={R} on />}
      {f.hours > 0 && <motion.g key={f.hours} {...pop}><T x={400} y={432} s={50} c={day ? FC.hunText : '#FFE7A8'}>{`${AR(f.hours)} ${f.hours <= 10 ? 'ساعات' : 'ساعة'}`}</T></motion.g>}
    </Tap>
  );
}

// ------------------------------------------------------------------ a strip of named cards (days, months) read from the right
function Strip({ f, tap, h }: { f: Extract<Fig, { k: 'strip' }>; tap: (t: string) => void; h: number }) {
  const n = f.items.length, cols = n <= 4 ? n : n === 7 ? (h > H ? 2 : 4) : h > H ? 3 : 4, rows = Math.ceil(n / cols);
  const room = f.label ? 90 : 0;      // the closing line («٧ أيام») under the cards
  const w = 760 / cols, hg = Math.min(h > H ? 150 : 120, (h - 40 - room) / rows), y0 = (h - room) / 2 - (rows * hg) / 2;
  return <g>{f.items.map((it, i) => {
    const c = i % cols, r = Math.floor(i / cols), x = 780 - w * (c + 0.5), y = y0 + hg * (r + 0.5);
    const lit = f.lit?.includes(i), canTap = f.tap === i, badge = f.num && lit;
    const bx = x + w / 2 - 34, by = y - hg / 2 + 34;
    return <Tap key={i} on={canTap} name={it ?? 'بطاقة'} act={() => tap('s' + i)} ring={[x - w / 2 + 8, y - hg / 2 + 8, w - 16, hg - 16, 18]}>
      <rect x={x - w / 2 + 8} y={y - hg / 2 + 8} width={w - 16} height={hg - 16} rx={18} fill={lit ? 'rgba(255,194,74,.38)' : it ? FC.paper : 'none'}
        stroke={f.focus === i ? FC.gold : FC.line} strokeWidth={f.focus === i ? 6 : 3} strokeDasharray={it ? '0' : '9 7'} />
      <Glow x={x - w / 2 + 2} y={y - hg / 2 + 2} w={w - 4} h={hg - 4} on={canTap} />
      {it && <motion.g key={it} {...pop}><T x={x} y={y + (badge ? 20 : 0)} s={Math.min(badge ? 38 : 44, ((w - 30) / Math.max(4, it.length)) * 1.75)} c={lit ? FC.hunText : FC.ink}>{it}</T></motion.g>}
      {/* the count of the card in a round badge big enough to read (١، ٢ … ٧) */}
      {badge && <motion.g {...pop}><circle cx={bx} cy={by} r={23} fill={FC.ten} /><T x={bx} y={by + 1} s={34} c="#fff">{AR(i + 1)}</T></motion.g>}
    </Tap>;
  })}
    {f.label && <motion.g {...pop}><T x={400} y={h - room / 2 - 8} s={60} c={FC.hunText}>{f.label}</T></motion.g>}
  </g>;
}

// ------------------------------------------------------------------ lines and shapes (straight, curved, open, closed, polygons)
const polyPts = (n: number, R = 0.85) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (n % 2 ? 0 : Math.PI / n) + (i / n) * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R]; });
export const shapeD = (k: Shape): string => {
  switch (k) {
    case 'straight': return 'M-0.9 0 L0.9 0';
    case 'slant': return 'M-0.8 0.55 L0.8 -0.55';
    case 'wave': return 'M-0.9 0.1 C-0.6 -0.7 -0.3 -0.7 0 0 S0.6 0.7 0.9 -0.1';
    case 'arc': return 'M-0.85 0.45 Q0 -0.95 0.85 0.45';
    case 'scurve': return 'M-0.8 -0.6 C0.1 -0.9 -0.1 0.9 0.8 0.6';
    case 'open': return 'M0.55 -0.6 C-0.95 -1 -0.95 1 0.55 0.6';
    case 'circle': return 'M-0.78 0 A0.78 0.78 0 1 0 0.78 0 A0.78 0.78 0 1 0 -0.78 0Z';
    case 'blob': return 'M0 -0.75 C0.7 -0.85 0.95 -0.1 0.6 0.35 C0.3 0.8 -0.5 0.85 -0.75 0.3 C-0.95 -0.2 -0.6 -0.65 0 -0.75Z';
    case 'rect': return 'M-0.9 -0.5 H0.9 V0.5 H-0.9Z';
    default: { const p = polyPts(+k.slice(1)); return 'M' + p.map(q => q.map(v => v.toFixed(3)).join(' ')).join(' L') + 'Z'; }
  }
};
/** what a line or shape looks like, for screen readers (never its class: that is what the child decides) */
const SHAPE_LOOK: Record<Shape, string> = { straight: 'خطّ أفقي', slant: 'خطّ مائل', wave: 'خطّ يتموّج', arc: 'قوس', scurve: 'خطّ يلتوي مرّتين',
  open: 'خطّ يلتفّ وطرفاه بعيدان', circle: 'خطّ يدور حتى يلتقي طرفاه', blob: 'خطّ يلتفّ حتى يلتقي طرفاه', rect: 'شكل له ٤ أضلاع',
  p3: 'شكل له ٣ أضلاع', p4: 'شكل له ٤ أضلاع', p5: 'شكل له ٥ أضلاع', p6: 'شكل له ٦ أضلاع', p7: 'شكل له ٧ أضلاع' };
const LIT: Record<string, string> = { b: '#2F7FD1', o: '#E07A2E', g: FC.gold, f: '#E07A2E' };
function Shapes({ f, tap }: { f: Extract<Fig, { k: 'shapes' }>; tap: (t: string) => void }) {
  const n = f.items.length, cols = n <= 4 ? n : 3, rows = Math.ceil(n / cols), w = 760 / cols, hg = (n <= 2 ? 300 : 440) / rows, y0 = n <= 2 ? 90 : 20;
  return <g>{f.items.map((k, i) => {
    const c = i % cols, r = Math.floor(i / cols), x = 780 - w * (c + 0.5), y = y0 + hg * (r + 0.5), s = Math.min(w, hg) * 0.4;
    const lit = f.lit?.[i], canTap = f.tap?.includes(i);
    // the glowing box stays inside the picture's frame (it was cut at the edge: review item 48)
    const bx = x - w / 2 + 16, by = y - hg / 2 + 16, bw = w - 32, bh = hg - 32;
    return <Tap key={i} on={canTap} name={SHAPE_LOOK[k]} act={() => tap('sh' + i)} ring={[bx + 8, by + 8, bw - 16, bh - 16, 20]}>
      <rect x={bx} y={by} width={bw} height={bh} rx={20} fill="transparent" />
      <Glow x={bx} y={by} w={bw} h={bh} on={canTap} />
      <motion.path key={k + (lit ?? '')} d={shapeD(k)} transform={`translate(${x} ${y}) scale(${s})`} vectorEffect="non-scaling-stroke"
        fill={lit === 'f' ? 'rgba(224,122,46,.25)' : 'none'} stroke={lit ? LIT[lit] : FC.ink} strokeWidth={lit ? 11 : 8} strokeLinecap="round" strokeLinejoin="round"
        initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} />
    </Tap>;
  })}</g>;
}
function Poly({ f, tap }: { f: Extract<Fig, { k: 'poly' }>; tap: (t: string) => void }) {
  const cx = 400, cy = 205, R = 165, p = polyPts(f.sides, 1).map(([x, y]) => [cx + x * R, cy + y * R]);
  return (
    <Tap on={f.tap} name={`الضلع ${AR(Math.min(f.lit + 1, f.sides))}`} act={() => tap('poly')} ring={[cx - R - 20, cy - R - 20, 2 * R + 40, 2 * R + 40, 40]}>
      <circle cx={cx} cy={cy} r={R + 40} fill="transparent" />
      <path d={'M' + p.map(q => q.join(' ')).join(' L') + 'Z'} fill="rgba(23,143,122,.08)" />
      {p.map((a, i) => { const b = p[(i + 1) % p.length], on = i < f.lit, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, d = Math.hypot(mx - cx, my - cy);
        return <g key={i}>
          <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={on ? FC.gold : FC.ink} strokeWidth={on ? 14 : 8} strokeLinecap="round" />
          {on && <motion.g {...pop}><T x={cx + ((mx - cx) * (d + 40)) / d} y={cy + ((my - cy) * (d + 40)) / d} s={40} c={FC.oneText}>{AR(i + 1)}</T></motion.g>}
        </g>; })}
      {f.tap && <Glow x={cx - R - 20} y={cy - R - 20} w={2 * R + 40} h={2 * R + 40} r={40} on />}
      {f.name && <motion.g {...pop}><T x={400} y={450} s={54} c={FC.hunText}>{f.name}</T></motion.g>}
    </Tap>
  );
}

// ------------------------------------------------------------------ a word problem: holders with a tag each («٥ أطباق، في كلٍّ ٦»)
function Tags({ f, h }: { f: Extract<Fig, { k: 'tags' }>; h: number }) {
  const tall = h > H;
  const head = f.total ? 150 : 0;
  const cols = tall ? (f.holder && RATIO[f.holder] > 1.6 && f.n <= 3 ? 1 : f.n <= 3 ? f.n : f.n % 3 === 0 && f.n > 6 ? 3 : 2) : f.n <= 4 ? f.n : Math.ceil(f.n / 2), rows = Math.ceil(f.n / cols);
  const perN = numIn(f.per), found = Number.isFinite(perN) ? perN : f.answer ? numIn(f.answer) : NaN;
  const lab = f.answer && Number.isFinite(perN) ? 50 : 0;
  const top = 24 + head, bottom = h - 24;
  const cw = 760 / cols, ch = (bottom - top) / rows;
  const hold = f.holder ?? null, r = hold ? RATIO[hold] : 1.9;
  // a child holds the coin beside them, at chest height: a tag on the top corner hid the child's head (live check Dec 13)
  const side = hold === 'pupil';
  const tagR0 = f.unit ? (f.unit.length > 4 ? 60 : 50) : 50, tagS = side ? Math.min(tagR0, cw * 0.24) : tagR0;
  const iw = Math.min(side ? cw * 0.92 - 10 - tagS * 2 : cw * 0.72, (ch - lab - 20) * 0.84 * r), ih = iw / r;
  const tagR = side ? tagS : f.unit ? tagR0 : Math.max(40, Math.min(50, iw * 0.24));
  const tagText = f.per === '؟' && f.answer && Number.isFinite(found) ? AR(found) : f.per;
  // with the hint (or the answer) each holder shows its things, small, in a neat block on it
  const dots = f.item && (f.hint || f.answer) && Number.isFinite(found) && found <= 12 ? found : 0;
  const it = f.item ?? 'dot', ir = RATIO[it];
  return <g>
    {f.total && <g>
      <rect x={200} y={14} width={400} height={124} rx={24} fill="rgba(108,74,182,.1)" stroke={FC.hun} strokeWidth={3} />
      {f.item && <Thing img={f.item} x={548 - Math.min(110, 104 * ir) / 2} y={76 - Math.min(110, 104 * ir) / ir / 2} w={Math.min(110, 104 * ir)} h={Math.min(110, 104 * ir) / ir} />}
      <T x={f.item ? 370 : 400} y={76} s={60} c={FC.hunText}>{f.total}</T>
    </g>}
    {Array.from({ length: f.n }, (_, i) => {
      const c = i % cols, rr = Math.floor(i / cols), cx = 780 - cw * (c + 0.5), cy = top + ch * rr + (ch - lab) / 2 + 6;
      const pw = side ? iw + 10 + tagR * 2 : iw, x = cx + pw / 2 - iw, y = cy - ih / 2;
      const tx = side ? cx - pw / 2 + tagR : x + iw - tagR * 0.2, ty = side ? y + ih * 0.42 : y + tagR * 0.15;
      const gc = Math.ceil(Math.sqrt(dots)), gr = Math.ceil(dots / Math.max(gc, 1));
      const flat = hold === 'plate' || hold === 'tray' || hold === 'basin' || hold === 'box' || hold === 'cart';
      const ds = Math.min((iw * 0.7) / Math.max(gc, 1), ((flat ? ih * 0.9 : ih * 0.6)) / Math.max(gr, 1), 36);
      const w1 = ds * 0.84 * Math.min(1, ir), h1 = (ds * 0.84) / Math.max(1, ir);
      return <motion.g key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
        {hold ? <Thing img={hold} x={x} y={y} w={iw} h={ih} />
          : <rect x={x} y={y} width={iw} height={ih} rx={22} fill="rgba(224,122,46,.12)" stroke={FC.dot} strokeWidth={3} />}
        {Array.from({ length: dots }, (_, j) => {
          const dx = cx + ((gc - 1) / 2 - (j % gc)) * ds, dy = cy + (flat ? -ih * 0.08 : ih * 0.18) + (Math.floor(j / gc) - (gr - 1) / 2) * ds;
          return <motion.g key={j} {...pop}><Thing img={it} x={dx - w1 / 2} y={dy - h1 / 2} w={w1} h={h1} /></motion.g>;
        })}
        {/* the tag: how many this one has (a coin for money) */}
        <circle cx={tx} cy={ty} r={tagR} fill={f.money ? '#F2C94C' : '#fff'} stroke={f.money ? '#B9902A' : FC.hun} strokeWidth={4} />
        <T x={tx} y={ty - (f.unit ? tagR * 0.25 : 0)} s={tagR * (tagText.length > 1 || f.unit ? 0.8 : 1)} c={FC.hunText}>{tagText}</T>
        {f.unit && <T x={tx} y={ty + tagR * 0.5} s={f.unit.length > 4 ? 23 : 26} c={FC.hunText} w={700}>{f.unit}</T>}
        {lab > 0 && <motion.g {...pop}><T x={cx} y={y + ih + 34} s={40} c={FC.tenText}>{AR((i + 1) * perN)}</T></motion.g>}
      </motion.g>;
    })}
  </g>;
}

// ------------------------------------------------------------------ د21: two roads to grandmother's house
// The straight road is on the right and the winding road (round a tree) on the left: the order of the book's two cards
// («الطريق الذي لا يلتفّ»، «الطريق الملفوف») read from the right. Grandmother waits at her door; the child stands where
// both roads start. No words in the picture: which road is straight is the question.
function Roads({ f }: { f: Extract<Fig, { k: 'roads' }> }) {
  const straight = 'M520 446 L520 170', winding = 'M470 446 C360 446 150 426 170 336 C190 246 400 300 380 226 C366 180 450 182 492 170';
  const road = (d: string, lit: boolean | undefined, col: string) => <g>
    <path d={d} fill="none" stroke="#E3C690" strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" />
    <path d={d} fill="none" stroke={lit ? col : '#8C6A44'} strokeWidth={lit ? 10 : 5} strokeLinecap="round" strokeDasharray={lit ? undefined : '18 14'} />
  </g>;
  return <g>
    <rect x={0} y={0} width={800} height={480} rx={30} fill="#EAF4D9" />
    {/* the tree the winding road goes round */}
    <g transform="translate(272 360) scale(0.8)"><rect x={-8} y={-6} width={16} height={46} rx={4} fill="#8B5A2B" />
      <circle cx={0} cy={-28} r={34} fill="#5DAA4A" /><circle cx={-22} cy={-12} r={22} fill="#4E9A3E" /><circle cx={22} cy={-12} r={22} fill="#4E9A3E" /></g>
    {road(winding, f.lit?.includes('winding'), '#E07A2E')}{road(straight, f.lit?.includes('straight'), '#2F7FD1')}
    {/* grandmother's house: mud walls, a flat roof, a green door, a window */}
    <rect x={430} y={60} width={180} height={112} rx={6} fill="#D9A86C" stroke="#A9773E" strokeWidth={3} />
    <rect x={420} y={48} width={200} height={16} rx={4} fill="#B98447" />
    <rect x={496} y={106} width={46} height={66} rx={6} fill="#3E8E6E" stroke="#2C6B52" strokeWidth={3} /><circle cx={533} cy={142} r={3} fill="#F2C94C" />
    <rect x={446} y={86} width={32} height={28} rx={4} fill="#8FC3E8" stroke="#A9773E" strokeWidth={3} />
    {/* grandmother in a long dress and head scarf, waving */}
    <g transform="translate(652 64)">
      <path d="M-26 128 Q-30 60 0 40 Q30 60 26 128 Z" fill="#8E4FA8" />
      <path d="M-16 50 Q0 30 16 50 L22 70 Q0 60 -22 70 Z" fill="#B57BC9" />
      <circle cx={0} cy={26} r={15} fill="#8A5A3C" />
      <path d="M-18 30 Q-20 4 0 4 Q20 4 18 30 Q14 14 0 13 Q-14 14 -18 30 Z" fill="#B57BC9" />
      <circle cx={-5} cy={26} r={1.8} fill="#2B1D12" /><circle cx={5} cy={26} r={1.8} fill="#2B1D12" /><path d="M-5 32 q5 4 10 0" stroke="#2B1D12" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <path d="M20 58 Q36 44 38 22" stroke="#8E4FA8" strokeWidth={9} fill="none" strokeLinecap="round" /><circle cx={38} cy={18} r={6} fill="#8A5A3C" />
      <path d="M-20 60 Q-30 80 -26 96" stroke="#8E4FA8" strokeWidth={9} fill="none" strokeLinecap="round" />
    </g>
    {/* the child at the start of both roads */}
    <g transform="translate(552 380)">{DRAWING.pupil && <g transform="scale(0.36)">{DRAWING.pupil}</g>}</g>
  </g>;
}

/** a picture card: a comparison sign drawn as on the figure (never a mirrored text glyph), or the shape a picture card
 *  names («(صورة خط مستقيم)» in the book) drawn small; null for a word card */
const PIC: Record<string, Shape> = { 'خط مستقيم': 'straight', 'خط منحنٍ': 'wave', 'دائرة': 'circle', 'شكل مقفول': 'blob', 'منحنٍ مفتوح': 'open',
  'سداسي': 'p6', 'خماسي': 'p5', 'مربع': 'p4' };
export function cardPic(text: string): ReactNode {
  const t = text.trim();
  if (isSign(t)) return <span className="card-sign"><SignIcon sign={t} /></span>;
  const m = t.match(/^\(صورة (.+)\)$/), k = m && PIC[m[1]];
  if (!k) return null;
  return <svg className="card-pic" viewBox="-1.15 -1.15 2.3 2.3" aria-hidden><path d={shapeD(k)} fill="none" stroke={FC.ink} strokeWidth={0.12} strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

// ------------------------------------------------------------------ what a picture shows, for screen readers
/** the spoken description of a figure: what is drawn, never the answer; null: the screen's own label */
export function describe(f: Fig): string | null {
  const hum = (img?: Img | null) => img === 'pupil';
  const many = (img: Img, n: number) => `${nm(img, n > 1)}، ${hum(img) ? 'عددهم' : 'عددها'} ${AR(n)}`;
  switch (f.k) {
    case 'groups': return many(f.img, f.n) + (f.inner ? `، في كلٍّ منها ${AR(f.per)}` : '') + (f.eq ? `. ${f.eq}` : '');
    case 'pic': return f.n === 1 ? nm(f.img) : many(f.img, f.n);
    case 'abacus': return `عدّاد خرز: ${AR(f.beads[0])} في المئات، و${AR(f.beads[1])} في العشرات، و${AR(f.beads[2])} في الآحاد`;
    case 'column': return f.missing ? `جمع عمودي: ${AR(f.a)} + عدد ناقص = ${AR(f.a + f.b)}` : `${f.op === '+' ? 'جمع' : 'طرح'} عمودي: ${AR(f.a)} ${f.op} ${AR(f.b)}`;
    case 'line': return `خطّ الأعداد، وقفزات كلّ قفزة ${AR(f.step)}`;
    case 'board': return `لوحة الأعداد من ١ إلى ${AR(f.max)}`;
    case 'table': return `جدول ${AR(f.n)}`;
    case 'compare': return `العددان ${f.a} و${f.b}، وبينهما مربّع`;
    case 'array': {
      if (f.second) return 'صفوف نقاط بترتيبين';
      const open = !!(f.answer || f.hint), rows = f.rows === 1 ? 'صفّ واحد' : f.rows === 2 ? 'صفّان' : `${AR(f.rows)} ${f.rows <= 10 ? 'صفوف' : 'صفًّا'}`;
      if (f.cover === 'rows' && !open) return `صفوف نقاط، في كلّ صفّ ${AR(f.cols)}` + (f.label ? `، و${f.label}` : '');
      return rows + `، في كلّ صفّ ${f.cover === 'ask' && !open ? 'عدد لا نعرفه' : AR(f.cols)}`;
    }
    case 'seq': return 'بطاقات: ' + f.items.map((x, i) => (i === f.blank ? 'مربّع فارغ' : x)).join('، ');
    case 'eq': return f.text.replace(/□|_{2,}/, 'مربّع فارغ');
    case 'order': return 'درجات نرتّب عليها الأعداد من الأصغر إلى الأكبر';
    case 'place': return 'منازل العدد: مئات، عشرات، آحاد' + (f.number ? `، للعدد ${f.number}` : '');
    case 'mark': return f.text ? `علامة الدرس: ${f.text}` : null;
    case 'share': return f.askTotal
      ? `${nm(f.item, true)} موزّعة بالتساوي على ${AR(f.groups)}، في كلٍّ منها ${AR(f.total / f.groups)}`
      : `${nm(f.item, true)}، عددها ${AR(f.total)}، نوزّعها بالتساوي على ${AR(f.groups)}`;
    case 'grid': return 'جدول الضرب الكبير';
    case 'measure': return 'قطعة قماش وعصا قياس';
    case 'split': return `شريط طوله ١ ${f.whole}`;
    case 'scale': return f.pans ? 'ميزان بكفّتين' : 'ميزان' + (f.obj ? ` و${nm(f.obj)}` : '');
    case 'clock': return 'ساعة كبيرة، والسماء نهار أو ليل';
    case 'strip': return 'بطاقات: ' + f.items.filter(Boolean).join('، ');
    case 'shapes': return f.items.map(k => SHAPE_LOOK[k]).join('، ');
    case 'poly': return `شكل له ${AR(f.sides)} أضلاع`;
    case 'tags': {
      const each = f.per === '؟' ? 'عدد لا نعرفه' : f.per + (f.unit ? ' ' + f.unit : '');
      const who = !f.holder ? `مجموعات، عددها ${AR(f.n)}` : many(f.holder, f.n);
      const rel = hum(f.holder) ? `، مع كلٍّ منهم ${each}` : f.money ? `، سعر كلٍّ منها ${each}` : `، مع كلٍّ منها ${each}`;
      return who + rel + (f.total ? `. الكلّ ${f.total}` : '');
    }
    case 'roads': return 'طريقان إلى بيت الجدّة: طريق على اليمين وطريق على اليسار يلتفّ حول شجرة، والجدّة تنتظر عند الباب';
  }
}

// ------------------------------------------------------------------ a picture for any question, read from its text
/** the holder drawn for a word of a word problem */
const holderOf = (w: string): Img | null => {
  const t: [RegExp, Img][] = [[/^(أطباق|طبق|صحون|صحن)/, 'plate'], [/^(صوان|صيني)/, 'tray'], [/^عرب/, 'cart'], [/^(أكياس|كيس)/, 'sack'],
    [/^(علب|صناديق|صندوق)/, 'box'], [/^(أشجار|شجر)/, 'tree'], [/^(أياد|يد)/, 'hand'], [/^(تلاميذ|تلميذ|تلميذات|أطفال|طفل|أفراد|فرد)/, 'pupil'],
    [/^بط/, 'duck'], [/^(أرانب|أرنب)/, 'rabbit'], [/^(أغنام|غنم|شاة|شياه)/, 'sheep'], [/^(أحواض|حوض)/, 'basin'], [/^(أقلام|قلم)/, 'pen'],
    [/^(لعب|كرات|كرة)/, 'ball'], [/^(قطع|حلو)/, 'sweet'], [/^كراس/, 'notebook']];
  return t.find(([re]) => re.test(w))?.[1] ?? null;
};
const itemOf = (s: string): Img | undefined => (/بيض/.test(s) ? 'egg' : /برتقال/.test(s) ? 'orange' : /زهر/.test(s) ? 'flower' : /نخل/.test(s) ? 'palm' : /كر(ة|ات)/.test(s) ? 'ball' : /تفاح/.test(s) ? 'apple' : undefined);
/** a word problem of equal groups or of prices: the holders with their tags (never the total that is asked) */
export function wordFig(q: string): Fig | null {
  const t = EN(q);
  const count = (w: string) => (/^\d+$/.test(w) ? +w : /ان$|تين$|ين$/.test(w) ? 2 : NaN);
  // «٥ أطباق، في كلِّ طبقٍ ٦ بيضات» / «٧ أغنام، كلُّ واحدةٍ تحلب ٤ أرطال»
  let m = t.match(/(\d+)\s+(\S+)،\s*(?:\S+\s+)?\S*كل\S*\s+(?:\S+\s+){1,2}?(\d+|\S+?(?:ان|تين|ين))(?=[.\s،؟]|$)\s*(\S*)/);
  if (m) {
    const n = +m[1], per = count(m[3]);
    // «٣ صفوف، في كلِّ صفٍّ ٦ أشجار»: rows (bands with their count)
    if (/^صف/.test(m[2]) && n <= 12 && per <= 12) return { k: 'array', rows: n, cols: per, cover: 'cols' };
    if (n >= 1 && n <= 10 && per >= 1 && per <= 10) {
      const money = /جني/.test(m[4]) || /جني/.test(m[3]);
      return { k: 'tags', n, per: AR(per), holder: holderOf(m[2]), item: money ? undefined : itemOf(m[4] || m[3]), money, unit: money ? (per === 2 && /ان$/.test(m[3]) ? 'جنيهان' : 'جنيهات') : undefined };
    }
  }
  // «شجرتان، على كلٍّ ٥»
  m = t.match(/^(\S+?(?:تان|ان))،\s*(?:\S+\s+)?\S*كل\S*\s+(?:\S+\s+)?(\d+)/);
  if (m && holderOf(m[1]) && +m[2] <= 10) return { k: 'tags', n: 2, per: AR(+m[2]), holder: holderOf(m[1]) };
  // «سعر اللعبة ٦ جنيهات. كم سعر ٩ لعبات؟»
  m = t.match(/(?:ثمن|سعر)\s+(.+?)\s+(\d+)\s+جني\S*[.،]?\s*كم (?:ثمن|سعر)\s+(\d+)\s+(\S+?)؟?$/);
  if (m && +m[3] <= 10) return { k: 'tags', n: +m[3], per: AR(+m[2]), holder: holderOf(m[4]) ?? holderOf(m[1].replace(/^ال/, '')), money: true, unit: 'جنيهات' };
  // «اشترى … ٦ قطع حلوى. سعر القطعة ٥ جنيهات»
  m = t.match(/(\d+)\s+(\S+)(?:\s+\S+)?[،.]\s*(?:و)?(?:ثمن|سعر)\s+\S+\s+(\d+)\s+جني/);
  if (m && +m[1] <= 10) return { k: 'tags', n: +m[1], per: AR(+m[3]), holder: holderOf(m[2]), money: true, unit: 'جنيهات' };
  // «ذهب ٥ من أسرة …، وثمن التذكرة جنيهان للفرد»
  m = t.match(/(\d+)\s+(?:من|أفراد)\s+.*ثمن\s+\S+\s+(جنيهان|(\d+)\s+جني)/);
  if (m && +m[1] <= 10) { const per = m[3] ? +m[3] : 2; return { k: 'tags', n: +m[1], per: AR(per), holder: 'pupil', money: true, unit: m[3] ? 'جنيهات' : 'جنيهان' }; }
  // «٥٤ نخلة في ٦ أحواض بالتساوي»: the whole above, each holder with «؟»
  m = t.match(/(\d+)\s+(\S+)\s+(?:في|على)\s+(\d+)\s+(\S+)\s+بالتساوي/);
  if (m && +m[3] <= 10 && holderOf(m[4])) return { k: 'tags', n: +m[3], per: '؟', holder: holderOf(m[4]), item: itemOf(m[2]), total: `${AR(+m[1])} ${m[2]}` };
  // «١٠ كراسات لتلميذين بالتساوي»
  m = t.match(/(\d+)\s+(\S+)\s+ل(\S+?)(?:ين|تين)\s+بالتساوي/);
  if (m && holderOf(m[3])) return { k: 'tags', n: 2, per: '؟', holder: holderOf(m[3]), item: itemOf(m[2]), total: `${AR(+m[1])} ${m[2]}` };
  // «اشترت … ٥ كراسات بـ٤٠ جنيهًا. كم ثمن الكراسة؟»
  m = t.match(/(\d+)\s+(\S+)\s+بـ\s*(\d+)\s+(جني[^\s.،؟]*)/);
  if (m && +m[1] <= 10) return { k: 'tags', n: +m[1], per: '؟', holder: holderOf(m[2]), money: true, total: `${AR(+m[3])} ${m[4]}` };
  return null;
}
/** the multiplication / division sentence a question asks about: its last clause («٤ × ٣ = ١٢، إذن ١٢ ÷ ٤ = □») */
const lastClause = (t: string) => { const c = t.split(/،|إذن/).map(s => s.trim()).filter(s => /[×÷]/.test(s)); return c.length ? c[c.length - 1] : t; };

/** The figure for a question: × -> a groups of b (bands until the hint), + / − -> columns, a □ b -> two numbers, a
 *  sequence -> boxes, a word problem -> holders with tags; otherwise the lesson's own tool. Never the answer before it is given. */
export function figFor(q: string, fallback: Fig, answer?: string, noun?: RegExp): Fig | null {
  const t = EN(q).replace(/_{2,}/g, '□');
  const c = lastClause(t);
  // a × b = b × a: the two arrays side by side
  let m = c.match(/(\d+)\s*×\s*(\d+)\s*=\s*(\d+)\s*×\s*(\d+)$/);
  if (m && +m[1] === +m[4] && +m[2] === +m[3])
    return { k: 'array', rows: +m[1], cols: +m[2], label: `${AR(+m[1])} × ${AR(+m[2])}`, second: { rows: +m[2], cols: +m[1], label: `${AR(+m[2])} × ${AR(+m[1])}` } };
  m = c.match(/(\d+|□)\s*×\s*(\d+|□)\s*=\s*(\d+|□)?/);
  if (m) {
    const a = +m[1], b = +m[2], p = m[3] ? +m[3] : NaN;
    if (a && b && a <= 12 && b <= 12) return { k: 'array', rows: a, cols: b, cover: 'cols' };
    // a × □ = p: a rows, how many in each is the question (the whole p under them)
    if (a && p && Number.isInteger(p / a) && p / a <= 12 && a <= 12) return { k: 'array', rows: a, cols: p / a, cover: 'ask', label: `في الكلّ ${AR(p)}` };
    // □ × b = p: rows of b, how many rows is the question
    if (b && p && Number.isInteger(p / b) && p / b <= 12) return { k: 'array', rows: p / b, cols: b, cover: 'rows', label: `في الكلّ ${AR(p)}` };
  }
  // repeated addition «٣ + ٣ + ٣»: as many rows as the number is added
  m = t.match(/^(\d+)((?:\s*\+\s*\1)+)(?!\s*\+?\s*\d)/);
  if (m) { const k = m[2].split('+').length - 1; if (k >= 1 && k <= 9 && +m[1] <= 10) return { k: 'array', rows: k + 1, cols: +m[1] }; }
  // a ÷ b = □: plain counters to share out among b (dealt with the help); □ ÷ b = c: the shared-out picture itself
  m = c.match(/(\d+|□)\s*÷\s*(\d+)\s*=\s*(\d+|□)?/);
  if (m) {
    const b = +m[2], a = m[1] === '□' ? b * +(m[3] ?? NaN) : +m[1];
    if (a && b && a / b <= 12 && Number.isInteger(a / b)) return { k: 'share', total: a, groups: b, moved: m[1] === '□' ? a : 0, mode: 'deal', item: 'dot', askTotal: m[1] === '□' || undefined };
  }
  m = t.match(/^(\d{2,})\s*([+−-])\s*(\d{2,})\s*=\s*□/);
  if (m) return { k: 'column', a: +m[1], b: +m[3], op: m[2] === '+' ? '+' : '−', shown: 0 };
  // «٤٥ + □ = ٦٣»: the column with the missing number in boxes (not the lesson's abacus of 13 ones)
  m = t.match(/^(\d{2,})\s*\+\s*□\s*=\s*(\d{2,})/);
  if (m && +m[2] > +m[1]) return { k: 'column', a: +m[1], b: +m[2] - +m[1], op: '+', shown: 0, missing: 'b' };
  // «الفرق بين ٧٣٧ و٥٢٧»: the bigger number on top
  m = t.match(/الفرق بين\s*(\d{2,})\s*و\s*(\d{2,})/);
  if (m) { const [x, y] = [+m[1], +m[2]].sort((p, r) => r - p); return { k: 'column', a: x, b: y, op: '−', shown: 0 }; }
  m = t.match(/^(\d+)\s*□\s*(\d+)$/);
  if (m) {
    const A = m[1], B = m[2], len = Math.max(A.length, B.length);
    const a = A.padStart(len, '0'), b = B.padStart(len, '0'); let lit = 0; while (lit < len - 1 && a[lit] === b[lit]) lit++;
    return { k: 'compare', a: AR(+A), b: AR(+B), sign: null, cue: lit + (3 - len) };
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
  // a word problem: holders with tags
  const w = wordFig(q);
  if (w) return w;
  // a story of sharing out («١٥ راكبًا و٣ سيارات … بالتساوي», «… على ٣ تلميذات بالتساوي»): counters dealt out
  m = t.match(/(\d+)\s+\S+(?:\s+\S+)?\s*(?:و|على)\s*(\d+)\s+\S+[^؟]*بالتساوي/) ?? t.match(/(\d+)\s+\S+[^؟]*?على\s+(\d+)\s+\S+/);
  if (m && +m[2] >= 2 && +m[1] / +m[2] <= 12 && Number.isInteger(+m[1] / +m[2])) return { k: 'share', total: +m[1], groups: +m[2], moved: 0, mode: 'deal', item: /جني/.test(t) ? 'coin' : 'dot' };
  // «٣ × ٥ تساوي:» (no «=»): the rows of dots
  m = t.match(/(\d+)\s*×\s*(\d+)/);
  if (m && +m[1] <= 12 && +m[2] <= 12) return { k: 'array', rows: +m[1], cols: +m[2] };
  // nothing in the question to draw: the lesson's own tool when it is a general one (abacus, two numbers), else nothing
  return fallback.k === 'abacus' || fallback.k === 'compare' || fallback.k === 'eq' ? fallback : null;
}

/** The figure of an exam question: what the book itself draws (a column, two numbers, a sequence) and the holders of a
 *  word problem; never counters to count the answer from, never a cue before the answer. */
export function examFig(q: string): Fig | null {
  const f = figFor(q, { k: 'eq', text: '؟' });
  return f && (f.k === 'column' || f.k === 'compare' || f.k === 'seq' || f.k === 'tags') ? f : null;
}

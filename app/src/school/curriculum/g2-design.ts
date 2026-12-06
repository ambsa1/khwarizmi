// The experience design of each lesson د02 onward (الصف الثاني · الرياضيات), as data on the general figures (gfig.tsx).
// Text and voices come from lessons.json (built from the book file by tools/g2-math-lessons.py); this file only says
// what the child sees and touches: the puzzle picture, the two discoveries, the task (جرّب), and the end mark.
import type { Fig, Img } from '../gfig';
import { AR } from '../../explainer/core';

/** a picture step; `auto` = it moves on by itself after that many ms (a worked example), otherwise the glowing part is touched */
export type Frame = { fig: Fig; auto?: number };
export type Step =
  | { k: 'count'; img: Img; n: number; per: number; inner?: 'oranges' | 'balls' | 'pencils'; cols?: number;
      eq?: (opened: number) => string; after?: Frame[] }
  | { k: 'taps'; frames: Frame[] }
  | { k: 'choose'; fig: Fig; q: string; cards: { text: string; right?: boolean }[]; then: Fig };
export type Part =
  | { k: 'order'; values: number[] }
  | { k: 'column'; a: number; b: number; op: '+' | '−' }
  | { k: 'place'; number: number }
  | { k: 'table'; n: number; blanks: number[] }
  | Step;
/** noun: a question that starts with a count of this thing («٦ مئات») shows that many of the scene's things */
export type Design = { label: string; scene: Fig; disc: [Step, Step]; tryParts: Part[]; mark: string; praise: string; noun?: RegExp };

const PRAISE = {
  count: '{أحسنتَ|أحسنتِ}! {عددتَ|عددتِ} بدقّة يا {فارس|فارسة} الأرقام.',
  calc: '{حسبتَ|حسبتِ} خطوة خطوة، {فوصلتَ|فوصلتِ} إلى الجواب.',
  times: '{عرفتَ|عرفتِ} السرّ: الضرب جمعٌ متكرّر!',
  table: '{أتقنتَ|أتقنتِ} الجدول بصبرك.',
};
const plus = (per: number, k: number) => (k <= 1 ? AR(per) : Array(k).fill(AR(per)).join(' + ') + (k > 1 ? ' = ' + AR(per * k) : ''));
const abacusTaps = (from: [number, number, number], rod: 'h' | 't' | 'o', times: number, carry: boolean): Frame[] => {
  const out: Frame[] = []; let b: [number, number, number] = [...from];
  for (let i = 0; i < times; i++) {
    out.push({ fig: { k: 'abacus', beads: [...b] as [number, number, number], tap: [rod] } });
    const idx = { h: 0, t: 1, o: 2 }[rod]; b = [...b] as [number, number, number]; b[idx]++;
    if (carry && b[2] === 10) { out.push({ fig: { k: 'abacus', beads: [...b] as [number, number, number] }, auto: 900 }); b = [b[0], b[1] + 1, 0]; }
  }
  out.push({ fig: { k: 'abacus', beads: b } });
  return out;
};
const columnDemo = (a: number, b: number, op: '+' | '−'): Frame[] => {
  const len = String(op === '+' ? a + b : a - b).length;
  return [
    { fig: { k: 'column', a, b, op, shown: 0, focus: 0 }, auto: 1600 },
    ...Array.from({ length: len }, (_, i) => ({ fig: { k: 'column', a, b, op, shown: i + 1, carry: op === '+', borrow: op === '−', focus: i + 1 } as Fig, auto: 1700 })),
    { fig: { k: 'column', a, b, op, shown: len, carry: op === '+', borrow: op === '−' } },
  ];
};
const line = (animal: 'rabbit' | 'frog' | 'kangaroo', step: number, hops: number, max: number): Frame[] => [
  ...Array.from({ length: hops }, (_, d) => ({ fig: { k: 'line', animal, step, hops, done: d, max, tap: true } as Fig })),
  { fig: { k: 'line', animal, step, hops, done: hops, max } },
];

export const DESIGN: Record<string, Design> = {
  'د02': {
    noun: /^(مئات|رزم)/,
    label: 'مخزن الكتب', mark: AR(1000), praise: PRAISE.count,
    scene: { k: 'groups', img: 'ream', n: 10, per: 100, on: [], totals: false },
    disc: [
      { k: 'count', img: 'ream', n: 9, per: 100 },
      { k: 'taps', frames: [
        { fig: { k: 'groups', img: 'ream', n: 10, per: 100, on: [0, 1, 2, 3, 4, 5, 6, 7, 8], tap: [9] } },
        { fig: { k: 'groups', img: 'ream', n: 10, per: 100, on: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], merged: AR(1000) } }] },
    ],
    tryParts: [{ k: 'order', values: [300, 800, 100, 500] }],
  },
  'د03': {
    label: 'العدّاد', mark: '٤٣٦', praise: PRAISE.count,
    scene: { k: 'abacus', beads: [2, 3, 7], number: false },
    disc: [
      { k: 'taps', frames: [
        { fig: { k: 'abacus', beads: [0, 0, 0], tap: ['h'] } }, { fig: { k: 'abacus', beads: [1, 0, 0], tap: ['t'] } },
        { fig: { k: 'abacus', beads: [1, 1, 0], tap: ['o'] } }, { fig: { k: 'abacus', beads: [1, 1, 1] } }] },
      { k: 'taps', frames: [
        { fig: { k: 'abacus', beads: [4, 3, 6], tap: ['h'] } }, { fig: { k: 'abacus', beads: [4, 3, 6], tap: ['t'], parts: [true] } },
        { fig: { k: 'abacus', beads: [4, 3, 6], tap: ['o'], parts: [true, true] } }, { fig: { k: 'abacus', beads: [4, 3, 6], parts: [true, true, true] } }] },
    ],
    tryParts: [{ k: 'place', number: 354 },
      { k: 'choose', fig: { k: 'place', digits: ['٣', '٥', '٤'], number: '٣٥٤', focus: 1 }, q: 'قيمة الرقم ٥ في العدد ٣٥٤:',
        cards: [{ text: '٥٠', right: true }, { text: '٥' }, { text: '٥٠٠' }], then: { k: 'place', digits: ['٣', '٥٠', '٤'], number: '٣٥٤', focus: 1 } }],
  },
  'د04': {
    label: 'السباق', mark: '>', praise: PRAISE.count,
    scene: { k: 'compare', a: '٣٨٦', b: '٣٦٨', sign: null },
    disc: [
      { k: 'taps', frames: [
        { fig: { k: 'compare', a: '٣٨٦', b: '٣٦٨', sign: null, tap: true } }, { fig: { k: 'compare', a: '٣٨٦', b: '٣٦٨', sign: null, lit: 0, tap: true } },
        { fig: { k: 'compare', a: '٣٨٦', b: '٣٦٨', sign: null, lit: 1 } }] },
      { k: 'choose', fig: { k: 'compare', a: '٣٨٦', b: '٣٦٨', sign: null, lit: 1 }, q: '٣٨٦ □ ٣٦٨',
        cards: [{ text: '>', right: true }, { text: '<' }, { text: '=' }], then: { k: 'compare', a: '٣٨٦', b: '٣٦٨', sign: '>' } },
    ],
    tryParts: [{ k: 'order', values: [294, 769, 350, 968] },
      { k: 'choose', fig: { k: 'seq', items: ['٥', '٧', '٢'], blank: -1 }, q: 'أكبر عدد من البطاقات ٥ و٧ و٢:',
        cards: [{ text: '٧٥٢', right: true }, { text: '٥٧٢' }, { text: '٢٥٧' }], then: { k: 'seq', items: ['٧', '٥', '٢'], blank: -1 } }],
  },
  'د05': {
    label: 'حساب الدكّان', mark: '٧٣', praise: PRAISE.calc,
    scene: { k: 'abacus', beads: [0, 0, 13], number: false },
    disc: [
      { k: 'taps', frames: abacusTaps([0, 0, 7], 'o', 6, true) },
      { k: 'taps', frames: columnDemo(27, 46, '+') },
    ],
    tryParts: [{ k: 'column', a: 148, b: 172, op: '+' }],
  },
  'د06': {
    label: 'الباقي في الدكّان', mark: '١٨', praise: PRAISE.calc,
    scene: { k: 'abacus', beads: [0, 3, 5] },
    disc: [
      { k: 'taps', frames: [{ fig: { k: 'abacus', beads: [0, 3, 5], tap: ['t'] } }, { fig: { k: 'abacus', beads: [0, 2, 15] } }] },
      { k: 'taps', frames: columnDemo(35, 17, '−') },
    ],
    tryParts: [{ k: 'column', a: 865, b: 517, op: '−' }],
  },
  'د07': {
    noun: /^(أشجار|شجرتان)/,
    label: 'الجنينة', mark: '×', praise: PRAISE.times,
    scene: { k: 'groups', img: 'tree', n: 3, per: 4, on: [], inner: 'oranges', totals: false },
    disc: [
      { k: 'count', img: 'tree', n: 3, per: 4, inner: 'oranges', eq: k => plus(4, k) },
      { k: 'taps', frames: [
        { fig: { k: 'groups', img: 'tree', n: 3, per: 4, inner: 'oranges', on: [0, 1, 2], eq: '٤ + ٤ + ٤ = ١٢', eqLit: true } },
        { fig: { k: 'array', rows: 3, cols: 4, label: '٣ × ٤ = ١٢' } }] },
    ],
    tryParts: [
      { k: 'taps', frames: line('rabbit', 2, 3, 10) },
      { k: 'choose', fig: { k: 'line', animal: 'rabbit', step: 2, hops: 3, done: 3, max: 10 }, q: '٣ قفزات، كلّ قفزة ٢. أيّ ضرب؟',
        cards: [{ text: '٣ × ٢', right: true }, { text: '٣ + ٢' }, { text: '٢ × ٢' }], then: { k: 'eq', text: '٣ × ٢ = ٦' } }],
  },
  'د08': {
    noun: /^أزواج/,
    label: 'دكّان الأحذية والأقلام', mark: '×٢', praise: PRAISE.table,
    scene: { k: 'groups', img: 'shoes', n: 7, per: 2, on: [], totals: false, cols: 4 },
    disc: [
      { k: 'count', img: 'shoes', n: 10, per: 2, cols: 5 },
      { k: 'count', img: 'box', n: 10, per: 10, inner: 'pencils', cols: 5 },
    ],
    tryParts: [
      { k: 'choose', fig: { k: 'array', rows: 4, cols: 2, label: '٤ × ٢' }, q: '٤ × ٢ =', cards: [{ text: '٨', right: true }, { text: '٦' }, { text: '١٠' }],
        then: { k: 'array', rows: 4, cols: 2, label: '٤ × ٢ = ٨' } },
      { k: 'choose', fig: { k: 'array', rows: 4, cols: 2, label: '٤ × ٢ = ٨', second: { rows: 2, cols: 4, label: '٢ × ٤' } }, q: '٢ × ٤ =',
        cards: [{ text: '٨', right: true }, { text: '٦' }, { text: '٢٤' }],
        then: { k: 'array', rows: 4, cols: 2, label: '٤ × ٢ = ٨', second: { rows: 2, cols: 4, label: '٢ × ٤ = ٨' } } }],
  },
  'د09': {
    noun: /^علب/,
    label: 'مصنع الألعاب', mark: '×٣', praise: PRAISE.table,
    scene: { k: 'groups', img: 'box', n: 5, per: 3, on: [], inner: 'balls', totals: false },
    disc: [
      { k: 'count', img: 'box', n: 10, per: 3, inner: 'balls', cols: 5, after: [{ fig: { k: 'board', max: 30, lit: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30] } }] },
      { k: 'taps', frames: line('frog', 3, 3, 12) },
    ],
    tryParts: [{ k: 'table', n: 3, blanks: [3, 5, 6, 8] }],
  },
  'د10': {
    noun: /^عربات/,
    label: 'موقف العربات', mark: '×٤', praise: PRAISE.table,
    scene: { k: 'groups', img: 'cart', n: 6, per: 4, on: [], totals: false, cols: 3 },
    disc: [
      { k: 'count', img: 'cart', n: 10, per: 4, cols: 5 },
      { k: 'taps', frames: [
        { fig: { k: 'array', rows: 4, cols: 3, label: '٤ × ٣', second: { rows: 3, cols: 4, label: '٣ × ٤' }, tap: true } },
        { fig: { k: 'array', rows: 4, cols: 3, label: '٤ × ٣ = ١٢', second: { rows: 3, cols: 4, label: '٣ × ٤ = ١٢' } } }] },
    ],
    tryParts: [{ k: 'table', n: 4, blanks: [2, 4, 6, 8] }],
  },
  'د11': {
    noun: /^أياد/,
    label: 'دكّان الحلوى', mark: '×٥', praise: PRAISE.table,
    scene: { k: 'groups', img: 'hand', n: 4, per: 5, on: [], totals: false },
    disc: [
      { k: 'count', img: 'hand', n: 10, per: 5, cols: 5 },
      { k: 'taps', frames: line('kangaroo', 5, 4, 20) },
    ],
    tryParts: [{ k: 'table', n: 5, blanks: [2, 5, 6, 8] }],
  },
};

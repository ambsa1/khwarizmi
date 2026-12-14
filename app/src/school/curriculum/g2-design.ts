// The experience design of each lesson د02 onward (الصف الثاني · الرياضيات), as data on the general figures (gfig.tsx).
// Text and voices come from lessons.json (built from the book file by tools/g2-math-lessons.py); this file only says
// what the child sees and touches: the puzzle picture, the two discoveries, the task (جرّب), and the end mark.
import type { Fig, Img, Shape } from '../gfig';
import { AR } from '../../explainer/core';

/** a picture step; `auto` = it moves on by itself after that many ms (a worked example), otherwise the glowing part is touched */
export type Frame = { fig: Fig; auto?: number };
export type Step =
  | { k: 'count'; img: Img; n: number; per: number; inner?: 'oranges' | 'balls' | 'pencils' | 'cookies'; cols?: number;
      eq?: (opened: number) => string; after?: Frame[] }
  | { k: 'taps'; frames: Frame[] }
  | { k: 'choose'; fig: Fig; q: string; cards: { text: string; right?: boolean }[]; then: Fig };
export type Part =
  | { k: 'order'; values: number[] }
  | { k: 'column'; a: number; b: number; op: '+' | '−' }
  | { k: 'place'; number: number }
  | { k: 'table'; n: number; blanks: number[] }
  | { k: 'words'; items: string[] }
  | { k: 'sort'; bins: string[]; items: { fig: Fig; want: string }[] }
  | Step;
/** noun: a question that starts with a count of this thing («٦ مئات») shows that many of the scene's things */
/** ask: the picture of a question of this lesson, when its own tool shows it better than the general reading (figFor) */
export type Design = { label: string; scene: Fig; disc: [Step, Step]; tryParts: Part[]; mark: string; praise: string; noun?: RegExp; ask?: (q: string) => Fig | null };

const PRAISE = {
  count: '{أحسنتَ|أحسنتِ}! {عددتَ|عددتِ} بدقّة يا {فارس|فارسة} الأرقام.',
  calc: '{حسبتَ|حسبتِ} خطوة خطوة، {فوصلتَ|فوصلتِ} إلى الجواب.',
  times: '{عرفتَ|عرفتِ} السرّ: الضرب جمعٌ متكرّر!',
  table: '{أتقنتَ|أتقنتِ} الجدول بصبرك.',
  div: '{وزّعتَ|وزّعتِ} بالعدل، فلكلّ واحدٍ نصيبه.',
  measure: '{قستَ|قستِ} بدقّة، {فعرفتَ|فعرفتِ} المقدار.',
  time: '{عرفتَ|عرفتِ} كيف يمرّ الوقت.',
  shapes: '{ميّزتَ|ميّزتِ} الخطوط والأشكال بعينٍ حاذقة.',
};
const plus = (per: number, k: number) => (k <= 1 ? AR(per) : Array(k).fill(AR(per)).join(' + ') + (k > 1 ? ' = ' + AR(per * k) : ''));
const abacusTaps = (from: [number, number, number], rod: 'h' | 't' | 'o', times: number, carry: boolean): Frame[] => {
  const out: Frame[] = []; let b: [number, number, number] = [...from];
  for (let i = 0; i < times; i++) {
    out.push({ fig: { k: 'abacus', beads: [...b] as [number, number, number], tap: [rod] } });
    const idx = { h: 0, t: 1, o: 2 }[rod]; b = [...b] as [number, number, number]; b[idx]++;
  }
  // د05: the ones reach 13; the ten ones are circled, then fly to the tens rod as one bead and 3 stay
  if (carry && b[2] >= 10) {
    out.push({ fig: { k: 'abacus', beads: [...b] as [number, number, number], bundle: true }, auto: 1800 });
    return [...out, { fig: { k: 'abacus', beads: [b[0], b[1] + 1, b[2] - 10], fly: 'carry' } }];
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
const line = (animal: 'rabbit' | 'frog' | 'kangaroo', step: number, hops: number, max: number, label?: string): Frame[] => [
  ...Array.from({ length: hops }, (_, d) => ({ fig: { k: 'line', animal, step, hops, done: d, max, tap: true } as Fig })),
  { fig: { k: 'line', animal, step, hops, done: hops, max, label } },
];
/** the frames run on: the last frame of a step becomes a pause before the next step */
const then = (a: Frame[], ms = 1400): Frame[] => [...a.slice(0, -1), { ...a[a.length - 1], auto: ms }];
type ShareFig = Extract<Fig, { k: 'share' }>;
/** sharing out, `step` items a touch; the last picture carries the sentence (label) */
const shareTaps = (f: Omit<ShareFig, 'k' | 'moved'>, step: number, label?: string): Frame[] => {
  const out: Frame[] = [];
  for (let m = 0; m < f.total; m += step) out.push({ fig: { k: 'share', ...f, moved: m, tap: true } });
  out.push({ fig: { k: 'share', ...f, moved: f.total, label } });
  return out;
};
/** a row of a times table read backwards: n × (row+1) = p  ->  p ÷ n = row+1 */
const flip = (n: number, row: number): Frame[] => {
  const rows = Array.from({ length: 10 }, (_, i) => n * (i + 1));
  return [{ fig: { k: 'table', n, rows, tap: row, focus: row } }, { fig: { k: 'table', n, rows, flip: row } }];
};
const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
/** touching the cards one after another: each lights, numbered */
const walk = (items: string[], label?: string): Frame[] => [
  ...items.map((_, i) => ({ fig: { k: 'strip', items, lit: Array.from({ length: i }, (_, j) => j), tap: i, num: true } as Fig })),
  { fig: { k: 'strip', items, lit: items.map((_, i) => i), num: true, label } },
];
/** the named item of a question lit on its strip («بعد الخميس» -> الخميس) */
const stripFor = (items: string[], q: string): Fig => { const i = items.findIndex(x => q.includes(x)); return { k: 'strip', items, focus: i >= 0 ? i : undefined }; };
/** counting the sides of a polygon: by touch (each side) or at one touch (the sides light by themselves) */
const sides = (n: number, name: string, byTouch: boolean): Frame[] => byTouch
  ? [...Array.from({ length: n }, (_, i) => ({ fig: { k: 'poly', sides: n, lit: i, tap: true } as Fig })), { fig: { k: 'poly', sides: n, lit: n, name } }]
  : [{ fig: { k: 'poly', sides: n, lit: 0, tap: true } }, ...Array.from({ length: n - 1 }, (_, i) => ({ fig: { k: 'poly', sides: n, lit: i + 1 } as Fig, auto: 380 })),
    { fig: { k: 'poly', sides: n, lit: n, name } }];
const one = (k: Shape): Fig => ({ k: 'shapes', items: [k] });

export const DESIGN: Record<string, Design> = {
  'د02': {
    noun: /^(مئات|رزم)/,
    ask: q => { const n = /ثلاثمئة/.test(q) ? 3 : '٠١٢٣٤٥٦٧٨٩'.indexOf(q.match(/في ([١-٩])٠٠/)?.[1] ?? '-');
      return n > 0 ? { k: 'groups', img: 'ream', n, per: 100, on: [], totals: false } : null; },
    label: 'رزم الورق', mark: AR(1000), praise: PRAISE.count,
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
    label: 'عدّاد الخرز', mark: '٧٣', praise: PRAISE.calc,
    scene: { k: 'abacus', beads: [0, 0, 13], number: false },
    disc: [
      { k: 'taps', frames: abacusTaps([0, 0, 7], 'o', 6, true) },
      { k: 'taps', frames: columnDemo(27, 46, '+') },
    ],
    tryParts: [{ k: 'column', a: 148, b: 172, op: '+' }],
  },
  'د06': {
    label: 'عدّاد الخرز', mark: '١٨', praise: PRAISE.calc,
    scene: { k: 'abacus', beads: [0, 3, 5] },
    disc: [
      { k: 'taps', frames: [{ fig: { k: 'abacus', beads: [0, 3, 5], tap: ['t'] } }, { fig: { k: 'abacus', beads: [0, 2, 15], fly: 'borrow' } }] },
      { k: 'taps', frames: columnDemo(35, 17, '−') },
    ],
    tryParts: [{ k: 'column', a: 865, b: 517, op: '−' }],
  },
  'د07': {
    noun: /^(أشجار|شجرتان)/,
    ask: q => (/رمز/.test(q) ? { k: 'array', rows: 3, cols: 4 } : null),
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
    label: 'رفّ الأحذية وعلب الأقلام', mark: '×٢', praise: PRAISE.table,
    scene: { k: 'groups', img: 'shoes', n: 7, per: 2, on: [], totals: false, cols: 4 },
    disc: [
      { k: 'count', img: 'shoes', n: 7, per: 2, cols: 4 },
      { k: 'count', img: 'box', n: 6, per: 10, inner: 'pencils', cols: 3 },
    ],
    tryParts: [
      { k: 'choose', fig: { k: 'array', rows: 4, cols: 2, label: '٤ × ٢' }, q: '٤ × ٢ = □', cards: [{ text: '٨', right: true }, { text: '٦' }, { text: '١٠' }],
        then: { k: 'array', rows: 4, cols: 2, label: '٤ × ٢ = ٨' } },
      { k: 'choose', fig: { k: 'array', rows: 4, cols: 2, label: '٤ × ٢ = ٨', second: { rows: 2, cols: 4, label: '٢ × ٤' } }, q: '٢ × ٤ = □',
        cards: [{ text: '٨', right: true }, { text: '٦' }, { text: '٢٤' }],
        then: { k: 'array', rows: 4, cols: 2, label: '٤ × ٢ = ٨', second: { rows: 2, cols: 4, label: '٢ × ٤ = ٨' } } }],
  },
  'د09': {
    noun: /^علب/,
    label: 'علب الكرات', mark: '×٣', praise: PRAISE.table,
    scene: { k: 'groups', img: 'box', n: 5, per: 3, on: [], inner: 'balls', totals: false },
    disc: [
      { k: 'count', img: 'box', n: 5, per: 3, inner: 'balls', after: [5, 6, 7, 8, 9, 10].map((k, i, a) => ({ fig: { k: 'board', max: 30, lit: Array.from({ length: k }, (_, j) => 3 * (j + 1)) } as Fig, auto: i < a.length - 1 ? (i ? 650 : 1200) : undefined })) },
      { k: 'taps', frames: line('frog', 3, 3, 12, '٣ × ٣ = ٩') },
    ],
    tryParts: [{ k: 'table', n: 3, blanks: [3, 5, 6, 8] }],
  },
  'د10': {
    noun: /^عربات/,
    label: 'العربات وعجلاتها', mark: '×٤', praise: PRAISE.table,
    scene: { k: 'groups', img: 'cart', n: 6, per: 4, on: [], totals: false, cols: 3 },
    disc: [
      { k: 'count', img: 'cart', n: 6, per: 4, cols: 3 },
      { k: 'taps', frames: [
        { fig: { k: 'array', rows: 4, cols: 3, label: '٤ × ٣', second: { rows: 3, cols: 4, label: '٣ × ٤' }, tap: true } },
        { fig: { k: 'array', rows: 4, cols: 3, label: '٤ × ٣ = ١٢', second: { rows: 3, cols: 4, label: '٣ × ٤ = ١٢' } } }] },
    ],
    tryParts: [{ k: 'table', n: 4, blanks: [2, 4, 6, 8] }],
  },
  'د11': {
    noun: /^أياد/,
    label: 'أيادٍ مرفوعة', mark: '×٥', praise: PRAISE.table,
    scene: { k: 'groups', img: 'hand', n: 4, per: 5, on: [], totals: false },
    disc: [
      { k: 'count', img: 'hand', n: 4, per: 5 },
      { k: 'taps', frames: line('kangaroo', 5, 4, 20, '٤ × ٥ = ٢٠') },
    ],
    tryParts: [{ k: 'table', n: 5, blanks: [2, 5, 6, 8] }],
  },
  'د12': {
    label: 'صواني الكعك', mark: '×٦', praise: PRAISE.table,
    scene: { k: 'groups', img: 'tray', n: 3, per: 6, on: [], inner: 'cookies', totals: false },
    disc: [
      { k: 'count', img: 'tray', n: 3, per: 6, inner: 'cookies' },
      { k: 'taps', frames: [...then(line('frog', 3, 6, 18, '٦ × ٣ = ١٨'), 1800), ...line('rabbit', 6, 3, 18, '٣ × ٦ = ١٨')] },
    ],
    tryParts: [{ k: 'table', n: 6, blanks: [3, 5, 7, 8] }],
  },
  'د13': {
    label: 'مصروف التلاميذ', mark: '×', praise: PRAISE.times,
    scene: { k: 'tags', n: 4, per: '٥', holder: 'pupil', money: true, unit: 'جنيهات' },
    disc: [
      { k: 'taps', frames: [
        { fig: { k: 'grid', rows: 6, cols: 10, tap: [3, 4] } }, { fig: { k: 'grid', rows: 6, cols: 10, cells: [[3, 4]], tap: [5, 2] } },
        { fig: { k: 'grid', rows: 6, cols: 10, cells: [[3, 4], [5, 2]] } }] },
      { k: 'taps', frames: [
        { fig: { k: 'array', rows: 4, cols: 5, img: 'coin', label: 'كم مرّة؟ ٤' }, auto: 2400 },
        { fig: { k: 'array', rows: 4, cols: 5, img: 'coin', label: 'كم في كلّ مرّة؟ ٥' }, auto: 2400 },
        { fig: { k: 'array', rows: 4, cols: 5, img: 'coin', label: '٤ × ٥ = ٢٠' } }] },
    ],
    tryParts: [
      { k: 'choose', fig: { k: 'array', rows: 5, cols: 6, img: 'tree' }, q: 'كم مرّة؟ (كم صفًّا؟)',
        cards: [{ text: '٥', right: true }, { text: '٦' }, { text: '٣٠' }], then: { k: 'array', rows: 5, cols: 6, img: 'tree', label: '٥ صفوف' } },
      { k: 'choose', fig: { k: 'array', rows: 5, cols: 6, img: 'tree', label: '٥ صفوف' }, q: 'كم في كلّ مرّة؟ (كم شجرة في الصفّ؟)',
        cards: [{ text: '٦', right: true }, { text: '٥' }, { text: '١١' }], then: { k: 'array', rows: 5, cols: 6, img: 'tree', label: '٥ صفوف، في كلّ صفّ ٦ أشجار' } },
      { k: 'choose', fig: { k: 'array', rows: 5, cols: 6, img: 'tree', label: '٥ صفوف، في كلّ صفّ ٦ أشجار' }, q: '٥ × ٦ = □',
        cards: [{ text: '٣٠', right: true }, { text: '١١' }, { text: '٢٥' }], then: { k: 'array', rows: 5, cols: 6, img: 'tree', label: '٥ × ٦ = ٣٠' } }],
  },
  'د14': {
    label: 'توزيع الكرات', mark: '÷', praise: PRAISE.div,
    scene: { k: 'share', total: 12, groups: 4, moved: 0, mode: 'deal', item: 'ball', holder: 'box' },
    ask: q => /رمز/.test(q) ? { k: 'share', total: 12, groups: 4, moved: 12, mode: 'deal', item: 'ball', holder: 'box' }
      : /طرحنا/.test(q) ? { k: 'share', total: 12, groups: 3, per: 4, moved: 0, mode: 'take', item: 'ball', holder: 'box' } : null,
    disc: [
      { k: 'taps', frames: shareTaps({ total: 12, groups: 4, mode: 'deal', item: 'ball', holder: 'box' }, 4, '١٢ ÷ ٤ = ٣') },
      { k: 'taps', frames: shareTaps({ total: 12, groups: 4, per: 3, mode: 'take', item: 'ball', holder: 'box' }, 3, '١٢ ÷ ٣ = ٤') },
    ],
    tryParts: [
      { k: 'taps', frames: shareTaps({ total: 6, groups: 3, mode: 'deal', item: 'orange', holder: 'plate' }, 3) },
      { k: 'choose', fig: { k: 'share', total: 6, groups: 3, moved: 6, mode: 'deal', item: 'orange', holder: 'plate', quiet: true }, q: '٦ ÷ ٣ = □',
        cards: [{ text: '٢', right: true }, { text: '٣' }, { text: '٩' }], then: { k: 'share', total: 6, groups: 3, moved: 6, mode: 'deal', item: 'orange', holder: 'plate', label: '٦ ÷ ٣ = ٢' } }],
  },
  'د15': {
    label: 'كراسات المعلّم', mark: '÷', praise: PRAISE.div,
    scene: { k: 'share', total: 16, groups: 2, moved: 0, mode: 'deal', item: 'notebook' },
    disc: [{ k: 'taps', frames: flip(2, 5) }, { k: 'taps', frames: flip(3, 4) }],
    tryParts: [
      { k: 'taps', frames: shareTaps({ total: 9, groups: 3, mode: 'deal', item: 'apple', holder: 'plate' }, 3) },
      { k: 'choose', fig: { k: 'share', total: 9, groups: 3, moved: 9, mode: 'deal', item: 'apple', holder: 'plate', quiet: true }, q: '٩ ÷ ٣ = □',
        cards: [{ text: '٣', right: true }, { text: '٦' }, { text: '١٢' }], then: { k: 'share', total: 9, groups: 3, moved: 9, mode: 'deal', item: 'apple', holder: 'plate', label: '٩ ÷ ٣ = ٣' } }],
  },
  'د16': {
    label: 'النخل والأحواض', mark: '÷', praise: PRAISE.div,
    scene: { k: 'tags', n: 6, per: '؟', holder: 'basin', item: 'palm', total: '٥٤ نخلة' },
    disc: [{ k: 'taps', frames: flip(4, 4) }, { k: 'taps', frames: [...then(flip(5, 5)), ...flip(6, 5)] }],
    tryParts: [
      { k: 'taps', frames: shareTaps({ total: 60, groups: 6, mode: 'deal', item: 'coin', holder: 'box' }, 12) },
      { k: 'choose', fig: { k: 'share', total: 60, groups: 6, moved: 60, mode: 'deal', item: 'coin', holder: 'box', quiet: true }, q: '٦٠ ÷ ٦ = □',
        cards: [{ text: '١٠', right: true }, { text: '٦' }, { text: '٥٤' }], then: { k: 'share', total: 60, groups: 6, moved: 60, mode: 'deal', item: 'coin', holder: 'box', label: '٦٠ ÷ ٦ = ١٠' } }],
  },
  'د17': {
    label: 'قياس القماش', mark: 'متر', praise: PRAISE.measure,
    scene: { k: 'measure', units: 3, done: 0 },
    ask: q => /^المتر = □ ديسيمتر/.test(q) ? { k: 'split', whole: 'متر', part: 'ديسيمترات', n: 10, shown: false }
      : /^الديسيمتر = □ سنتيمتر/.test(q) ? { k: 'split', whole: 'ديسيمتر', part: 'سنتيمترات', n: 10, shown: false }
      : /القماش|نقيس الطول/.test(q) ? { k: 'measure', units: 3, done: 0 }
      // a distance between towns or a kilometre: never the 20 cm ruler (it would point to the centimetre); the card of the
      // sorting task, or the question itself on its board
      : /المسافة/.test(q) ? { k: 'eq', text: 'المسافة بين مدينتين' } : /الكيلومتر/.test(q) ? { k: 'eq', text: q.replace(/_{2,}/, '□') }
      : { k: 'pic', img: 'ruler', n: 1 },
    disc: [
      { k: 'taps', frames: [0, 1, 2].map(d => ({ fig: { k: 'measure', units: 3, done: d, tap: true } as Fig })).concat([{ fig: { k: 'measure', units: 3, done: 3 } }]) },
      { k: 'taps', frames: [
        { fig: { k: 'split', whole: 'متر', part: 'ديسيمترات', n: 10, shown: false, tap: true } },
        { fig: { k: 'split', whole: 'متر', part: 'ديسيمترات', n: 10, shown: true }, auto: 2200 },
        { fig: { k: 'split', whole: 'ديسيمتر', part: 'سنتيمترات', n: 10, shown: false, tap: true } },
        { fig: { k: 'split', whole: 'ديسيمتر', part: 'سنتيمترات', n: 10, shown: true }, auto: 2200 },
        { fig: { k: 'eq', text: 'الكيلومتر = ١٠٠٠ متر' } }] },
    ],
    tryParts: [{ k: 'sort', bins: ['كيلومتر', 'متر', 'سنتيمتر'], items: [
      { fig: { k: 'eq', text: 'المسافة بين مدينتين' }, want: 'كيلومتر' },
      { fig: { k: 'pic', img: 'cloth', n: 1 }, want: 'متر' },
      { fig: { k: 'pic', img: 'pen', n: 1 }, want: 'سنتيمتر' }] }],
  },
  'د18': {
    label: 'الميزان', mark: 'جرام', praise: PRAISE.measure,
    scene: { k: 'scale', obj: 'ring' },
    ask: q => /اللحم/.test(q) ? { k: 'scale', obj: 'meat' } : /^الكيلوجرام = □/.test(q) ? { k: 'scale', pans: [null, '١ كيلوجرام'] }
      : /الصائغ|الذهب/.test(q) ? { k: 'scale', obj: 'ring' } : /الطن/.test(q) ? { k: 'scale', pans: [null, '١ طن'] }
      : /كيلوجرام/.test(q) ? { k: 'scale', pans: [null, q.split(' = ')[0]] } : { k: 'scale', obj: 'ring' },
    disc: [
      { k: 'taps', frames: [{ fig: { k: 'scale', obj: 'ring', tap: true } }, { fig: { k: 'scale', obj: 'ring', on: true, reading: '٥ جرامات' } }] },
      { k: 'taps', frames: [
        { fig: { k: 'scale', obj: 'meat', tap: true } }, { fig: { k: 'scale', obj: 'meat', on: true, reading: '١ كيلوجرام' }, auto: 2200 },
        { fig: { k: 'scale', pans: ['١٠٠٠ جرام', null], tap: true } }, { fig: { k: 'scale', pans: ['١٠٠٠ جرام', '١ كيلوجرام'] }, auto: 2200 },
        { fig: { k: 'scale', pans: ['١٠٠٠ كيلوجرام', null], tap: true } }, { fig: { k: 'scale', pans: ['١٠٠٠ كيلوجرام', '١ طن'] } }] },
    ],
    tryParts: [{ k: 'sort', bins: ['٥٠٠ جرام', '٢٥٠ جرامًا', '١٠٠٠ كيلوجرام'], items: [
      { fig: { k: 'eq', text: 'نصف كيلوجرام' }, want: '٥٠٠ جرام' },
      { fig: { k: 'eq', text: 'ربع كيلوجرام' }, want: '٢٥٠ جرامًا' },
      { fig: { k: 'eq', text: 'الطن' }, want: '١٠٠٠ كيلوجرام' }] }],
  },
  'د19': {
    label: 'الساعة والأيام', mark: '٢٤', praise: PRAISE.time,
    scene: { k: 'clock', hours: 0 },
    ask: q => /ساعة/.test(q) ? { k: 'clock', hours: 0 } : /يوم|أيام|أسبوع/.test(q) ? stripFor(DAYS, q) : null,
    disc: [
      { k: 'taps', frames: [0, 6, 12, 18].map(h => ({ fig: { k: 'clock', hours: h, tap: true } as Fig })).concat([{ fig: { k: 'clock', hours: 24 } }]) },
      { k: 'taps', frames: walk(DAYS, '٧ أيام') },
    ],
    tryParts: [{ k: 'words', items: DAYS }],
  },
  'د20': {
    label: 'شهور السنة', mark: '١٢', praise: PRAISE.time,
    scene: { k: 'strip', items: MONTHS },
    ask: q => stripFor(MONTHS, q),
    disc: [
      { k: 'taps', frames: walk(MONTHS, '١٢ شهرًا') },
      { k: 'taps', frames: [{ fig: { k: 'strip', items: MONTHS, tap: 2 } }, { fig: { k: 'strip', items: MONTHS, lit: [1, 2, 3], focus: 2 } }] },
    ],
    tryParts: [{ k: 'words', items: MONTHS }],
  },
  'د21': {
    label: 'طريقان إلى بيت الجدّة', mark: '◯', praise: PRAISE.shapes,
    scene: { k: 'roads' },
    ask: q => /الكرة/.test(q) ? { k: 'pic', img: 'ball', n: 1 } : /المسطرة/.test(q) ? { k: 'pic', img: 'ruler', n: 1 } : /الدائرة/.test(q) ? one('circle')
      // «أيّ هذه …؟»: the cards are the pictures; the board shows the question (never the ◯ mark, a closed curve itself)
      : /^أيّ هذه/.test(q) ? { k: 'eq', text: q } : null,
    disc: [
      { k: 'taps', frames: [
        { fig: { k: 'shapes', items: ['straight', 'wave'], tap: [0] } }, { fig: { k: 'shapes', items: ['straight', 'wave'], lit: ['b', null], tap: [1] } },
        { fig: { k: 'shapes', items: ['straight', 'wave'], lit: ['b', 'o'] } }] },
      { k: 'taps', frames: [
        { fig: { k: 'shapes', items: ['arc', 'open'], tap: [1] } }, { fig: { k: 'shapes', items: ['arc', 'blob'], lit: [null, 'f'] } }] },
    ],
    tryParts: [
      { k: 'sort', bins: ['مستقيم', 'منحنٍ'], items: [
        { fig: one('straight'), want: 'مستقيم' }, { fig: one('wave'), want: 'منحنٍ' }, { fig: one('slant'), want: 'مستقيم' },
        { fig: one('arc'), want: 'منحنٍ' }, { fig: one('scurve'), want: 'منحنٍ' }] },
      { k: 'sort', bins: ['مفتوح', 'مغلق'], items: [
        { fig: one('circle'), want: 'مغلق' }, { fig: one('arc'), want: 'مفتوح' }, { fig: one('blob'), want: 'مغلق' }, { fig: one('scurve'), want: 'مفتوح' }] }],
  },
  'د22': {
    label: 'الأشكال وأضلاعها', mark: '△', praise: PRAISE.shapes,
    scene: { k: 'poly', sides: 3, lit: 3 },
    ask: q => {
      const n = q.match(/([٣-٧]) أضلاع/); if (n) { const k = '٠١٢٣٤٥٦٧'.indexOf(n[1]); return { k: 'poly', sides: k, lit: k }; }
      return /المستطيل/.test(q) ? one('rect') : /المربّع|المربع/.test(q) ? one('p4') : /السداسي/.test(q) ? { k: 'poly', sides: 6, lit: 0 } : /الخماسي/.test(q) ? { k: 'poly', sides: 5, lit: 0 } : /المثلّث/.test(q) ? { k: 'poly', sides: 3, lit: 0 }
        : /^أيّ هذه/.test(q) ? { k: 'eq', text: q } : null;   // the cards are the pictures (never the △ mark)
    },
    disc: [
      { k: 'taps', frames: [...then(sides(3, 'ثلاثي', true), 1600), ...sides(4, 'رباعي', true)] },
      { k: 'taps', frames: [...then(sides(5, 'خماسي', false), 1600), ...then(sides(6, 'سداسي', false), 1600), ...sides(7, 'سباعي', false)] },
    ],
    tryParts: [{ k: 'sort', bins: ['ثلاثي', 'رباعي', 'خماسي', 'سداسي', 'سباعي'], items: [
      { fig: one('p5'), want: 'خماسي' }, { fig: one('p3'), want: 'ثلاثي' }, { fig: one('rect'), want: 'رباعي' },
      { fig: one('p7'), want: 'سباعي' }, { fig: one('p6'), want: 'سداسي' }] }],
  },
};

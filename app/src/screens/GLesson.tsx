// A curriculum lesson from data (الصف الثاني · الرياضيات د02 onward): the same five stages as د01 (CLesson.tsx) on the
// general figures (school/gfig.tsx). Text and voices: lessons.json (from the book file); what is seen and touched:
// curriculum/g2-design.ts. Voice ids with no clip are shown as text only (nothing invented, nothing spliced).
// Sounds only for earned moments: a right answer and the end of the lesson.
import { Num, SignIcon } from '../school/digits';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useProfile, useApp } from '../state/store';
import { back } from '../ui/nav';
import { AR } from '../explainer/core';
import { BOOK_ID } from '../school/curriculum/g2-math';
import { DESIGN, type Design, type Frame, type Part, type Step } from '../school/curriculum/g2-design';
import { GFig, figFor, type Fig } from '../school/gfig';
import { Cards, Say, type CardView, type Line } from '../school/cui';
import { Voice, loadVoiceIndex } from '../school/voice';
import { Sfx } from '../school/sfx';
import { g } from '../school/book';
import { useMastery, recordOf } from '../school/masteryStore';
import { resumeStage } from '../school/masteryRecord';
import { ReviewBar, useJump, useReview } from '../school/review';
import { roundAfter, roundCurrent, roundDone, roundEasy, roundStart, unaided, type Ctx, type Round } from '../school/mastery';
import { loadLessons, type GL, type GCard, type GQ } from '../school/curriculum/g2-data';
import '../styles/g2-logic.css';

const BOOK = BOOK_ID;
const STAGES = ['{توقّع|توقّعي}', '{اكتشف|اكتشفي}', '{جرّب|جرّبي}', '{تحدَّ|تحدَّي}', '{تذكّر|تذكّري}'];
const L = (id: string | null, text: string): Line => ({ id, text });
const PH = {
  predict: L('ث-توقع', 'قبل أن نكتشف… ما رأيكم؟ نختار جوابًا.'), choose: L('ث-اختر', 'نختار الإجابة الصحيحة.'),
  complete: L('ث-أكمل', 'نكمل الجملة بالبطاقة المناسبة.'), again: L('ث-محاولة', 'لنحاول مرة أخرى.'), hint: L('ث-تلميح', 'هذه مساعدة صغيرة.'),
  answer: L('ث-الجواب', 'هذا هو الجواب الصحيح.'), mastery: L('ث-اتقان', 'جولة الإتقان: نعيد الأسئلة التي احتاجت أكثر من محاولة.'),
  sentence: L('ث-تذكر-جملة', 'نرتّب الكلمات لنكوّن الفكرة.'), missing: L('ث-تذكر-ناقصة', 'نكمل كل فكرة بالكلمة الناقصة.'),
  puzzle: L('ث-رجوع-لغز', 'نعود إلى السؤال الأول. ما الجواب الآن؟'), end: L('ث-انتهى-درس', 'انتهى الدرس.'),
  // text only (no recording): said after an answer was shown in the mastery round
  later: L(null, 'نعود إلى هذا السؤال بعد قليل.'),
};
const INSTR: Record<string, string> = { 'ث-نعد-معا': 'نعدّ معًا.', 'ث-اكتشف-لمس': 'نلمس الجزء المضيء.', 'ث-سحب': 'نسحب البطاقة إلى مكانها.',
  'ث-مثال': 'نتابع المثال خطوة خطوة.', 'ث-رتب': 'نرتّب البطاقات بالترتيب الصحيح.', 'ث-دورنا': 'الآن دورنا. نحلّ الخطوة التالية.', 'ث-أكمل': 'نكمل الجملة بالبطاقة المناسبة.',
  'ث-وصل': 'نختار بطاقة، ثمّ البطاقة الّتي تناسبها.', 'ث-صنف': 'نضع كلّ بطاقةٍ في مجموعتها.', 'ث-اكتشف-تتبع': 'نمرّر الإصبع على الأجزاء المضيئة بالتّرتيب.' };
const instrLine = (id: string | null) => (id ? L(id, INSTR[id] ?? (id === 'ث-اختر' ? 'نختار الإجابة الصحيحة.' : '')) : null);
// «نسحب البطاقة» / «نمرّر الإصبع» only where the child drags; where the picture is touched the touch line is said instead
// a choose part is always «نختار…» (or «نكمل…» for a sentence with a box); card tasks keep their own verb
const instrFor = (id: string | null, part: Part): string | null => {
  if (!id) return id;
  if (part.k === 'taps' || part.k === 'count') return ['ث-اكتشف-لمس', 'ث-نعد-معا', 'ث-مثال', 'ث-دورنا'].includes(id) ? id : 'ث-اكتشف-لمس';
  if (part.k === 'choose') return id === 'ث-أكمل' && /□|_{2,}/.test(part.q) ? id : 'ث-اختر';
  // boxes in a number, a table or a sum are not a sentence: «نكمل الجملة…» or «نسحب…» there would not fit what is on screen
  if ((part.k === 'place' || part.k === 'table' || part.k === 'column') && ['ث-أكمل', 'ث-سحب', 'ث-اكتشف-تتبع', 'ث-اكتشف-لمس', 'ث-وصل'].includes(id)) return 'ث-اختر';
  if (['ث-سحب', 'ث-اكتشف-تتبع', 'ث-اكتشف-لمس', 'ث-وصل'].includes(id))
    return part.k === 'order' || part.k === 'words' ? 'ث-رتب' : part.k === 'sort' ? 'ث-صنف' : 'ث-أكمل';
  return id;
};
/** a question with its box (□ or ___) filled by the answer; text only, since the recording asks the question */
const filled = (q: Line | string, answer: string): Line => {
  const t = typeof q === 'string' ? q : q.text;
  const out = /□|_{2,}/.test(t) ? t.replace(/□|_{2,}/, answer) : /=\s*$/.test(t) ? t.trimEnd() + ' ' + answer : t;
  return out === t && typeof q !== 'string' ? q : L(null, out.replace(/[:：]\s*$/, ''));
};
/** the filled question and its explanation; just the explanation when it already says the filled question */
const strip = (t: string) => t.replace(/[.\s:،]/g, '');
const solvedLines = (q: { q: Line; explain: Line }, answer: string): Line[] => {
  const f = filled(q.q, answer);
  return f === q.q || strip(q.explain.text).includes(strip(f.text)) ? [q.explain] : [f, q.explain];
};
const STAGE_PH = ['ث-مرحلة-توقع', 'ث-مرحلة-اكتشف', 'ث-مرحلة-جرب', 'ث-مرحلة-تحد', 'ث-مرحلة-تذكر'];
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const isNum = (s: string) => /^[٠-٩]+$/.test(s);

/** developer review only (?dev=1&phase=try2|challenge3|sentence|missing|done): open a lesson at one of its steps */
const devJump = (): Phase | null => {
  const q = new URLSearchParams(location.search), m = q.get('dev') === '1' ? q.get('phase')?.match(/^([a-z]+)(\d*)$/) : null;
  if (!m) return null;
  const i = Math.max(0, (+m[2] || 1) - 1);
  return m[1] === 'disc' ? { k: 'disc', i: i ? 1 : 0 } : m[1] === 'try' ? { k: 'try', i } : m[1] === 'challenge' ? { k: 'challenge', i }
    : m[1] === 'sentence' ? { k: 'sentence' } : m[1] === 'missing' ? { k: 'missing' } : m[1] === 'done' ? { k: 'done' } : null;
};
type Phase =
  | { k: 'predict' } | { k: 'disc'; i: 0 | 1 } | { k: 'try'; i: number }
  | { k: 'challenge'; i: number } | { k: 'extra-offer' } | { k: 'extra' } | { k: 'mastery'; r: Round }
  | { k: 'sentence' } | { k: 'missing' } | { k: 'puzzle' } | { k: 'family' } | { k: 'done' };
const stageOf = (p: Phase) => (p.k === 'predict' ? 0 : p.k === 'disc' ? 1 : p.k === 'try' ? 2 : ['challenge', 'extra-offer', 'extra', 'mastery'].includes(p.k) ? 3 : 4);
/** a picture with its answer filled in (the boxes of a column sum get every digit of the result) */
const solvedFig = (f: Fig, answer: string, hint = true): Fig => (f.k === 'column' ? { ...f, shown: 9, answer, hint } : { ...f, answer, hint });

export function GLesson() {
  const p = useProfile();
  const lid = useApp(s => s.school.stage) ?? 'د02';
  const [data, setData] = useState<GL | null>(null);
  useEffect(() => {
    void Sfx.preload(['correct', 'lesson-done']);
    Promise.all([loadVoiceIndex(BOOK), loadLessons()]).then(([, d]) => setData(d.lessons.find(l => l.id === lid) ?? null));
    return () => Voice.stop();
  }, [lid]);
  const design = DESIGN[lid];
  // review mode: a lesson opens at its start (not where the child stopped), or at the stage picked at the top
  const review = useReview(), jump = useJump(s => (s.lesson === lid ? s : null));
  if (!p || !data || data.id !== lid || !design) return <div className="screen cl-screen"><div className="book-loading" /></div>;
  return <Run key={lid + ':' + (jump?.n ?? 0)} pid={p.id} gender={p.gender} L0={data} D={design} start={jump ? jump.stage : review ? 0 : null} review={review} />;
}

function Run({ pid, gender, L0, D, start, review }: { pid: string; gender: 'm' | 'f'; L0: GL; D: Design; start: number | null; review: boolean }) {
  const LESSON = L0.id;
  const answered = useRef(new Set<string>());
  const rec = (qid: string, correct: boolean, ctx: Ctx) => {
    const first = !answered.current.has(qid); answered.current.add(qid);
    useMastery.getState().answer(pid, { book: BOOK, lesson: LESSON, qid, correct, firstTry: first, ctx });
  };
  // a lesson left in the middle continues at the start of the stage it reached (never past the recall, never at the end)
  const startOf = (st: number): Phase => {
    const ch: Phase = L0.challenge.length ? { k: 'challenge', i: 0 } : { k: 'sentence' };
    return st >= 4 ? { k: 'sentence' } : st === 3 ? ch : st === 2 ? (D.tryParts.length ? { k: 'try', i: 0 } : ch)
      : st === 1 && L0.discover.length >= 2 ? { k: 'disc', i: 0 } : { k: 'predict' };
  };
  const [phase, setPhase] = useState<Phase>(() => devJump() ?? startOf(start ?? resumeStage(recordOf(pid), BOOK, LESSON, 4)));
  const [fig, setFig] = useState<Fig>(D.scene);
  // developer review only (?dev=1&tap=ms): touches the first glowing part of the picture every ms, to walk a discovery
  useEffect(() => {
    const q = new URLSearchParams(location.search), ms = q.get('dev') === '1' ? +(q.get('tap') ?? 0) : 0;
    if (!(ms >= 300)) return;
    const t = setInterval(() => document.querySelector('.gf-tap')?.dispatchEvent(new MouseEvent('click', { bubbles: true })), ms);
    return () => clearInterval(t);
  }, []);
  const [lines, setLines] = useState<Line[]>([]);
  const [cards, setCards] = useState<CardView[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [action, setAction] = useState<{ label: string; go: () => void } | null>(null);
  const [prediction, setPrediction] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  // the recall sentence: each word chip keeps its own number, so a word that appears twice is two chips
  const [chips, setChips] = useState<{ done: string[]; left: { k: number; w: string }[]; miss: number | null } | null>(null);
  const judging = useRef(false);
  const firstTryAll = useRef(true);
  const needMastery = useRef<number[]>([]);
  const wrongs = useRef(0);
  const roundIntro = useRef(false);                                  // «جولة الإتقان» is said once, before its first question
  const easier = useRef(false);                                      // this asking dropped to two cards (not a question that has two)
  const onTapRef = useRef<(t: string) => void>(() => {});
  const pickRef = useRef<(k: string) => void>(() => {});         // number cards in tasks: answered on the first touch
  // the narrator: ids with no clip (null) are skipped, nothing is said for an empty list
  const speak = (ids: string | null | undefined | (string | null | undefined)[]) => {
    const l = (Array.isArray(ids) ? ids : [ids]).filter(Boolean) as string[];
    return l.length ? Voice.say(BOOK, l, gender) : Promise.resolve(true);
  };
  const say = (ids: (string | null | undefined)[], delay = 500) => wait(delay).then(() => speak(ids));
  const show = (ls: (Line | null)[], cs: CardView[] = [], act: typeof action = null) => { setLines(ls.filter(Boolean) as Line[]); setCards(cs); setSel(null); setAction(act); };
  const asCards = (cs: GCard[], prefix: string) => shuffle(cs.map((c, i) => ({ key: prefix + i, text: c.text, id: c.id })));
  const go = (ph: Phase) => { Voice.stop(); onTapRef.current = () => {}; pickRef.current = () => {}; setChips(null); setAction(null); setCards([]); setSel(null); setPhase(ph); };
  const next = (label = 'التالي', ph: Phase) => setAction({ label, go: () => go(ph) });
  // a question's picture; with nothing to draw the stage shows the lesson's mark, quiet (no filler pictures)
  const qFig = (q: GQ | { q: Line; cards: GCard[] }): Fig => D.ask?.(q.q.text) ?? figFor(q.q.text, D.scene, undefined, D.noun) ?? { k: 'mark', text: D.mark };
  const rightOf = (cs: GCard[]) => cs.find(c => c.right)?.text ?? '';
  const afterTry = (i: number): Phase => (i + 1 < D.tryParts.length ? { k: 'try', i: i + 1 } : { k: 'challenge', i: 0 });

  // ---------------------------------------------------------------- a discovery step or task part: frames, counting, choosing
  const runFrames = (frames: Frame[], done: () => void, live: () => boolean) => {
    let i = 0;
    const step = async () => {
      if (!live()) return;
      const f = frames[i]; setFig(f.fig);
      if (i === frames.length - 1) { onTapRef.current = () => {}; done(); return; }
      if (f.auto) { onTapRef.current = () => {}; await wait(f.auto); i++; void step(); return; }
      onTapRef.current = () => { onTapRef.current = () => {}; i++; void step(); };
    };
    void step();
  };
  const runCount = (s: Extract<Step, { k: 'count' }>, done: () => void, live: () => boolean) => {
    const on: number[] = [];
    const base = { k: 'groups' as const, img: s.img, n: s.n, per: s.per, inner: s.inner, cols: s.cols };
    const all = Array.from({ length: s.n }, (_, i) => i);
    setFig({ ...base, on: [], tap: all, eq: s.eq ? '' : undefined });
    onTapRef.current = t => {
      const i = +t.slice(1); if (on.includes(i)) return; on.push(i);
      const left = all.filter(x => !on.includes(x));
      setFig({ ...base, on: [...on], tap: left, eq: s.eq?.(on.length) });
      if (!left.length) { onTapRef.current = () => {}; void wait(900).then(() => { if (!live()) return; if (s.after) runFrames(s.after, done, live); else done(); }); }
    };
  };
  const runChoose = (s: Extract<Step, { k: 'choose' }>, done: () => void, base: Line[]) => {
    setFig(s.fig);
    const cs = shuffle(s.cards.map((c, i) => ({ key: 'h' + i, text: c.text, id: null as string | null })));
    let miss = 0;
    show([...base, L(null, s.q)], cs);
    pickRef.current = k => {
      const c = s.cards[+k.slice(1)];
      if (c.right) { Sfx.play('correct'); pickRef.current = () => {}; setCards(x => x.map(y => ({ ...y, state: y.key === k ? 'right' : 'off' }))); setFig(s.then); setLines([...base, filled(s.q, c.text)]); done(); return; }
      miss++; setCards(x => x.map(y => (y.key === k ? { ...y, state: 'faded' } : miss >= 2 && s.cards[+y.key.slice(1)].right ? { ...y, state: 'glow' } : y)));
      // recorded phrases, so the words on the screen are the words she hears: try again; then the lit card is the help
      const say1 = miss >= 2 ? PH.hint : PH.again;
      setLines([...base, L(null, s.q), say1]); void speak(say1.id);
    };
  };
  // number tasks: three candidates at a time; a wrong card fades, a second wrong lights the right one
  const runPicks = (seq: { fig: (vals: string[]) => Fig; want: string; pool: string[] }[], done: () => void, base: Line[]) => {
    const vals: string[] = [];
    let calm = 0;                                                      // a quick second touch after a right card is ignored
    const ask = (j: number) => {
      if (j >= seq.length) { pickRef.current = () => {}; setFig(seq[seq.length - 1].fig([...vals, '§'])); setLines(base); setCards([]); done(); return; }   // no cards left to touch once every box is filled
      const s = seq[j]; setFig(s.fig(vals));
      const cand = shuffle([s.want, ...shuffle(s.pool.filter(v => v !== s.want)).slice(0, 2)]);
      let miss = 0;
      setLines(base); setCards(cand.map(v => ({ key: 'n' + v, text: v, id: null })));
      pickRef.current = k => {
        if (Date.now() < calm) return;
        const v = k.slice(1);
        if (v === s.want) { vals.push(v); rec(LESSON + '-جرب', true, 'lesson'); calm = Date.now() + 350; Voice.stop(); ask(j + 1); return; }
        miss++; rec(LESSON + '-جرب', false, 'lesson');
        setCards(x => x.map(y => (y.key === k ? { ...y, state: 'faded' } : miss >= 2 && y.text === s.want ? { ...y, state: 'glow' } : y)));
        // a short, kind word (recorded): try again; on the second miss the right card lights up as the help
        const say1 = miss >= 2 ? PH.hint : PH.again;
        setLines([...base, say1]); void speak(say1.id);
      };
    };
    ask(0);
  };
  const runPart = (part: Part, done: () => void, live: () => boolean, base: Line[]) => {
    switch (part.k) {
      case 'count': show(base); runCount(part, done, live); return;
      case 'taps': show(base); runFrames(part.frames, done, live); return;
      case 'choose': runChoose(part, done, base); return;
      case 'order': {
        const sorted = [...part.values].sort((a, b) => a - b).map(AR);
        runPicks(sorted.map((want, j) => ({ want, pool: sorted.slice(j), fig: v => ({ k: 'order', slots: sorted.map((_, i) => (v[i] && v[i] !== '§' ? v[i] : null)) }) })), done, base);
        return;
      }
      case 'column': {
        const res = part.op === '+' ? part.a + part.b : part.a - part.b, digits = String(res).split('').reverse();
        runPicks(digits.map((d, i) => ({ want: AR(+d), pool: Array.from({ length: 10 }, (_, n) => AR(n)),
          fig: v => ({ k: 'column', a: part.a, b: part.b, op: part.op, shown: v.filter(x => x !== '§').length, focus: i, carry: part.op === '+', borrow: part.op === '−' }) })), done, base);
        return;
      }
      case 'place': {
        const ds = String(part.number).split('').map(d => AR(+d)), num = AR(part.number);
        runPicks(ds.map((want, i) => ({ want, pool: ds, fig: v => ({ k: 'place', number: num, digits: [0, 1, 2].map(j => (v[j] && v[j] !== '§' ? v[j] : null)), focus: i }) })), done, base);
        return;
      }
      case 'words': {
        // put named cards in order (days, months): the next one is chosen from three of those left
        runPicks(part.items.map((want, j) => ({ want, pool: part.items.slice(j),
          fig: v => ({ k: 'strip', items: part.items.map((_, i) => (v[i] && v[i] !== '§' ? v[i] : null)), focus: j, lit: v[v.length - 1] === '§' ? part.items.map((_, i) => i) : [] }) })), done, base);
        return;
      }
      case 'sort': {
        // each picture to its basket: the right basket and up to two others
        runPicks(part.items.map(it => ({ want: it.want, pool: part.bins, fig: () => it.fig })), done, base);
        return;
      }
      case 'table': {
        const rows = Array.from({ length: 10 }, (_, i) => part.n * (i + 1));
        runPicks(part.blanks.map((b, j) => ({ want: AR(rows[b]), pool: rows.map(AR),
          fig: v => ({ k: 'table', n: part.n, rows: rows.map((p, i) => { const bi = part.blanks.indexOf(i); return bi < 0 || bi < v.filter(x => x !== '§').length ? p : null; }), focus: part.blanks[j] }) })), done, base);
        return;
      }
    }
  };

  // ---------------------------------------------------------------- each phase starts here
  useEffect(() => {
    let alive = true; const live = () => alive;
    if (phase.k !== 'done') useMastery.getState().resumeAt(pid, BOOK, LESSON, stageOf(phase));
    (async () => {
      switch (phase.k) {
        case 'predict':
          setFig(D.scene); show([L0.predict.q], asCards(L0.predict.cards, 'p'));
          await say([STAGE_PH[0], PH.predict.id, L0.predict.q.id]); break;
        case 'disc': {
          const d = L0.discover[phase.i], st = D.disc[phase.i], iid = instrFor(d.instr, st), instr = instrLine(iid);
          const done = async () => {
            if (!live()) return;
            await wait(600); if (!live()) return;
            show(d.more ? [d.card, d.more] : [d.card]); await speak(d.card.id); if (!live()) return;
            next('التالي', phase.i === 0 ? { k: 'disc', i: 1 } : { k: 'try', i: 0 });
          };
          runPart(st, done, live, instr ? [instr] : []);
          await say(phase.i === 0 ? [STAGE_PH[1], iid] : [iid], 300); break;
        }
        case 'try': {
          const part = D.tryParts[phase.i], iid = instrFor(L0.try.instr, part), instr = instrLine(iid);
          const done = async () => {
            if (!live()) return;
            await wait(700); if (!live()) return;
            setLines(ls => ls.filter(l => l !== instr));
            if (phase.i + 1 < D.tryParts.length) { next('التالي', afterTry(phase.i)); return; }
            Sfx.play('correct');
            if (L0.try.result) { show([L0.try.result]); await speak(L0.try.result.id); }
            if (live()) next('التالي', afterTry(phase.i));
          };
          runPart(part, done, live, instr ? [instr] : []);
          await say(phase.i === 0 ? [STAGE_PH[2], iid] : [iid], 300); break;
        }
        case 'challenge': {
          const q = L0.challenge[phase.i]; wrongs.current = 0; easier.current = false;
          setFig(qFig(q)); show([q.q], asCards(q.cards, 'c'));
          const instr = q.form.startsWith('أكمل') ? PH.complete.id : PH.choose.id;
          await say(phase.i === 0 ? [STAGE_PH[3], instr, q.q.id] : [instr, q.q.id]); break;
        }
        case 'extra-offer':
          // text only (no recording): the two choices are spelled out, and the buttons say what each does
          show([L(null, '{أجبتَ|أجبتِ} عن كل الأسئلة من أول مرة!'), L(null, 'هل {تريد|تريدين} تحدّيًا إضافيًا؟')]); break;
        case 'extra': {
          const x = L0.extra!; setFig(qFig(x)); show([x.q], asCards(x.cards, 'x'));
          await say([x.q.id]); break;
        }
        case 'mastery': {
          const qi = roundCurrent(phase.r); if (qi == null) break;     // an empty round goes on to the recall (effect below)
          const q = L0.challenge[qi]; wrongs.current = 0; setFig(qFig(q));
          // after repeated misses the question is asked with two cards: the right one and one other
          const easy = roundEasy(phase.r), wrong = shuffle(q.cards.filter(c => !c.right))[0], right = q.cards.find(c => c.right)!;
          show([q.q], easy && wrong ? shuffle([{ key: 'm0', text: right.text, id: right.id }, { key: 'm1', text: wrong.text, id: wrong.id }]) : asCards(q.cards, 'm'));
          const intro = !roundIntro.current; roundIntro.current = true;
          await say(intro ? [PH.mastery.id, q.q.id] : [q.q.id]); break;
        }
        case 'sentence': {
          const s = L0.recall.sentence;
          // the lesson's mark, unless it is one of the words to put in order (then the lesson's picture)
          setFig(s.chips.some(w => w.includes(D.mark)) ? D.scene : { k: 'mark', text: D.mark });
          // never dealt already in order
          let left = shuffle(s.chips.map((w, k) => ({ k, w })));
          for (let t = 0; t < 8 && left.every((c, i) => c.w === s.chips[i]); t++) left = shuffle(left);
          setChips({ done: [], left, miss: null }); show([PH.sentence]);
          await say([STAGE_PH[4], PH.sentence.id]); break;
        }
        case 'missing': {
          const m = L0.recall.missing;
          // its own picture, else the lesson's mark (never a copy of the sentence, never a mark that is one of the answers)
          setFig(D.ask?.(m.q.text) ?? figFor(m.q.text, D.scene, undefined, D.noun) ?? (m.cards.some(c => c.text.includes(D.mark)) ? D.scene : { k: 'mark', text: D.mark }));
          show([PH.missing, m.q], asCards(m.cards, 'k'));
          await say([PH.missing.id, m.q.id]); break;
        }
        case 'puzzle':
          setFig(D.scene);
          show([L0.predict.solution], L0.predict.cards.map((c, i) => ({ key: 'p' + i, text: c.text, id: c.id, state: c.right ? 'right' : 'off' })));
          await say([PH.puzzle.id, L0.predict.solution.id]); if (!alive) return;
          next('التالي', L0.family ? { k: 'family' } : { k: 'done' }); break;
        case 'family':
          show([L(null, 'مهمة مع الأسرة (اختيارية):'), L0.family!], [], { label: 'التالي', go: () => go({ k: 'done' }) });
          await say([L0.family!.id]); break;
        case 'done':
          useMastery.getState().complete(pid, BOOK, LESSON);
          Sfx.play('lesson-done'); setLines([]); setCards([]); setAction({ label: 'رجوع للكتاب', go: () => { Voice.stop(); back('cbook'); } });
          await say([PH.end.id], 400); break;
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // ---------------------------------------------------------------- the recall sentence: touch the words in order
  const onChip = (k: number) => {
    if (!chips) return;
    const c = chips.left.find(x => x.k === k), sc = L0.recall.sentence.chips;
    if (!c) return;
    // an equation reads both ways («٢ × ٤ = ٤ × ٢», «١٥ = ٣ × ٥»): either side may come first
    const orders = sc.length === 3 && sc[1] === '=' ? [sc, [sc[2], '=', sc[0]]] : [sc];
    const ok = orders.some(o => chips.done.every((w, i) => o[i] === w) && o[chips.done.length] === c.w);
    // not the next word: the chip fades and a short recorded word asks to try again
    if (!ok) { setChips({ ...chips, miss: k }); setLines([PH.sentence, PH.again]); void speak(PH.again.id); return; }
    const done = [...chips.done, c.w], left = chips.left.filter(x => x.k !== k);
    setChips({ done, left, miss: null }); setLines([PH.sentence]);
    if (!left.length) {
      rec(LESSON + '-تذكر-جملة', true, 'lesson'); Sfx.play('correct'); setLines([L(null, '{أحسنتَ|أحسنتِ}!')]);
      const line = L0.recall.sentence.line;
      void speak(line.id).then(() => next('التالي', { k: 'missing' }));
    }
  };

  // ---------------------------------------------------------------- answering a question
  const judge = async (key: string) => {
    if (judging.current) return;
    judging.current = true; setSel(null);
    try { await judgeNow(key); } finally { judging.current = false; }
  };
  const judgeNow = async (key: string) => {
    if (phase.k === 'predict') {
      // a guess is never scored, but the answer is honest: the right card lights, a different pick is set aside, and the
      // solution line is shown and said before the discovery starts
      const c = cards.find(x => x.key === key)!; setPrediction(c.text);
      const isRight = (t: string) => !!L0.predict.cards.find(y => y.text === t)?.right;
      setCards(cs => cs.map(x => ({ ...x, state: isRight(x.text) ? 'right' : x.key === key ? 'faded' : 'off' })));
      setLines([L(null, isRight(c.text) ? '{توقّعتَ|توقّعتِ} جيدًا!' : 'ليس هذا. نكتشف السبب الآن.'), L0.predict.solution]);
      // a picture that asked with “؟” now shows the answer
      const ans = (L0.predict.cards.find(y => y.right)?.text ?? '').split(' ')[0];
      setFig(f => (f && f.k === 'tags' && f.per === '؟' && ans ? { ...f, per: ans } : f));
      await speak(L0.predict.solution.id);
      next('التالي', { k: 'disc', i: 0 }); return;
    }
    const pick = cards.find(x => x.key === key)!;
    const pool: GCard[] = phase.k === 'challenge' ? L0.challenge[phase.i].cards : phase.k === 'mastery' ? L0.challenge[roundCurrent(phase.r) ?? 0].cards
      : phase.k === 'extra' ? L0.extra!.cards : L0.recall.missing.cards;
    const card = pool.find(c => c.text === pick.text)!;
    if (phase.k === 'challenge') return challengeAnswer(L0.challenge[phase.i], card, key);
    if (phase.k === 'mastery') {
      // every question must be answered right, unaided, once: right at the first touch closes it; right after the hint, or
      // a shown answer, sends it to the end of the round (roundAfter); with two cards a right first touch closes it too
      const q = L0.challenge[roundCurrent(phase.r)!], easy = roundEasy(phase.r); rec(q.qid, !!card.right, 'mastery');
      if (card.right) {
        const outcome = wrongs.current === 0 ? 'unaided' : 'aided', r = roundAfter(phase.r, outcome);
        Sfx.play('correct'); setCards(cs => cs.map(x => ({ ...x, state: x.key === key ? 'right' : 'off' })));
        setLines(outcome === 'unaided' ? solvedLines(q, card.text) : [...solvedLines(q, card.text), PH.later]);
        setFig(f => solvedFig(f, card.text)); await speak(q.explain.id); nextRound(r); return;
      }
      wrongs.current++;
      if (wrongs.current >= 2 || easy) {
        // the answer is shown as teaching, and the question comes back later in the round
        setCards(cs => cs.map(x => ({ ...x, state: pool.find(c => c.text === x.text)?.right ? 'right' : x.key === key ? 'faded' : 'off' })));
        setFig(f => solvedFig(f, rightOf(pool))); setLines([PH.answer, ...solvedLines(q, rightOf(pool)), PH.later]);
        await speak([PH.answer.id!, q.explain.id ?? '']); nextRound(roundAfter(phase.r, 'shown')); return;
      }
      // first miss: the reason for this card and the hint; the card fades and she chooses again
      setCards(cs => cs.map(x => (x.key === key ? { ...x, state: 'faded' } : x)));
      setLines([q.q, card.reply ?? PH.again, q.hint]); setFig(f => ({ ...f, hint: true }));
      await speak([(card.reply ?? PH.again).id ?? '', q.hint.id ?? '']); return;
    }
    const qid = phase.k === 'extra' ? L0.extra!.qid : L0.recall.missing.qid;
    rec(qid, !!card.right, phase.k === 'extra' ? 'extra' : 'lesson');
    setCards(cs => cs.map(x => ({ ...x, state: pool.find(c => c.text === x.text)?.right ? 'right' : x.key === key ? 'faded' : 'off' })));
    setFig(f => solvedFig(f, rightOf(pool), false));
    if (card.right) Sfx.play('correct');
    const after: Phase = phase.k === 'extra' ? { k: 'sentence' } : { k: 'puzzle' };
    if (phase.k === 'extra') { const ex = L0.extra!.explain; if (ex) { setLines([L0.extra!.q, ex]); if (ex.id) await speak(ex.id); } }
    else {
      const full = filled(L0.recall.missing.q, rightOf(pool));
      if (card.right) setLines([L(null, '{أحسنتَ|أحسنتِ}!'), full]);
      else { setLines([L(null, 'ليس هذا.'), PH.answer, full]); await speak(PH.answer.id!); }
    }
    next('التالي', after);
  };
  const challengeAnswer = async (q: GQ, card: GCard, key: string) => {
    if (phase.k !== 'challenge') return;
    const last = L0.challenge.length - 1;
    rec(q.qid, !!card.right, 'challenge');
    if (card.right) {
      // only a right first touch with every card is unaided; anything else comes back in the mastery round
      if (!unaided({ right: true, wrongsBefore: wrongs.current, easier: easier.current })) { firstTryAll.current = false; if (!needMastery.current.includes(phase.i)) needMastery.current.push(phase.i); }
      Sfx.play('correct'); setFig(f => solvedFig(f, card.text));
      setCards(cs => cs.map(x => ({ ...x, state: x.key === key ? 'right' : 'off' })));
      setLines(solvedLines(q, card.text)); await speak(q.explain.id);
      const nx: Phase = phase.i < last ? { k: 'challenge', i: phase.i + 1 } : firstTryAll.current && L0.extra ? { k: 'extra-offer' }
        : { k: 'mastery', r: roundStart(needMastery.current) };
      next('التالي', nx); return;
    }
    wrongs.current++; firstTryAll.current = false;
    if (!needMastery.current.includes(phase.i)) needMastery.current.push(phase.i);
    if (wrongs.current === 1) {
      setCards(cs => cs.map(x => (x.key === key ? { ...x, state: 'faded' } : x))); setSel(null);
      setFig(f => ({ ...f, hint: true })); setLines([q.q, card.reply ?? PH.again, q.hint]);
      await speak([card.reply?.id ?? PH.again.id!, q.hint.id ?? '']); return;
    }
    if (!easier.current) {
      easier.current = true;
      setCards(cs => cs.map(x => (x.key === key ? { ...x, state: 'faded' } : x.text === rightOf(q.cards) ? { ...x, state: 'glow' } : x))); setSel(null);
      setLines([q.q, card.reply ?? PH.again, q.hint]); await speak([card.reply?.id ?? PH.again.id!, q.hint.id ?? '']); return;
    }
    setCards(cs => cs.map(x => ({ ...x, state: x.text === rightOf(q.cards) ? 'right' : x.key === key ? 'faded' : 'off' })));
    setFig(f => solvedFig(f, rightOf(q.cards)));
    setLines([PH.answer, ...solvedLines(q, rightOf(q.cards))]); await speak([PH.answer.id!, q.explain.id ?? '']);
    next('التالي', phase.i < last ? { k: 'challenge', i: phase.i + 1 } : { k: 'mastery', r: roundStart(needMastery.current) });
  };
  const nextRound = (r: Round) => next('التالي', roundDone(r) ? { k: 'sentence' } : { k: 'mastery', r });
  // a mastery round with nothing to repeat goes straight to the recall
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (phase.k === 'mastery' && roundDone(phase.r)) go({ k: 'sentence' }); }, [phase]);

  const cur = stageOf(phase), done = phase.k === 'done';
  const taskCards = (phase.k === 'disc' || phase.k === 'try');
  const doneLine = useMemo(() => g(wrongs.current || !firstTryAll.current ? '{حاولتَ|حاولتِ} مرة أخرى {فنجحتَ|فنجحتِ}. هكذا يتعلّم الأذكياء.' : D.praise, gender),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [done]);
  return (
    <div className="screen cl-screen" dir="rtl">
      <header className="cl-top">
        <button className="cl-exit" aria-label="خروج من الدرس" onClick={() => { if (review) { Voice.stop(); useApp.getState().go('cbook'); return; } setConfirmExit(true); }}>
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <ol className={'cl-stages' + (review ? ' rv-stages' : '')} aria-label="مراحل الدرس">
          {STAGES.map((s, i) => <li key={s} className={i < cur || done ? 'done' : i === cur ? 'now' : ''}>
            {review ? <button onClick={() => { Voice.stop(); useJump.getState().jump(LESSON, i); }}><span className="dot" />{g(s, gender)}</button>
              : <><span className="dot" />{g(s, gender)}</>}
          </li>)}
        </ol>
        <ReviewBar id={LESSON} />
      </header>
      <main className="cl-stage">
        {!done && <GFig fig={fig} label={D.label} onTap={t => onTapRef.current(t)} />}
        {done && (
          <motion.div className="cl-done" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
            <div className={'cl-done-mark' + ([...D.mark].length <= 2 ? ' gl-medal' + ([...D.mark].length === 2 ? ' two' : '') : '')}>{D.mark === '>' || D.mark === '<' || D.mark === '=' ? <SignIcon sign={D.mark} /> : <Num text={D.mark} />}</div>
            <p className="cl-done-line">{doneLine}</p>
            <p className="cl-done-learned"><Num text={g('{تعلّمتَ|تعلّمتِ}: ', gender) + L0.recall.sentence.chips.join(' ')} /></p>
          </motion.div>
        )}
      </main>
      <section className="cl-panel" aria-live="polite">
        {prediction && phase.k === 'puzzle' && <p className="cl-note">{g('{توقّعتَ|توقّعتِ}: ', gender)}<Num text={prediction} /></p>}
        {lines.map((l, i) => <Say key={i + (l.id ?? l.text)} book={BOOK} line={l} gender={gender} kind={i === lines.length - 1 && lines.length > 1 && cards.length === 0 ? 'big' : 'q'} />)}
        {chips && (
          <div className="gl-sentence">
            <p className="gl-built">{chips.done.length ? <Num text={chips.done.join(' ')} /> : '…'}</p>
            <div className={'cards n' + Math.max(2, chips.left.length)}>
              {chips.left.map(c => <button key={c.k} className={'ccard' + (chips.miss === c.k ? ' faded' : '')} onClick={() => onChip(c.k)}><Num text={c.w} /></button>)}
            </div>
          </div>
        )}
        {cards.length > 0 && (
          <Cards book={BOOK} cards={cards} gender={gender} selected={sel} numeric={cards.every(c => isNum(c.text))}
            onSelect={k => { if (taskCards) { pickRef.current(k); return; } setSel(k); }}
            onAnswer={k => void judge(k)} />
        )}
        {phase.k === 'extra-offer' && (
          <div className="cl-choice"><button className="cbtn ghost" onClick={() => go({ k: 'extra' })}>تحدٍّ إضافي</button></div>
        )}
      </section>
      <footer className="cl-action">
        {sel && !taskCards ? <button className="cbtn" onClick={() => void judge(sel)}>تأكيد</button>
          : action ? <button className="cbtn" onClick={() => action.go()}>{action.label}</button>
          : phase.k === 'extra-offer' ? <button className="cbtn" onClick={() => go({ k: 'sentence' })}>نكمل الدرس</button>
          : <span className="cl-wait" aria-hidden />}
      </footer>
      <AnimatePresence>
        {confirmExit && (
          <motion.div className="cl-modal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="cl-modal-box">
              <p>{g('نخرج من الدرس؟ في المرّة القادمة نكمل من المرحلة الّتي {وصلتَ|وصلتِ} إليها.', gender)}</p>
              <button className="cbtn" onClick={() => setConfirmExit(false)}>نكمّل الدرس</button>
              <button className="cbtn ghost" onClick={() => { Voice.stop(); useApp.getState().go('cbook'); }}>نخرج</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

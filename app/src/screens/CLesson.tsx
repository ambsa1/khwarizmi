// A curriculum lesson (new system): الصف الثاني · الرياضيات · د01 «العشرات حتى ١٠٠».
// Five stages (توقّع، اكتشف، جرّب، تحدَّ، تذكّر) by 11-السياسة-الموحدة.md and 12-الدروس-التجريبية.md, built on the shared
// stage core, the narrator (voice.ts) and the mastery log (every answer is recorded with its ctx).
// Grade 2: every shown line with a voice is read automatically half a second after it appears, and has «اسمع تاني».
// Fixed layout (02-سجل-الأساليب.md ١-٢ ج): top bar · stage · question/cards area · action bar, 100dvh, never scrolls.
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useProfile, useApp } from '../state/store';
import { back } from '../ui/nav';
import { StageView } from '../explainer/StageView';
import { createD01Stage, COL } from '../explainer/scenes/g2-math/d01-stage';
import { AR } from '../explainer/core';
import { BOOK_ID, D01, type Card, type ChallengeQ } from '../school/curriculum/g2-math';
import { Cards, Say, type CardView, type Line } from '../school/cui';
import { Num } from '../school/digits';
import { Voice, loadVoiceIndex } from '../school/voice';
import { Sfx } from '../school/sfx';
import { g } from '../school/book';
import { useMastery, recordOf } from '../school/masteryStore';
import { resumeStage } from '../school/masteryRecord';
import { roundAfter, roundCurrent, roundDone, roundEasy, roundStart, unaided, type Ctx, type Round } from '../school/mastery';
import { usePrefersReduced } from '../ui/kit';
import { GLesson } from './GLesson';
import { GExam } from './GExam';
import { ReviewBar, useJump, useReview } from '../school/review';
import '../styles/g2-logic.css';

const BOOK = BOOK_ID, LESSON = D01.id;
// the stage names are imperatives: boy and girl forms
const STAGES = ['{توقّع|توقّعي}', '{اكتشف|اكتشفي}', '{جرّب|جرّبي}', '{تحدَّ|تحدَّي}', '{تذكّر|تذكّري}'];
const SFX = ['correct', 'lesson-done'];   // the only sounds: a right answer and the end (owner decision 2026-12-06)
const L = (id: string | null, text: string): Line => ({ id, text });
const PH = { predict: L('ث-توقع', 'قبل أن نكتشف… ما رأيكم؟ نختار جوابًا.'), count: L('ث-نعد-معا', 'نعدّ معًا.'), touch: L('ث-اكتشف-لمس', 'نلمس الجزء المضيء.'),
  drag: L('ث-سحب', 'نسحب البطاقة إلى مكانها.'), order: L('ث-رتب', 'نرتّب البطاقات بالترتيب الصحيح.'), example: L('ث-مثال', 'نتابع المثال خطوة خطوة.'),
  turn: L('ث-دورنا', 'الآن دورنا. نحلّ الخطوة التالية.'), choose: L('ث-اختر', 'نختار الإجابة الصحيحة.'), complete: L('ث-أكمل', 'نكمل الجملة بالبطاقة المناسبة.'),
  again: L('ث-محاولة', 'لنحاول مرة أخرى.'), hint: L('ث-تلميح', 'هذه مساعدة صغيرة.'), answer: L('ث-الجواب', 'هذا هو الجواب الصحيح.'),
  mastery: L('ث-اتقان', 'جولة الإتقان: نعيد الأسئلة التي احتاجت أكثر من محاولة.'), missing: L('ث-تذكر-ناقصة', 'نكمل كل فكرة بالكلمة الناقصة.'),
  puzzle: L('ث-رجوع-لغز', 'نعود إلى السؤال الأول. ما الجواب الآن؟'), next: L('ث-التالي', 'هيّا إلى الخطوة التالية.'), end: L('ث-انتهى-درس', 'انتهى الدرس.'),
  later: L(null, 'نعود إلى هذا السؤال بعد قليل.') };   // text only: said after an answer was shown in the mastery round
const STAGE_PH = ['ث-مرحلة-توقع', 'ث-مرحلة-اكتشف', 'ث-مرحلة-جرب', 'ث-مرحلة-تحد', 'ث-مرحلة-تذكر'];
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

type Phase =
  | { k: 'predict' } | { k: 'me' } | { k: 'together' } | { k: 'you' } | { k: 'board' }
  | { k: 'demo' } | { k: 'order'; dir: 'asc' | 'desc' }
  | { k: 'challenge'; i: number } | { k: 'extra-offer' } | { k: 'extra' } | { k: 'mastery'; r: Round }
  | { k: 'core' } | { k: 'missing' } | { k: 'puzzle' } | { k: 'family' } | { k: 'done' };
const stageOf = (p: Phase) => (p.k === 'predict' ? 0 : ['me', 'together', 'you', 'board'].includes(p.k) ? 1 : ['demo', 'order'].includes(p.k) ? 2
  : ['challenge', 'extra-offer', 'extra', 'mastery'].includes(p.k) ? 3 : 4);
/** a lesson left in the middle continues at the start of the stage it reached (never past the recall, never at the end) */
const STAGE_START: Phase[] = [{ k: 'predict' }, { k: 'me' }, { k: 'demo' }, { k: 'challenge', i: 0 }, { k: 'core' }];

/** the lesson screen of the book: د01 is hand-built here, every later lesson runs from data (GLesson), the exams in GExam */
export function CLesson() {
  const stage = useApp(s => s.school.stage);
  if (stage?.startsWith('امتحان')) return <GExam />;
  if (stage && stage !== 'د01') return <GLesson />;
  return <CLesson01 />;
}

function CLesson01() {
  const p = useProfile();
  const [ready, setReady] = useState(false);
  useEffect(() => { void Sfx.preload(SFX); loadVoiceIndex(BOOK).then(() => setReady(true)); return () => Voice.stop(); }, []);
  const review = useReview(), jump = useJump(s => (s.lesson === LESSON ? s : null));
  if (!p || !ready) return <div className="screen cl-screen"><div className="book-loading" /></div>;
  return <Run key={jump?.n ?? 0} pid={p.id} gender={p.gender} start={jump ? jump.stage : review ? 0 : null} review={review} />;
}

function Run({ pid, gender, start, review }: { pid: string; gender: 'm' | 'f'; start: number | null; review: boolean }) {
  const reduced = usePrefersReduced();
  const t0 = useRef(performance.now());
  const answered = useRef(new Set<string>());     // questions answered in this sitting (firstTry)
  const rec = (qid: string, correct: boolean, ctx: Ctx) => {
    const first = !answered.current.has(qid); answered.current.add(qid);
    useMastery.getState().answer(pid, { book: BOOK, lesson: LESSON, qid, correct, firstTry: first, ctx });
  };
  const [boardDone, setBoardDone] = useState(false);
  const stage = useMemo(() => createD01Stage(i => onSackRef.current(i), done => setBoardDone(done)), []);
  const { ctl } = stage;
  const clock = () => (reduced ? 1e4 : (performance.now() - t0.current) / 1000);
  const [phase, setPhase] = useState<Phase>(() => STAGE_START[start ?? resumeStage(recordOf(pid), BOOK, LESSON, 4)]);
  const [lines, setLines] = useState<Line[]>([]);       // what the question area shows now (question, reply, hint…)
  const [cards, setCards] = useState<CardView[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [action, setAction] = useState<{ label: string; go: () => void } | null>(null);
  const [prediction, setPrediction] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [, setTick] = useState(0);
  const judging = useRef(false);   // re-render after the stage model changes (shelf)
  const firstTryAll = useRef(true);
  const needMastery = useRef<number[]>([]);
  const wrongs = useRef(0);
  const easier = useRef(false);    // this asking dropped to two cards
  const roundIntro = useRef(false); // «جولة الإتقان» is said once, before its first question
  const onSackRef = useRef<(i: number) => void>(() => {});
  // developer review only (?dev=1&tap=ms): touches the sacks one after another, to walk the discovery
  useEffect(() => {
    const q = new URLSearchParams(location.search), ms = q.get('dev') === '1' ? +(q.get('tap') ?? 0) : 0;
    if (!(ms >= 300)) return;
    let k = 0;
    const t = setInterval(() => onSackRef.current(k++ % 10), ms);
    return () => clearInterval(t);
  }, []);
  const say = (ids: (string | null)[], delay = 500) => wait(delay).then(() => Voice.say(BOOK, ids.filter(Boolean) as string[], gender));
  const show = (ls: Line[], cs: CardView[] = [], act: typeof action = null) => { setLines(ls); setCards(cs); setSel(null); setAction(act); };
  const asCards = (cs: Card[], prefix: string) => shuffle(cs.map((c, i) => ({ key: prefix + i, text: c.text, id: c.id })));
  const go = (ph: Phase) => { Voice.stop(); setPhase(ph); };

  // ---------------------------------------------------------------- each phase starts here
  useEffect(() => {
    let live = true;
    const st = stageOf(phase);
    if (phase.k !== 'done') useMastery.getState().resumeAt(pid, BOOK, LESSON, st);
    (async () => {
      switch (phase.k) {
        case 'predict':
          ctl.mode('predict');
          show([D01.predict.q], asCards(D01.predict.cards, 'p'));
          await say([STAGE_PH[0], PH.predict.id, D01.predict.q.id]); break;
        case 'me':
          ctl.mode('discover');
          show([PH.count]);
          await say([STAGE_PH[1], PH.count.id], 300); if (!live) return;
          ctl.open(0);
          await wait(2900); if (!live) return;
          ctl.sym(AR(10), COL.tenText); show([D01.discover.me]);
          await Voice.say(BOOK, D01.discover.me.id!, gender); if (!live) return;
          await wait(500); go({ k: 'together' }); break;
        case 'together':
          ctl.setTappable([1]); show([PH.touch]);
          // one touch opens the sack (a quick second touch is ignored, it would start the next step twice)
          onSackRef.current = async i => { if (i !== 1) return; onSackRef.current = () => {}; ctl.setTappable([]); ctl.open(1); ctl.sym(AR(20), COL.tenText);
            show([D01.discover.together]); await Voice.say(BOOK, D01.discover.together.id!, gender); if (live) go({ k: 'you' }); };
          await say([PH.touch.id]); break;
        case 'you': {
          let n = 2; const left = new Set([2, 3, 4, 5, 6, 7, 8, 9]);
          ctl.setTappable([...left]); show([D01.discover.you]);
          onSackRef.current = async i => {
            if (!left.has(i)) return; left.delete(i); ctl.setTappable([...left]); ctl.open(i); n++;
            ctl.sym(AR(n * 10), COL.tenText); void Voice.say(BOOK, D01.countId(n * 10), gender);
            if (n === 10) { await wait(1300); show([D01.discover.card1]); await Voice.say(BOOK, D01.discover.card1.id!, gender);
              if (live) show([D01.discover.card1], [], { label: 'التالي', go: () => go({ k: 'board' }) }); }
          };
          await say([D01.discover.you.id]); break;
        }
        case 'board':
          ctl.mode('board'); show([PH.drag]); setBoardDone(false);
          await say([PH.drag.id]); break;
        case 'demo':
          ctl.mode('shelf'); show([PH.example]);
          await say([STAGE_PH[2], PH.order.id, PH.example.id], 300); if (!live) return;
          for (const [slot, v] of [[0, 10], [1, 20]] as const) { await wait(900); if (!live) return; ctl.shelfPut(slot, v); }
          await wait(700); if (live) go({ k: 'order', dir: 'asc' }); break;
        case 'order': {
          if (phase.dir === 'desc') { ctl.shelfClear(); }
          show([phase.dir === 'asc' ? PH.turn : PH.order]);
          await say([phase.dir === 'asc' ? PH.turn.id : PH.order.id]); break;
        }
        case 'challenge': {
          const q = D01.challenge[phase.i]; wrongs.current = 0; easier.current = false;
          ctl.mode(q.figure);
          show([q.q], asCards(q.cards, 'c'));
          const instr = q.form.startsWith('أكمل') ? PH.complete.id : PH.choose.id;
          await say(phase.i === 0 ? [STAGE_PH[3], instr, q.q.id] : [instr, q.q.id]); break;
        }
        case 'extra-offer':
          // text only (no recording): the two choices are spelled out, and the buttons say what each does
          show([L(null, '{أجبتَ|أجبتِ} عن كل الأسئلة من أول مرة!'), L(null, 'هل {تريد|تريدين} تحدّيًا إضافيًا؟')], [], null); break;
        case 'extra':
          ctl.mode('bags10'); show([D01.extra.q], asCards(D01.extra.cards, 'x'));
          await say([D01.extra.q.id]); break;
        case 'mastery': {
          const qi = roundCurrent(phase.r); if (qi == null) break;     // an empty round goes on to the recall (effect below)
          const q = D01.challenge[qi]; wrongs.current = 0; ctl.mode(q.figure);
          // after repeated misses the question is asked with two cards: the right one and one other
          const wrong = shuffle(q.cards.filter(c => !c.right))[0], right = q.cards.find(c => c.right)!;
          show([q.q], roundEasy(phase.r) && wrong ? shuffle([{ key: 'm0', text: right.text, id: right.id }, { key: 'm1', text: wrong.text, id: wrong.id }]) : asCards(q.cards, 'm'));
          const intro = !roundIntro.current; roundIntro.current = true;
          await say(intro ? [PH.mastery.id, q.q.id] : [q.q.id]); break;
        }
        case 'core':
          ctl.mode('blank'); ctl.sym(AR(100), COL.tenText);
          show([D01.recall.core.q], asCards(D01.recall.core.cards, 'r'));
          await say([STAGE_PH[4], D01.recall.core.q.id]); break;
        case 'missing':
          ctl.mode('tens-seq'); ctl.seq(['٤٠', '٥٠', '؟', '٧٠'], 2, '٦٠');
          show([PH.missing, D01.recall.missing.q], asCards(D01.recall.missing.cards, 'k'));
          await say([PH.missing.id, D01.recall.missing.q.id]); break;
        case 'puzzle':
          ctl.mode('recall'); ctl.sym(AR(100), COL.tenText);
          show([D01.predict.solution], D01.predict.cards.map((c, i) => ({ key: 'p' + i, text: c.text, id: c.id, state: c.right ? 'right' : 'off' })));
          await say([PH.puzzle.id, D01.predict.solution.id]); if (!live) return;
          setAction({ label: 'التالي', go: () => go({ k: 'family' }) }); break;
        case 'family':
          show([L(null, 'مهمة مع الأسرة (اختيارية):'), D01.family], [], { label: 'التالي', go: () => go({ k: 'done' }) });
          await say([D01.family.id]); break;
        case 'done':
          useMastery.getState().complete(pid, BOOK, LESSON);
          Sfx.play('lesson-done'); setLines([]); setCards([]); setAction({ label: 'رجوع للكتاب', go: () => { Voice.stop(); back('cbook'); } });
          await say([PH.end.id], 400); break;
      }
      void st;
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // board finished: 4 tens and 2 ones become ٤٢
  useEffect(() => {
    if (phase.k !== 'board' || !boardDone) return;
    (async () => { ctl.sym(AR(42), COL.ink); show([D01.discover.card2]); await Voice.say(BOOK, D01.discover.card2.id!, gender);
      setAction({ label: 'التالي', go: () => go({ k: 'demo' }) }); })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardDone]);

  // ---------------------------------------------------------------- the order task (try): three candidates at a time
  // the same three cards stay until the right one is placed: a wrong card fades, a second wrong lights the right one
  const [orderMiss, setOrderMiss] = useState<number[]>([]);
  const placedN = phase.k === 'order' ? ctl.model.shelf.filter(v => v != null).length : -1;
  const orderBase = useMemo(() => {
    if (phase.k !== 'order') return [] as number[];
    const placed = new Set(ctl.model.shelf.filter(v => v != null) as number[]);
    const seq = phase.dir === 'asc' ? [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] : [100, 90, 80, 70, 60, 50, 40, 30, 20, 10];
    const next = seq.find(v => !placed.has(v)); if (next == null) return [];
    return shuffle([next, ...shuffle(seq.filter(v => v !== next && !placed.has(v))).slice(0, 2)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, placedN]);
  useEffect(() => setOrderMiss([]), [orderBase]);
  const orderNext = phase.k === 'order' ? (phase.dir === 'asc' ? [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] : [100, 90, 80, 70, 60, 50, 40, 30, 20, 10])[Math.max(0, placedN)] : 0;
  const orderCands: CardView[] = orderBase.map(v => ({ key: 'o' + v, text: AR(v), id: null,
    state: orderMiss.includes(v) ? 'faded' : orderMiss.length >= 2 && v === orderNext ? 'glow' : undefined }));
  const onOrder = async (k: string) => {
    if (phase.k !== 'order') return;
    const m = ctl.model, v = +k.slice(1), seq = phase.dir === 'asc' ? [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] : [100, 90, 80, 70, 60, 50, 40, 30, 20, 10];
    const slot = m.shelf.findIndex(x => x == null), right = seq[slot] === v;
    rec('د01-جرب-ترتيب', right, 'lesson');
    if (!right) {
      const why = slot === 0 ? (phase.dir === 'asc' ? 'نبدأ بالأصغر.' : 'نبدأ بالأكبر.')
        : phase.dir === 'asc' ? `بعد ${AR(seq[slot - 1])} نزيد عشرة.` : `بعد ${AR(seq[slot - 1])} ننقص عشرة.`;
      setOrderMiss(ms => [...ms, v]); if (orderMiss.length >= 1) ctl.hint();
      setLines([phase.dir === 'asc' ? PH.turn : PH.order, L(null, 'ليس كذلك. ' + why)]); return;
    }
    ctl.shelfPut(slot, v); setLines([phase.dir === 'asc' ? PH.turn : PH.order]); setSel(null); setCards(c => [...c]); setTick(n => n + 1);
    if (slot === 9) {
      await wait(500);
      if (phase.dir === 'asc') { Sfx.play('correct'); setLines([D01.tryResult]); await Voice.say(BOOK, D01.tryResult.id!, gender);
        setAction({ label: 'التالي', go: () => go({ k: 'order', dir: 'desc' }) }); }
      else { Sfx.play('correct'); setLines([L(null, 'رتّبنا العشرات من ١٠٠ إلى ١٠.')]); setAction({ label: 'التالي', go: () => go({ k: 'challenge', i: 0 }) }); }
    }
  };

  // ---------------------------------------------------------------- answering a question
  const judge = async (key: string) => {
    if (judging.current) return;       // one answer at a time (no double taps while the narrator speaks)
    judging.current = true; setSel(null);
    try { await judgeNow(key); } finally { judging.current = false; }
  };
  const judgeNow = async (key: string) => {
    const idx = +key.slice(1);
    // predictions are never judged
    if (phase.k === 'predict') {
      // a guess is never scored, but the answer is honest: the right card lights, a different pick is set aside, and the
      // solution line is shown and said before the discovery starts
      const c = cards.find(x => x.key === key)!; setPrediction(c.text);
      const isRight = (t: string) => !!D01.predict.cards.find(y => y.text === t)?.right;
      setCards(cs => cs.map(x => ({ ...x, state: isRight(x.text) ? 'right' : x.key === key ? 'faded' : 'off' })));
      setLines([L(null, isRight(c.text) ? '{توقّعتَ|توقّعتِ} جيدًا!' : 'ليس هذا. نكتشف السبب الآن.'), D01.predict.solution]);
      await say([D01.predict.solution.id], 200);
      setAction({ label: 'التالي', go: () => go({ k: 'me' }) }); return;
    }
    const pick = cards.find(x => x.key === key)!;
    const pool: Card[] = phase.k === 'challenge' || phase.k === 'mastery' ? D01.challenge[phase.k === 'challenge' ? phase.i : roundCurrent(phase.r) ?? 0].cards
      : phase.k === 'extra' ? D01.extra.cards : phase.k === 'core' ? D01.recall.core.cards : D01.recall.missing.cards;
    const card = pool.find(c => c.text === pick.text)!; void idx;
    if (phase.k === 'challenge') return challengeAnswer(D01.challenge[phase.i], card, key);
    if (phase.k === 'mastery') {
      // every question must be answered right, unaided, once: right at the first touch closes it; right after the hint, or
      // a shown answer, sends it to the end of the round (roundAfter); with two cards a right first touch closes it too
      const q = D01.challenge[roundCurrent(phase.r)!]; rec(q.qid, !!card.right, 'mastery');
      if (card.right) {
        const outcome = wrongs.current === 0 ? 'unaided' : 'aided', r = roundAfter(phase.r, outcome);
        Sfx.play('correct'); setCards(cs => cs.map(x => ({ ...x, state: x.key === key ? 'right' : 'off' }))); ctl.solved();
        setLines(outcome === 'unaided' ? [q.explain] : [q.explain, PH.later]);
        await Voice.say(BOOK, q.explain.id!, gender); nextRound(r); return;
      }
      wrongs.current++;
      if (wrongs.current >= 2 || roundEasy(phase.r)) {
        // the answer is shown as teaching, and the question comes back later in the round
        setCards(cs => cs.map(x => ({ ...x, state: pool.find(c => c.text === x.text)?.right ? 'right' : x.key === key ? 'faded' : 'off' }))); ctl.solved();
        setLines([PH.answer, q.explain, PH.later]);
        await Voice.say(BOOK, [PH.answer.id!, q.explain.id!], gender); nextRound(roundAfter(phase.r, 'shown')); return;
      }
      // first miss: the reason for this card and the hint; the card fades and she chooses again
      setCards(cs => cs.map(x => (x.key === key ? { ...x, state: 'faded' } : x)));
      setLines([q.q, card.reply ?? PH.again, q.hint]); ctl.hint(); await Voice.say(BOOK, [(card.reply ?? PH.again).id!, q.hint.id!], gender); return;
    }
    // extra challenge and recall: right -> next; not right -> show the right answer and why (light ladder: retrieval, not a test)
    const qid = phase.k === 'extra' ? D01.extra.qid : phase.k === 'core' ? D01.recall.core.qid : D01.recall.missing.qid;
    rec(qid, !!card.right, phase.k === 'extra' ? 'extra' : 'lesson');
    setCards(cs => cs.map(x => ({ ...x, state: pool.find(c => c.text === x.text)?.right ? 'right' : x.key === key ? 'faded' : 'off' }))); ctl.solved();
    if (card.right) Sfx.play('correct');
    const after = phase.k === 'extra' ? { k: 'core' } as Phase : phase.k === 'core' ? { k: 'missing' } as Phase : { k: 'puzzle' } as Phase;
    if (phase.k === 'extra') { setLines([D01.extra.q, D01.extra.explain]); await Voice.say(BOOK, D01.extra.explain.id!, gender); }
    else if (!card.right) { setLines([lines[lines.length - 1], PH.answer]); await Voice.say(BOOK, PH.answer.id!, gender); }
    setAction({ label: 'التالي', go: () => go(after) });
  };

  const challengeAnswer = async (q: ChallengeQ, card: Card, key: string) => {
    if (phase.k !== 'challenge') return;
    rec(q.qid, !!card.right, 'challenge');
    if (card.right) {
      // only a right first touch with every card is unaided; anything else comes back in the mastery round
      if (!unaided({ right: true, wrongsBefore: wrongs.current, easier: easier.current })) { firstTryAll.current = false; if (!needMastery.current.includes(phase.i)) needMastery.current.push(phase.i); }
      Sfx.play('correct'); ctl.solved(); setCards(cs => cs.map(x => ({ ...x, state: x.key === key ? 'right' : 'off' })));
      setLines([q.q, q.explain]); await Voice.say(BOOK, q.explain.id!, gender);
      const nx: Phase = phase.i < D01.challenge.length - 1 ? { k: 'challenge', i: phase.i + 1 } : firstTryAll.current ? { k: 'extra-offer' }
        : { k: 'mastery', r: roundStart(needMastery.current) };
      setAction({ label: 'التالي', go: () => go(nx) }); return;
    }
    wrongs.current++; firstTryAll.current = false;
    if (!needMastery.current.includes(phase.i)) needMastery.current.push(phase.i);
    if (wrongs.current === 1) {
      // first wrong: the reply for THIS card says why, a visual hint lights the right part, the card fades
      setCards(cs => cs.map(x => (x.key === key ? { ...x, state: 'faded' } : x))); setSel(null);
      ctl.hint(); setLines([q.q, card.reply ?? PH.again, q.hint]);
      await Voice.say(BOOK, [card.reply?.id ?? PH.again.id!, q.hint.id!], gender); return;
    }
    if (!easier.current) {
      // second wrong: the easier question (the right card and this last idea), the hint stays above
      easier.current = true;
      const right = q.cards.find(c => c.right)!;
      setCards(shuffle([{ key: 'e0', text: right.text, id: right.id }, { key: 'e1', text: card.text, id: card.id }])); setSel(null);
      setLines([q.hint, q.q]); await Voice.say(BOOK, [PH.hint.id!, q.hint.id!, q.q.id!], gender); return;
    }
    // wrong in the easier question: the right card lights with the reason
    setCards(cs => cs.map(x => ({ ...x, state: x.text === q.cards.find(c => c.right)!.text ? 'right' : x.key === key ? 'faded' : 'off' }))); ctl.solved();
    setLines([q.q, PH.answer, q.explain]); await Voice.say(BOOK, [PH.answer.id!, q.explain.id!], gender);
    setAction({ label: 'التالي', go: () => go(phase.i < D01.challenge.length - 1 ? { k: 'challenge', i: phase.i + 1 } : { k: 'mastery', r: roundStart(needMastery.current) }) });
  };
  const nextRound = (r: Round) => setAction({ label: 'التالي', go: () => go(roundDone(r) ? { k: 'core' } : { k: 'mastery', r }) });
  // a mastery round with nothing to repeat goes straight to recall
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (phase.k === 'mastery' && roundDone(phase.r)) go({ k: 'core' }); }, [phase]);

  const cur = stageOf(phase);
  const showCards = phase.k === 'order' ? orderCands : cards;
  const done = phase.k === 'done';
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
        {!done && <StageView scene={stage.scene} clock={clock} label="دكّان التمر" />}
        {done && (
          <motion.div className="cl-done" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
            <div className="cl-done-mark"><Num text={AR(100)} /></div>
            <p className="cl-done-line">{g(wrongs.current || !firstTryAll.current ? D01.praiseRetry : D01.praise, gender)}</p>
            <p className="cl-done-learned"><Num text={g('{تعلّمتَ|تعلّمتِ}: عشر عشرات تساوي مئة، ونعدّ بالعشرات حتى ١٠٠.', gender)} /></p>
          </motion.div>
        )}
      </main>
      <section className="cl-panel" aria-live="polite">
        {prediction && phase.k === 'puzzle' && <p className="cl-note">{g('{توقّعتَ|توقّعتِ}: ', gender)}<Num text={prediction} /></p>}
        {lines.map((l, i) => <Say key={i + (l.id ?? l.text)} book={BOOK} line={l} gender={gender} kind={i === lines.length - 1 && lines.length > 1 && cards.length === 0 ? 'big' : 'q'} />)}
        {showCards.length > 0 && (
          <Cards book={BOOK} cards={showCards} gender={gender} selected={sel} numeric={showCards.every(c => /^[٠-٩]+$/.test(c.text))}
            onSelect={k => { if (phase.k === 'order') { void onOrder(k); return; } setSel(k); }}
            onAnswer={k => void judge(k)} />
        )}
        {phase.k === 'extra-offer' && (
          <div className="cl-choice">
            <button className="cbtn ghost" onClick={() => go({ k: 'extra' })}>تحدٍّ إضافي</button>
          </div>
        )}
      </section>
      <footer className="cl-action">
        {sel && phase.k !== 'order' ? <button className="cbtn" onClick={() => void judge(sel)}>تأكيد</button>
          : action ? <button className="cbtn" onClick={() => { action.go(); }}>{action.label}</button>
          : phase.k === 'extra-offer' ? <button className="cbtn" onClick={() => go({ k: 'core' })}>نكمل الدرس</button>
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

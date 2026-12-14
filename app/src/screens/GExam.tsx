// The exams of الصف الثاني · الرياضيات (examPlan, owner decision 2026-12-13): the first exam asks one question from each of
// the 11 lessons of trip 1; the second (final) asks one from each of the 11 lessons of trip 2 and one review question
// from trip 1 (the weakest lesson / the one asked longest ago: reviewRotation), last. The questions of a lesson are its
// exam-bank questions and its review-bank questions, minus any that repeat a question of the lesson itself word for word;
// a question the child has not seen comes first, otherwise the one seen longest ago (pickExam), so a retake does not
// repeat the last sitting while the lesson has another. Every question and card is read aloud (grade 2). No right/wrong
// during the exam; a short rest after question 6; at the end, the score, the lessons to review («راجعني» comes from the
// exam answers in the mastery log), and the missed questions with their right answer. The sitting is saved (examSat).
import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp, useProfile } from '../state/store';
import { back } from '../ui/nav';
import { AR } from '../explainer/core';
import { BOOK_ID, D01, GRADE, LESSONS, LESSON_NAMES } from '../school/curriculum/g2-math';
import { loadLessons, type ExamQ, type GData } from '../school/curriculum/g2-data';
import { Cards, Say, type CardView, type Line } from '../school/cui';
import { Num } from '../school/digits';
import { GFig, examFig, type Fig } from '../school/gfig';
import { Voice, loadVoiceIndex } from '../school/voice';
import { Sfx } from '../school/sfx';
import { g } from '../school/book';
import { useMastery, recordOf, statesOf } from '../school/masteryStore';
import { RULES, bookTitle, examPlan, pickExam, reviewRotation, type Grade, type Title } from '../school/mastery';
import '../styles/g2-logic.css';
import { ReviewBar, useReview } from '../school/review';

const BOOK = BOOK_ID;
const L = (id: string | null, text: string): Line => ({ id, text });
const START = L('ث-امتحان-بداية', 'نبدأ الامتحان. نقرأ كل سؤال جيدًا.');
const REVIEW = L('ث-امتحان-راجع', 'اقتربنا كثيرًا! نراجع هذه الدروس، ثم نحاول مرة أخرى.');
// below half the questions «اقتربنا كثيرًا» would not be true: a plain line, text only (no clip says it)
const REVIEW_LOW = L(null, 'نراجع هذه الدروس معًا، ثم نحاول مرة أخرى.');
const NEAR = 0.5;
const MISSED = L('ث-امتحان-مراجعة-غلط', 'نراجع الأسئلة التي احتاجت مساعدة.');
const LIT = L('ث-الجواب', 'هذا هو الجواب الصحيح.');   // the recorded phrase, said under the lit card in the review
// the pass line of each exam: the first is half the book, the second the whole book
const PASS = { 1: '{أكملتَ|أكملتِ} نصف الطريق بعقلٍ حاضر.', 2: '{أكملتَ|أكملتِ} الكتاب كلّه بعقلٍ حاضر!' } as const;
// the title of the book (2-الدروس-التفاعلية.md: «اللقب»), earned by passing the final exam; never taken back
const TITLE_NAME = '{فارس الأرقام|فارسة الأرقام}';
const TITLE_LINE = '{نلتَ|نلتِ} لقب {فارس الأرقام|فارسة الأرقام}! بالحساب الصحيح نبني بلدنا.';
const DEGREE: Record<Exclude<Title, 'none'>, string> = { bronze: 'برونزي', silver: 'فضي', gold: 'ذهبي' };
const REST_AFTER = 6;
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const lessonName = (id: string) => LESSON_NAMES[+id.slice(1) - 1] ?? id;
/** a picture with its answer filled in (the boxes of a column sum get every digit of the result) */
const solvedFig = (f: Fig, answer?: string): Fig => (f.k === 'column' ? { ...f, shown: 9, answer } : { ...f, answer });

/** Arabic counted noun for 1-12+ with Eastern digits: «سؤال واحد»، «سؤالان»، «٣ أسئلة»، «١١ سؤالًا». */
export function countAr(n: number, w: { one: string; two: string; few: string; many: string }): string {
  if (n === 1) return w.one + ' واحد';
  if (n === 2) return w.two;
  const pct = n % 100;
  return `${AR(n)} ${pct >= 3 && pct <= 10 ? w.few : w.many}`;
}
const QUESTIONS = { one: 'سؤال', two: 'سؤالان', few: 'أسئلة', many: 'سؤالًا' };

/** question text compared without spaces, punctuation, marks or the blank's shape (a blank at the end = «…:») */
const norm = (t: string) => t.replace(/_{2,}/g, '□').replace(/[\u064B-\u0652\u0640\s.,،؛:؟?!…«»"'()\-]/g, '').replace(/□$/, '');

/** every question a lesson may ask in an exam: its exam-bank and review-bank questions, none that the lesson itself asks (challenge, extra, prediction, recall) */
export function examPool(d: GData): ExamQ[] {
  const challenge = new Map<string, Set<string>>([[D01.id, new Set(D01.challenge.map(q => norm(q.q.text)))]]);
  for (const l of d.lessons) challenge.set(l.id, new Set(l.challenge.map(q => norm(q.q.text))));
  // the optional extra question is lesson practice too: never an exam question
  for (const l of d.lessons) if (l.extra?.q?.text) challenge.get(l.id)!.add(norm(l.extra.q.text));
  challenge.get(D01.id)!.add(norm(D01.extra.q.text));
  // the prediction and the recall questions are asked in the lesson too: never an exam question either
  for (const l of d.lessons) [l.predict?.q?.text, l.recall?.missing?.q?.text].forEach(t => { if (t) challenge.get(l.id)!.add(norm(t)); });
  [D01.predict.q.text, D01.recall.core.q.text, D01.recall.missing.q.text].forEach(t => challenge.get(D01.id)!.add(norm(t)));
  const all: ExamQ[] = [...d.exam, ...d.lessons.flatMap(l => l.bank.map(b => ({ qid: b.qid, lesson: l.id, form: 'مراجعة', q: b.q, cards: b.cards, examSkip: b.examSkip })))]
    .filter(q => !q.examSkip);
  const seen = new Set<string>();
  return all.filter(q => {
    const t = q.lesson + '|' + norm(q.q.text);
    if (challenge.get(q.lesson)?.has(norm(q.q.text)) || seen.has(t) || q.cards.filter(c => c.right).length !== 1) return false;
    seen.add(t); return true;
  });
}

/** the questions of a sitting (examPlan + pickExam); a lesson with no question left is skipped, never invented */
export function examQuestions(d: GData, pid: string, trip: 1 | 'final'): ExamQ[] {
  const rec = recordOf(pid), attempts = rec.attempts.filter(a => a.book === BOOK);
  const t1 = LESSONS.filter(l => l.trip === 1).map(l => l.id);
  const order = trip === 'final' ? reviewRotation(t1, statesOf(rec, BOOK, LESSONS), attempts) : [];
  const slots = examPlan(LESSONS, trip, RULES.examCap[GRADE as Grade], order);
  const pool = examPool(d);
  const ids = pickExam(slots, pool.map(q => ({ qid: q.qid, lesson: q.lesson })), attempts);
  return ids.map(id => pool.find(q => q.qid === id)).filter((q): q is ExamQ => !!q);
}

type Phase = { k: 'intro' } | { k: 'q'; i: number } | { k: 'rest' } | { k: 'result' } | { k: 'missed'; j: number };

export function GExam() {
  const p = useProfile();
  const trip = useApp(s => (s.school.stage === 'امتحان2' ? 2 : 1)) as 1 | 2;
  const [qs, setQs] = useState<ExamQ[] | null>(null);
  const [qsTrip, setQsTrip] = useState(trip);
  useEffect(() => {
    if (!p) return;
    setQs(null);
    void Sfx.preload(['exam-pass']);
    Promise.all([loadVoiceIndex(BOOK), loadLessons()]).then(([, d]) => { setQs(examQuestions(d, p.id, trip === 2 ? 'final' : 1)); setQsTrip(trip); });
    return () => Voice.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip]);
  if (!p || !qs || qsTrip !== trip) return <div className="screen cl-screen"><div className="book-loading" /></div>;
  return <Run key={trip} pid={p.id} gender={p.gender} qs={qs} trip={trip} />;
}

function Run({ pid, gender, qs, trip }: { pid: string; gender: 'm' | 'f'; qs: ExamQ[]; trip: 1 | 2 }) {
  const reviewMode = useReview();
  const [phase, setPhase] = useState<Phase>({ k: 'intro' });
  const [cards, setCards] = useState<CardView[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const answers = useRef<{ q: ExamQ; right: boolean; picked: string }[]>([]);
  const [title, setTitle] = useState<Title>('none');
  const [confirmExit, setConfirmExit] = useState(false);
  const answeredQ = useRef(-1);   // the question already answered: a fast second touch never answers the next one
  const speak = (ids: (string | null | undefined)[]) => { const l = ids.filter(Boolean) as string[]; return l.length ? Voice.say(BOOK, l, gender) : Promise.resolve(true); };
  const q = phase.k === 'q' ? qs[phase.i] : phase.k === 'missed' ? answers.current.filter(a => !a.right)[phase.j]?.q : null;

  useEffect(() => {
    let live = true;
    (async () => {
      if (phase.k === 'intro') { await new Promise(r => setTimeout(r, 400)); if (live) await speak([START.id]); }
      if (phase.k === 'q') {
        const it = qs[phase.i];
        setCards(shuffle(it.cards.map((c, i) => ({ key: 'e' + i, text: c.text, id: c.id })))); setSel(null);
        await new Promise(r => setTimeout(r, 400)); if (live) await speak([it.q.id]);
      }
      if (phase.k === 'result') {
        const s = answers.current.filter(a => a.right).length / answers.current.length;
        if (s >= RULES.bronze) Sfx.play('exam-pass');
        else if (s >= NEAR) await speak([REVIEW.id]);
      }
      if (phase.k === 'missed') {
        const a = answers.current.filter(x => !x.right)[phase.j];
        if (!a) return;
        setCards(a.q.cards.map((c, i) => ({ key: 'm' + i, text: c.text, id: c.id, state: c.right ? 'right' : c.text === a.picked ? 'faded' : 'off' })));
        await speak(phase.j === 0 ? [MISSED.id, a.q.q.id, LIT.id] : [a.q.q.id, LIT.id]);
      }
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const answer = (key: string) => {
    if (phase.k !== 'q' || answeredQ.current === phase.i) return;
    const it = qs[phase.i], pick = cards.find(c => c.key === key), card = pick && it.cards.find(c => c.text === pick.text);
    if (!card) return;
    answeredQ.current = phase.i; setSel(null); setCards([]);
    Voice.stop();
    useMastery.getState().answer(pid, { book: BOOK, lesson: it.lesson, qid: it.qid, correct: !!card.right, firstTry: true, ctx: 'exam' });
    answers.current.push({ q: it, right: !!card.right, picked: card.text });
    const n = phase.i + 1;
    if (n >= qs.length) {
      const right = answers.current.filter(a => a.right).length;
      useMastery.getState().examSat(pid, { book: BOOK, trip: trip === 2 ? 'final' : 1, qids: qs.map(x => x.qid), score: right / qs.length });
      if (trip === 2) {
        const rec = recordOf(pid);
        const finals = rec.exams.filter(e => e.book === BOOK && e.trip === 'final').map(e => e.score);
        const t = bookTitle({ states: statesOf(rec, BOOK, LESSONS), finalBest: finals.length ? Math.max(...finals) : null, sealPassed: !!rec.seal[BOOK]?.passed });
        useMastery.getState().title(pid, BOOK, t);
        setTitle(recordOf(pid).titles[BOOK] ?? 'none');
      }
      setPhase({ k: 'result' }); return;
    }
    setPhase(n === REST_AFTER ? { k: 'rest' } : { k: 'q', i: n });
  };

  const right = answers.current.filter(a => a.right).length, total = qs.length;
  const pass = total > 0 && right / total >= RULES.bronze;
  const toReview = useMemo(() => [...new Set(answers.current.filter(a => !a.right).map(a => a.q.lesson))],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase.k === 'result']);
  const missedN = answers.current.filter(a => !a.right).length;
  // in the exam only the layouts of the book (columns, two numbers to compare, a sequence): no counting aids, no filler
  // the book's own layouts and a word problem's holders, never a cue before the answer (examFig)
  const fig: Fig | null = q ? examFig(q.q.text) : null;
  const head = trip === 2 ? 'الامتحان الثاني' : 'الامتحان الأول';
  // the title line only when a title was really earned; otherwise the pass line of this exam
  const titled = phase.k === 'result' && pass && trip === 2 && title !== 'none';
  const num = phase.k === 'q' ? phase.i + 1 : phase.k === 'rest' ? REST_AFTER : total;
  // the intro: how many questions, and where they come from (exam 2: trip 2, then review from trip 1)
  const fromTrip2 = qs.filter(x => LESSONS.find(l => l.id === x.lesson)?.trip === 2).length, review = total - fromTrip2;
  const intro = trip === 2 && review > 0
    ? `${countAr(total, QUESTIONS)}: سؤال من كل درس من دروس الرحلة الثانية، ${review === 1 ? 'وسؤال للمراجعة' : review === 2 ? 'وسؤالان للمراجعة' : `و${countAr(review, QUESTIONS)} للمراجعة`} من الرحلة الأولى.`
    : `${countAr(total, QUESTIONS)}: سؤال من كل درس.`;
  // the question number as a small label (never a big number in the picture area, which looked like part of the question)
  const chip = phase.k === 'q' ? `السؤال ${AR(phase.i + 1)} من ${AR(total)}` : phase.k === 'missed' ? `نراجع ${AR(phase.j + 1)} من ${AR(missedN)}` : null;

  return (
    <div className={'screen cl-screen ge-screen' + ((phase.k === 'q' || phase.k === 'missed') && !fig ? ' ge-nofig' : '')} dir="rtl">
      <header className="cl-top">
        <button className="cl-exit" aria-label="خروج من الامتحان" onClick={() => { if (!reviewMode && (phase.k === 'q' || phase.k === 'rest')) { setConfirmExit(true); return; } Voice.stop(); back('cbook'); }}>
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <h1 className="cx-title">{head}</h1>
        {(phase.k === 'q' || phase.k === 'rest') && <span className="cx-bar" aria-label={`السؤال ${AR(num)} من ${AR(total)}`}><i style={{ width: `${(num / total) * 100}%` }} /></span>}
        <ReviewBar id={trip === 2 ? 'امتحان2' : 'امتحان1'} />
      </header>
      <main className="cl-stage">
        {(phase.k === 'q' || phase.k === 'missed') && fig && <GFig fig={phase.k === 'missed' ? solvedFig(fig, q!.cards.find(c => c.right)?.text) : fig} label={head} />}
        {phase.k !== 'q' && phase.k !== 'missed' && (
          <motion.div className="cl-done" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}>
            {phase.k === 'intro' && <><div className="cl-done-mark"><Num text={AR(total)} /></div><p className="cl-done-line"><Num text={intro} /></p></>}
            {/* «٦ من ١١» in words (a slash read as a fraction) */}
            {phase.k === 'rest' && <><div className="cl-done-mark ge-count"><Num text={`${AR(REST_AFTER)} من ${AR(total)}`} /></div><p className="cl-done-line">{g('استراحة قصيرة. {تنفّس|تنفّسي} ثم نكمل.', gender)}</p></>}
            {phase.k === 'result' && <>
              <div className="cl-done-mark ge-count"><Num text={`${AR(right)} من ${AR(total)}`} /></div>
              {titled && <motion.div className="ge-title" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                <span className="ge-title-name">{g(TITLE_NAME, gender)}</span>
                <span className={'ge-title-degree ' + title}>{DEGREE[title]}</span>
              </motion.div>}
              <p className="cl-done-line">{titled ? g(TITLE_LINE, gender) : pass ? g(PASS[trip], gender) : g((total > 0 && right / total >= NEAR ? REVIEW : REVIEW_LOW).text, gender)}</p>
              {toReview.length > 0 && <p className="cl-done-learned">{'نراجع: ' + toReview.map(lessonName).join('، ')}</p>}
            </>}
          </motion.div>
        )}
      </main>
      <section className="cl-panel" aria-live="polite">
        {phase.k === 'intro' && <Say book={BOOK} line={START} gender={gender} />}
        {chip && <p className="ge-qchip"><Num text={chip} /></p>}
        {q && <Say book={BOOK} line={q.q} gender={gender} />}
        {phase.k === 'missed' && <Say book={BOOK} line={LIT} gender={gender} kind="note" />}
        {(phase.k === 'q' || phase.k === 'missed') && cards.length > 0 && (
          <Cards book={BOOK} cards={cards} gender={gender} selected={sel} numeric={cards.every(c => /^[٠-٩]+$/.test(c.text))}
            onSelect={k => phase.k === 'q' && setSel(k)} onAnswer={answer} />
        )}
      </section>
      <footer className="cl-action">
        {phase.k === 'intro' && <button className="cbtn" onClick={() => setPhase({ k: 'q', i: 0 })}>نبدأ</button>}
        {phase.k === 'q' && (sel ? <button className="cbtn" onClick={() => answer(sel)}>تأكيد</button> : <span className="cl-wait" aria-hidden />)}
        {phase.k === 'rest' && <button className="cbtn" onClick={() => setPhase({ k: 'q', i: REST_AFTER })}>نكمل</button>}
        {phase.k === 'result' && (missedN > 0
          ? <button className="cbtn" onClick={() => setPhase({ k: 'missed', j: 0 })}>نراجع الأسئلة</button>
          : <button className="cbtn" onClick={() => { Voice.stop(); back('cbook'); }}>رجوع للكتاب</button>)}
        {phase.k === 'missed' && (phase.j + 1 < missedN
          ? <button className="cbtn" onClick={() => setPhase({ k: 'missed', j: phase.j + 1 })}>التالي</button>
          : <button className="cbtn" onClick={() => { Voice.stop(); back('cbook'); }}>رجوع للكتاب</button>)}
      </footer>
      {confirmExit && (
        <div className="cl-modal" role="dialog" aria-modal="true">
          <div className="cl-modal-box">
            <p>{g('نخرج من الامتحان؟ {ستبدأ|ستبدئين} الامتحان من أوّله في المرّة القادمة.', gender)}</p>
            <button className="cbtn" onClick={() => setConfirmExit(false)}>نكمّل الامتحان</button>
            <button className="cbtn ghost" onClick={() => { Voice.stop(); back('cbook'); }}>نخرج</button>
          </div>
        </div>
      )}
    </div>
  );
}

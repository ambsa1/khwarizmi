// The exam of a trip (الصف الثاني · الرياضيات): one question per lesson of the trip (examBlueprint fitted to the grade's
// sitting cap), chosen from the exam bank so a question seen lately is not repeated (pickQuestions). Every question and
// card is read aloud (grade 2). No right/wrong during the exam; a short rest after question 6; at the end, the score,
// the lessons to review («راجعني» comes from the exam answers in the mastery log), and the missed questions with their
// right answer. The sitting is saved (examSat). Sounds: only the pass.
import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp, useProfile } from '../state/store';
import { back } from '../ui/nav';
import { AR } from '../explainer/core';
import { BOOK_ID, GRADE, LESSONS, LESSON_NAMES } from '../school/curriculum/g2-math';
import { loadLessons, type ExamQ } from '../school/curriculum/g2-data';
import { Cards, Say, type CardView, type Line } from '../school/cui';
import { GFig, figFor, type Fig } from '../school/gfig';
import { Voice, loadVoiceIndex } from '../school/voice';
import { Sfx } from '../school/sfx';
import { g } from '../school/book';
import { useMastery, recordOf, statesOf } from '../school/masteryStore';
import { RULES, bookTitle, examBlueprint, fitExam, pickQuestions, type Grade, type Title } from '../school/mastery';
import { clock } from '../school/masteryStore';

const BOOK = BOOK_ID;
const L = (id: string | null, text: string): Line => ({ id, text });
const START = L('ث-امتحان-بداية', 'نبدأ الامتحان. نقرأ كل سؤال جيدًا.');
const REVIEW = L('ث-امتحان-راجع', 'اقتربنا كثيرًا! نراجع هذه الدروس، ثم نحاول مرة أخرى.');
const MISSED = L('ث-امتحان-مراجعة-غلط', 'نراجع الأسئلة التي احتاجت مساعدة.');
const PASS = '{أكملتَ|أكملتِ} نصف الطريق بعقلٍ حاضر.';
// the title of the book (2-الدروس-التفاعلية.md: «اللقب»), earned by passing the final exam; never taken back
const TITLE_NAME = '{فارس الأرقام|فارسة الأرقام}';
const TITLE_LINE = '{نلتَ|نلتِ} لقب {فارس الأرقام|فارسة الأرقام}! بالحساب الصحيح نبني بلدنا.';
const DEGREE: Record<Exclude<Title, 'none'>, string> = { bronze: 'برونزي', silver: 'فضي', gold: 'ذهبي' };
const REST_AFTER = 6;
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const lessonName = (id: string) => LESSON_NAMES[+id.slice(1) - 1] ?? id;
const blank: Fig = { k: 'eq', text: '؟' };

/** the questions of a sitting: one per lesson of the trip, never one seen in the last week when another is there */
export function examQuestions(bank: ExamQ[], pid: string, trip: 1 | 2 | 'final'): ExamQ[] {
  const slots = fitExam(examBlueprint(LESSONS, trip, { from2: 6, from1: 2 }), RULES.examCap[GRADE as Grade]);
  const pool = bank.map(q => ({ qid: q.qid, lesson: q.lesson }));
  const rec = recordOf(pid);
  const ids = pickQuestions(slots, pool, rec.attempts.filter(a => a.book === BOOK), clock.now(), RULES.reuseAfterDays);
  // a slot with nothing left unseen takes the question of that lesson seen longest ago (the bank has two per lesson)
  return ids.map((id, i) => bank.find(q => q.qid === id) ?? bank.find(q => q.lesson === slots[i])!).filter(Boolean);
}

type Phase = { k: 'intro' } | { k: 'q'; i: number } | { k: 'rest' } | { k: 'result' } | { k: 'missed'; j: number };

export function GExam() {
  const p = useProfile();
  const trip = useApp(s => (s.school.stage === 'امتحان2' ? 2 : 1)) as 1 | 2;
  const [qs, setQs] = useState<ExamQ[] | null>(null);
  useEffect(() => {
    if (!p) return;
    void Sfx.preload(['exam-pass']);
    Promise.all([loadVoiceIndex(BOOK), loadLessons()]).then(([, d]) => setQs(examQuestions(d.exam, p.id, trip === 2 ? 'final' : 1)));
    return () => Voice.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip]);
  if (!p || !qs) return <div className="screen cl-screen"><div className="book-loading" /></div>;
  return <Run pid={p.id} gender={p.gender} qs={qs} trip={trip} />;
}

function Run({ pid, gender, qs, trip }: { pid: string; gender: 'm' | 'f'; qs: ExamQ[]; trip: 1 | 2 }) {
  const [phase, setPhase] = useState<Phase>({ k: 'intro' });
  const [cards, setCards] = useState<CardView[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const answers = useRef<{ q: ExamQ; right: boolean; picked: string }[]>([]);
  const [title, setTitle] = useState<Title>('none');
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
        else await speak([REVIEW.id]);
      }
      if (phase.k === 'missed') {
        const a = answers.current.filter(x => !x.right)[phase.j];
        if (!a) return;
        setCards(a.q.cards.map((c, i) => ({ key: 'm' + i, text: c.text, id: c.id, state: c.right ? 'right' : c.text === a.picked ? 'faded' : 'off' })));
        await speak(phase.j === 0 ? [MISSED.id, a.q.q.id] : [a.q.q.id]);
      }
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const answer = (key: string) => {
    if (phase.k !== 'q') return;
    const it = qs[phase.i], pick = cards.find(c => c.key === key)!, card = it.cards.find(c => c.text === pick.text)!;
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
  const pass = right / total >= RULES.bronze;
  const toReview = useMemo(() => [...new Set(answers.current.filter(a => !a.right).map(a => a.q.lesson))],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase.k === 'result']);
  const missedN = answers.current.filter(a => !a.right).length;
  // in the exam only the layouts of the book (columns, two numbers to compare, a sequence): no counting aids, no filler
  const qf: Fig | null = q ? figFor(q.q.text, blank) : null;
  const fig = qf && (qf.k === 'column' || qf.k === 'compare' || qf.k === 'seq') ? qf : null;
  const head = trip === 2 ? 'الامتحان الأخير' : 'الامتحان الأول';
  const titled = phase.k === 'result' && pass && trip === 2; // the degree shows once the lessons give one
  const num = phase.k === 'q' ? phase.i + 1 : phase.k === 'rest' ? REST_AFTER : total;

  return (
    <div className="screen cl-screen ge-screen" dir="rtl">
      <header className="cl-top">
        <button className="cl-exit" aria-label="خروج من الامتحان" onClick={() => { Voice.stop(); back('cbook'); }}>
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <h1 className="cx-title">{head}</h1>
        {(phase.k === 'q' || phase.k === 'rest') && <span className="cx-bar" aria-label={`السؤال ${AR(num)} من ${AR(total)}`}><i style={{ width: `${(num / total) * 100}%` }} /></span>}
      </header>
      <main className="cl-stage">
        {(phase.k === 'q' || phase.k === 'missed') && fig && <GFig fig={phase.k === 'missed' ? { ...fig, answer: q!.cards.find(c => c.right)?.text } : fig} label={head} />}
        {(phase.k === 'q' || phase.k === 'missed') && !fig && <p className="ge-num">{phase.k === 'q' ? AR(phase.i + 1) : '✓'}</p>}
        {phase.k !== 'q' && phase.k !== 'missed' && (
          <motion.div className="cl-done" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}>
            {phase.k === 'intro' && <><div className="cl-done-mark">{AR(total)}</div><p className="cl-done-line">{g(`${AR(total)} أسئلة، من كل درس سؤال.`, gender)}</p></>}
            {phase.k === 'rest' && <><div className="cl-done-mark">{AR(REST_AFTER)} / {AR(total)}</div><p className="cl-done-line">{g('استراحة قصيرة. {تنفّس|تنفّسي} ثم نكمل.', gender)}</p></>}
            {phase.k === 'result' && <>
              <div className="cl-done-mark">{AR(right)} / {AR(total)}</div>
              {titled && <motion.div className="ge-title" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                <span className="ge-title-name">{g(TITLE_NAME, gender)}</span>
                {title !== 'none' && <span className={'ge-title-degree ' + title}>{DEGREE[title]}</span>}
              </motion.div>}
              <p className="cl-done-line">{titled ? g(TITLE_LINE, gender) : pass ? g(PASS, gender) : g(REVIEW.text, gender)}</p>
              {toReview.length > 0 && <p className="cl-done-learned">{'نراجع: ' + toReview.map(lessonName).join('، ')}</p>}
            </>}
          </motion.div>
        )}
      </main>
      <section className="cl-panel" aria-live="polite">
        {phase.k === 'intro' && <Say book={BOOK} line={START} gender={gender} />}
        {q && <Say book={BOOK} line={q.q} gender={gender} />}
        {phase.k === 'missed' && <Say book={BOOK} line={L(null, 'الجواب الصحيح مضيء.')} gender={gender} kind="note" />}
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
    </div>
  );
}

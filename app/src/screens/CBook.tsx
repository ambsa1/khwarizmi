// The path of a book in the new curriculum (الصف الثاني · الرياضيات): the first explainer, then the 22 lessons.
// Each lesson shows its mastery level (ما بدأ · تعرّف · متمكّن · متقن) and «راجعني» when it needs review; all from the
// mastery log (masteryStore). A NEW lesson opens only when the one before it is finished and the day rules allow it
// (newLessonGate: one new lesson per book a day, the daily cap, three «راجعني» badges); repeats are always open.
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp, useProfile } from '../state/store';
import { back } from '../ui/nav';
import { bookUrl, g, useProgress } from '../school/book';
import { Num, numNodes } from '../school/digits';
import { Sfx } from '../school/sfx';
import { useMastery, recordOf, statesOf, newLessonGate, GATE_MESSAGE, clock } from '../school/masteryStore';
import { LEVEL_NAMES, examUnlocked } from '../school/mastery';
import { BOOK_ID, GRADE, LESSONS, PATH, TITLE } from '../school/curriculum/g2-math';
import { AR } from '../explainer/core';
import '../styles/g2-logic.css';

/** the lock on a stage that cannot be opened yet (drawn, never an emoji) */
const Lock = () => (
  <span className="cb-lock" aria-hidden>
    <svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" /></svg>
  </span>
);

/** the book in two trips: trip 2 starts with the second explainer */
const CUT = PATH.findIndex(s => s.id === 'شرح2');
const TRIPS = [PATH.slice(0, CUT), PATH.slice(CUT)];

export function CBook() {
  const p = useProfile();
  useMastery(s => (p ? s.records[p.id] : undefined));            // re-render when the log changes
  const prog = useProgress(s => (p ? s.p[p.id]?.[BOOK_ID] : undefined)) ?? {};
  const dev = useProgress(s => s.dev);
  const [note, setNote] = useState<string | null>(null);
  if (!p) return null;
  const rec = recordOf(p.id);
  const states = statesOf(rec, BOOK_ID, LESSONS);
  const explained = !!prog['شرح1']?.done;
  // explainer 2 opens with the second trip: once every lesson of trip 1 is finished
  const trip1Done = LESSONS.every((l, li) => l.trip !== 1 || states[li].level > 0);
  const say = (s: string) => { setNote(s); Sfx.play('soft-pop'); window.setTimeout(() => setNote(n => (n === s ? null : n)), 3200); };

  // an exam opens when its trip is finished and the waiting days have passed (the daily review «مراجعة اليوم» is not built
  // yet, so until it is, the wait alone opens it); one sitting a day
  const examState = (trip: 1 | 2) => {
    const sits = rec.exams.filter(e => e.book === BOOK_ID && e.trip === (trip === 2 ? 'final' : 1));
    const best = sits.length ? Math.max(...sits.map(e => e.score)) : null;
    const tripDone = LESSONS.every((l, li) => l.trip !== trip || states[li].level > 0);
    const reviews = rec.reviewDone[BOOK_ID] ?? [];
    const open = tripDone && examUnlocked({ trip, lessons: LESSONS, completed: rec.completed[BOOK_ID] ?? {}, reviewDone: reviews.length ? reviews : [clock.now()], now: clock.now(), tzMin: clock.tz() });
    const today = sits.some(e => clock.day(e.ts) === clock.day());
    return { best, tripDone, open, today };
  };
  const open = (i: number) => {
    const s = PATH[i];
    if (s.kind === 'exam') {
      if (!s.built) { say('هذا الامتحان قريب!'); return; }
      const e = examState(s.trip ?? 1);
      if (!dev && !e.tripDone) { say('نكمل دروس الرحلة أولًا.'); return; }
      if (!dev && !e.open) { say('الامتحان يفتح بعد يومين من آخر درس.'); return; }
      if (!dev && e.today) { say('نعيد الامتحان غدًا.'); return; }
      Sfx.play('tap'); useApp.getState().openSchool(BOOK_ID, s.id, 'clesson'); return;
    }
    if (s.kind === 'explain') {
      if (s.id === 'شرح2' && !trip1Done && !dev) { say('نكمل دروس الرحلة الأولى أولًا.'); return; }
      Sfx.play('tap'); useApp.getState().openSchool(BOOK_ID, s.id, 'cexplain'); return;
    }
    const li = LESSONS.findIndex(l => l.id === s.lesson), state = states[li];
    if (state.level > 0) { Sfx.play('tap'); useApp.getState().openSchool(BOOK_ID, s.id, 'clesson'); return; }  // a repeat
    if (!s.built) { say('هذا الدرس قريب!'); return; }
    const prevDone = li === 0 ? explained : states[li - 1].level > 0;
    if (!prevDone && !dev) { say(li === 0 ? 'نشاهد الشرح الأول أولًا.' : 'نكمل الدرس الذي قبله أولًا.'); return; }
    const gate = newLessonGate(rec, BOOK_ID, GRADE, LESSONS);
    if (!gate.ok && !dev) { say(g(GATE_MESSAGE[gate.why], p.gender)); return; }
    Sfx.play('tap'); useApp.getState().openSchool(BOOK_ID, s.id, 'clesson');
  };

  return (
    <div className="screen cb-screen" dir="rtl">
      <header className="cl-top">
        <button className="back-btn cx-back" aria-label="رجوع" onClick={() => back('school')}>
          <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
        </button>
        {/* no «·» between the words: in Arabic digits text it looked like the zero «٠» */}
        <h1 className="cx-title">{TITLE} للصف الثاني</h1>
      </header>
      {note && <motion.p className="cb-note" role="status" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>{note}</motion.p>}
      <main className="cb-path">
        <div className="cb-cover">
          <img className="book-cover-big" src={bookUrl(BOOK_ID, 'cover.webp')} alt={`غلاف كتاب ${TITLE}`} draggable={false} />
          <div><h2>{TITLE}</h2><p>الصف الثاني</p></div>
        </div>
        {TRIPS.map((stages, t) => (
          <section key={t} className="cb-trip" aria-labelledby={'cb-trip-' + t}>
            <h2 className="cb-trip-head" id={'cb-trip-' + t}>{t === 0 ? 'الرحلة الأولى' : 'الرحلة الثانية'}</h2>
            {stages.map(s => { const i = PATH.indexOf(s);
            if (s.kind === 'exam') {
              const e = examState(s.trip ?? 1);
              // locked until the trip is finished and the waiting days have passed (a sitting today is not a lock: it reopens tomorrow)
              const locked = !dev && s.built && (!e.tripDone || !e.open);
              return (
                <button key={s.id} className={'cb-stage exam' + (e.best != null ? ' done' : e.open && s.built ? ' next' : '') + (s.built ? '' : ' soon') + (locked ? ' locked' : '')}
                  aria-label={locked ? `${s.name}، مقفول` : undefined} onClick={() => open(i)}>
                  <span className="cb-num" aria-hidden>★</span>
                  <span className="cb-name">{numNodes(s.name)}</span>
                  {e.best != null && <span className="cb-level l2"><Num text={AR(Math.round(e.best * 100))} />٪</span>}
                  {locked && <Lock />}
                </button>
              );
            }
            const li = s.kind === 'lesson' ? LESSONS.findIndex(l => l.id === s.lesson) : -1;
            const state = li >= 0 ? states[li] : null;
            // explainer 2 is next once the first trip is done (it comes before lesson 12, which does not wait for it)
            const done = s.kind === 'explain' ? !!prog[s.id]?.done : !!state && state.level > 0;
            const next = !done && (s.kind === 'explain' ? (s.id === 'شرح1' || trip1Done) : li === 0 ? explained : (states[li - 1]?.level ?? 0) > 0);
            // a stage that cannot be opened yet: dimmed, with a lock, and read as «مقفول» (the tap still says why)
            const locked = !dev && s.built && !done && !next;
            const cls = 'cb-stage' + (done ? ' done' : next && s.built ? ' next' : '') + (s.built ? '' : ' soon') + (s.kind === 'explain' ? ' explain' : '') + (locked ? ' locked' : '');
            return (
              <button key={s.id} className={cls} aria-label={locked ? `${s.name}، مقفول` : undefined} onClick={() => open(i)}>
                <span className="cb-num" aria-hidden>{s.kind === 'explain' ? '▶' : <Num text={AR(li + 1)} />}</span>
                <span className="cb-name">{numNodes(s.name)}</span>
                {state && state.level > 0 && <span className={'cb-level l' + state.level}>{LEVEL_NAMES[state.level]}</span>}
                {state?.review && <span className="cb-review">راجعني</span>}
                {s.kind === 'explain' && done && <span className="cb-level l1">{g('{شاهدتَه|شاهدتِه}', p.gender)}</span>}
                {locked && <Lock />}
              </button>
            );
            })}
          </section>
        ))}
      </main>
    </div>
  );
}

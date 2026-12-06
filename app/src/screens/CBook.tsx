// The path of a book in the new curriculum (الصف الثاني · الرياضيات): the first explainer, then the 22 lessons.
// Each lesson shows its mastery level (ما بدأ · تعرّف · متمكّن · متقن) and «راجعني» when it needs review; all from the
// mastery log (masteryStore). A NEW lesson opens only when the one before it is finished and the day rules allow it
// (newLessonGate: one new lesson per book a day, the daily cap, three «راجعني» badges); repeats are always open.
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp, useProfile } from '../state/store';
import { back } from '../ui/nav';
import { g, useProgress } from '../school/book';
import { Sfx } from '../school/sfx';
import { useMastery, recordOf, statesOf, newLessonGate, GATE_MESSAGE } from '../school/masteryStore';
import { LEVEL_NAMES } from '../school/mastery';
import { BOOK_ID, GRADE, LESSONS, PATH, TITLE } from '../school/curriculum/g2-math';
import { AR } from '../explainer/core';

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
  const say = (s: string) => { setNote(s); Sfx.play('soft-pop'); window.setTimeout(() => setNote(n => (n === s ? null : n)), 3200); };

  const open = (i: number) => {
    const s = PATH[i];
    if (s.kind === 'explain') { Sfx.play('tap'); useApp.getState().openSchool(BOOK_ID, s.id, 'cexplain'); return; }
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
        <h1 className="cx-title">{TITLE} · الصف الثاني</h1>
      </header>
      {note && <motion.p className="cb-note" role="status" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>{note}</motion.p>}
      <main className="cb-path">
        {PATH.map((s, i) => {
          const li = s.kind === 'lesson' ? LESSONS.findIndex(l => l.id === s.lesson) : -1;
          const state = li >= 0 ? states[li] : null;
          const done = s.kind === 'explain' ? explained : !!state && state.level > 0;
          const next = !done && (s.kind === 'explain' || (li === 0 ? explained : (states[li - 1]?.level ?? 0) > 0));
          const cls = 'cb-stage' + (done ? ' done' : next && s.built ? ' next' : '') + (s.built ? '' : ' soon') + (s.kind === 'explain' ? ' explain' : '');
          return (
            <button key={s.id} className={cls} onClick={() => open(i)}>
              <span className="cb-num" aria-hidden>{s.kind === 'explain' ? '▶' : AR(li + 1)}</span>
              <span className="cb-name">{s.name}</span>
              {state && state.level > 0 && <span className={'cb-level l' + state.level}>{LEVEL_NAMES[state.level]}</span>}
              {state?.review && <span className="cb-review">راجعني</span>}
              {s.kind === 'explain' && done && <span className="cb-level l1">{g('{شاهدتَه|شاهدتِه}', p.gender)}</span>}
            </button>
          );
        })}
      </main>
    </div>
  );
}

// «وضع المراجعة»: the owner's review mode, to look through the books on a phone without finishing anything first.
// It is the same flag as the developer review (`useProgress.dev`, kept on this device), turned on from the developer panel
// (behind the developer code) or by the link `?review=1` (which asks for the developer code first).
// While it is on:
//   - every built lesson, explainer and exam of every book opens, and the school shelf can show any grade;
//   - inside a lesson, the five stage names at the top jump straight to that stage, and a bar moves to the previous/next lesson;
//   - NOTHING is written to the child's records (answers, finished lessons, exams, titles, explainers watched), so the
//     real progress and mastery never change. The mode shows a visible badge with a button to turn it off.
import { create } from 'zustand';
import { useApp } from '../state/store';
import { useProgress } from './book';
import { BOOK_ID, LESSONS, PATH, type PathStage } from './curriculum/g2-math';
import { Voice } from './voice';
import { AR } from '../explainer/core';
import { Num } from './digits';

export const isReview = () => useProgress.getState().dev;
export const useReview = () => useProgress(s => s.dev);
export const setReview = (on: boolean) => useProgress.getState().setDev(on);

/** a jump to a stage of a lesson: the lesson re-opens at the start of that stage (n changes so it re-mounts) */
export const useJump = create<{ lesson: string | null; stage: number; n: number; jump: (lesson: string, stage: number) => void }>(set => ({
  lesson: null, stage: 0, n: 0,
  jump: (lesson, stage) => set(s => ({ lesson, stage, n: s.n + 1 })),
}));

const screenOf = (s: PathStage): 'cexplain' | 'clesson' => (s.kind === 'explain' ? 'cexplain' : 'clesson');
const shortName = (s: PathStage) => {
  if (s.kind !== 'lesson') return s.name;
  return 'الدرس ' + AR(LESSONS.findIndex(l => l.id === s.lesson) + 1);
};
export const openStage = (s: PathStage) => { Voice.stop(); useApp.getState().openSchool(BOOK_ID, s.id, screenOf(s)); };

const Chev = ({ dir }: { dir: 'r' | 'l' }) => (
  <svg viewBox="0 0 24 24" aria-hidden><path d={dir === 'r' ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'} /></svg>
);

/** the bar under the top of a lesson, explainer or exam (grade 2 math) while the review mode is on */
export function ReviewBar({ id }: { id: string }) {
  const on = useReview();
  if (!on) return null;
  const i = PATH.findIndex(s => s.id === id);
  const prev = PATH.slice(0, Math.max(0, i)).reverse().find(s => s.built);
  const next = PATH.slice(i + 1).find(s => s.built);
  const here = PATH[i];
  return (
    <nav className="rv-bar" aria-label="وضع المراجعة">
      <button className="rv-nav" disabled={!prev} onClick={() => prev && openStage(prev)} aria-label={prev ? 'السابق: ' + prev.name : 'السابق'}>
        <Chev dir="l" />السابق
      </button>
      <span className="rv-here"><b>مراجعة</b>{here && <Num text={shortName(here)} />}</span>
      <button className="rv-nav" disabled={!next} onClick={() => next && openStage(next)} aria-label={next ? 'التالي: ' + next.name : 'التالي'}>
        التالي<Chev dir="r" />
      </button>
    </nav>
  );
}

/** the badge on every other screen while the review mode is on: says so, and turns it off in one tap */
export function ReviewBadge() {
  const on = useReview();
  const screen = useApp(s => s.screen);
  if (!on || ['clesson', 'cexplain', 'dev', 'review'].includes(screen)) return null;
  return (
    <div className="rv-badge" role="status">
      <span>وضع المراجعة شغّال</span>
      <button onClick={() => setReview(false)}>إيقاف</button>
    </div>
  );
}

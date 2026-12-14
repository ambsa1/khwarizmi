// The mastery store: one MasteryRecord per child in IndexedDB ('mastery'), separate from the coding worlds (data/learning.ts).
// Every answer in a school lesson goes through `answer` here; levels are computed from the log with the engine (mastery.ts).
// The clock: the device clock, plus a review-only day offset (`?dev=1&clock=3` = three days later) to try the day rules.
import { create } from 'zustand';
import * as db from '../data/idb';
import { bookStates, canStartNewLesson, dayNo, keepHighest, type BookLesson, type Ctx, type Grade, type LessonState, type Title } from './mastery';
import * as R from './masteryRecord';
import { useProgress } from './book';

const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
let offsetDays = q.get('dev') === '1' ? Number(q.get('clock') ?? 0) || 0 : 0;
export const clock = {
  now: () => Date.now() + offsetDays * 86400000,
  /** minutes east of UTC on this device (Khartoum +120) */
  tz: () => -new Date().getTimezoneOffset(),
  day: (ts?: number) => dayNo(ts ?? clock.now(), clock.tz()),
  setOffset: (d: number) => { offsetDays = d; },
  offset: () => offsetDays,
};

type S = {
  ready: boolean;
  records: Record<string, R.MasteryRecord>;
  load: () => Promise<void>;
  answer: (pid: string, o: { book: string; lesson: string; qid: string; correct: boolean; firstTry: boolean; ctx: Ctx }) => void;
  complete: (pid: string, book: string, lesson: string) => void;
  /** the stage a lesson in progress reached (null when it is finished) */
  resumeAt: (pid: string, book: string, lesson: string, stage: number | null) => void;
  reviewed: (pid: string, book: string) => void;
  examSat: (pid: string, s: Omit<R.ExamSitting, 'ts'>) => void;
  sealSat: (pid: string, book: string, passed: boolean) => void;
  title: (pid: string, book: string, t: Title) => void;
  setOverride: (pid: string, on: boolean) => void;
  replaceAll: (records: R.MasteryRecord[]) => number;
  forget: (pid: string) => void;
};

async function save(r: R.MasteryRecord) {
  const prev = await db.get<R.MasteryRecord>('mastery', r.id);
  if (prev && R.migrateRecord(prev)) await db.put('meta', `masteryGood:${r.id}`, prev);   // previous good copy for recovery
  await db.put('mastery', r.id, r);
}
let loading: Promise<void> | null = null;

export const useMastery = create<S>()((set, get) => {
  const edit = (pid: string, f: (r: R.MasteryRecord) => R.MasteryRecord) => {
    // the review mode («وضع المراجعة», school/review.tsx) only looks: nothing it does is written to a child's log
    if (useProgress.getState().dev) return;
    const cur = get().records[pid] ?? R.blankRecord(pid), next = f(cur);
    if (next === cur) return;
    set({ records: { ...get().records, [pid]: next } }); void save(next);
  };
  return {
    ready: false, records: {},
    load: () => (loading ??= (async () => {
      const records: Record<string, R.MasteryRecord> = {};
      for (const [id, raw] of await db.all<unknown>('mastery')) {
        let r = R.migrateRecord(raw);
        if (!r) r = R.migrateRecord(await db.get<unknown>('meta', `masteryGood:${id}`));
        if (r) { records[id] = r; if (r.schema !== (raw as R.MasteryRecord)?.schema) await db.put('mastery', id, r); }
      }
      set({ ready: true, records });
    })().catch(e => { loading = null; throw e; })),
    answer: (pid, o) => edit(pid, r => R.answer(r, { ...o, ts: clock.now() })),
    complete: (pid, book, lesson) => edit(pid, r => R.resumeAt(R.complete(r, book, lesson, clock.now()), book, lesson, null)),
    // only once the stored records are read: a place mark must never write a blank record over a child's log
    resumeAt: (pid, book, lesson, stage) => { if (get().ready) edit(pid, r => R.resumeAt(r, book, lesson, stage)); },
    reviewed: (pid, book) => edit(pid, r => R.reviewed(r, book, clock.now())),
    examSat: (pid, s) => edit(pid, r => R.examSat(r, { ...s, ts: clock.now() })),
    sealSat: (pid, book, passed) => edit(pid, r => R.sealSat(r, book, passed, clock.now())),
    title: (pid, book, t) => edit(pid, r => R.titled(r, book, t, keepHighest)),
    setOverride: (pid, on) => edit(pid, r => ({ ...r, override: on ? clock.day() : null })),
    replaceAll: list => {
      const records = { ...get().records }; let n = 0;
      for (const raw of list) { const r = R.migrateRecord(raw); if (r) { records[r.id] = r; n++; void save(r); } }
      set({ records }); return n;
    },
    forget: pid => { const records = { ...get().records }; delete records[pid]; set({ records }); void db.del('mastery', pid); },
  };
});

// ------------------------------------------------------------------ reading (all computed from the log)
export const recordOf = (pid: string | undefined) => (pid ? useMastery.getState().records[pid] : undefined) ?? R.blankRecord(pid ?? '');
export function statesOf(rec: R.MasteryRecord, book: string, lessons: BookLesson[]): LessonState[] {
  const completed = rec.completed[book] ?? {};
  return bookStates({ book, lessons, completed, attempts: rec.attempts, tzMin: clock.tz() });
}
/** May this child open a NEW lesson of this book today? (reviews and repeats are always open) */
export function newLessonGate(rec: R.MasteryRecord, book: string, grade: number, lessons: BookLesson[]) {
  const g: Grade = grade <= 2 ? 2 : grade <= 4 ? 3 : 5;
  return canStartNewLesson({
    book, grade: g, states: statesOf(rec, book, lessons),
    completedToday: R.completedOn(rec, clock.day(), ts => clock.day(ts)),
    parentOverride: rec.override === clock.day(),
  });
}
/** the positive message for each reason (13-محرك-الإتقان-للبناء.md, القسم ٥-٣) */
/** child-facing, Fusha, boy|girl forms (shown through g()) */
export const GATE_MESSAGE = { 'book-today': '{أنهيتَ|أنهيتِ} درس اليوم! نكمل غدًا.', 'daily-cap': '{تعلّمتَ|تعلّمتِ} كثيرًا اليوم. نكمل غدًا.', review: 'قبل الدرس الجديد، نقوّي هذا الجزء.' } as const;

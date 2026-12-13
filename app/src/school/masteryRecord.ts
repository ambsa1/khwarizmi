// The mastery record of one child (13-محرك-الإتقان-للبناء.md, القسم ٢): an append-only log, never numbers to edit.
//   attempts    every answer to every question (append-only: never edited, never deleted)
//   completed   book -> lesson -> when the five stages + mastery round were finished
//   exams       every exam sitting (book, trip, time, questions, score)
//   reviewDone  book -> times a «مراجعة اليوم» was done
//   seal        book -> the seal test (done? passed? when?)
//   titles      book -> the highest title ever reached (never taken back)
//   override    parents raised the daily lesson cap for one local day (dayNo), or null
//   resume      book -> lesson -> the stage (0-4) a lesson in progress reached, so leaving mid-lesson does not lose it
//               (optional: records written before 2026-12-13 have none; cleared when the lesson is finished)
// Levels are NOT stored: they are computed from this log every time with lessonState / bookStates.
// Pure functions only (no storage, no clock), so the whole life of a lesson can be replayed in tests.
import type { Attempt, Ctx, Title } from './mastery';

export const MASTERY_SCHEMA = 1;
export type ExamSitting = { book: string; trip: 1 | 2 | 'final'; ts: number; qids: string[]; score: number };
export type MasteryRecord = {
  schema: number; id: string;
  attempts: Attempt[];
  completed: Record<string, Record<string, number>>;
  exams: ExamSitting[];
  reviewDone: Record<string, number[]>;
  seal: Record<string, { done: boolean; passed: boolean; ts: number }>;
  titles: Record<string, Title>;
  override: number | null;
  updated: number;
  resume?: Record<string, Record<string, number>>;
};
export const blankRecord = (id: string): MasteryRecord =>
  ({ schema: MASTERY_SCHEMA, id, attempts: [], completed: {}, exams: [], reviewDone: {}, seal: {}, titles: {}, override: null, updated: 0 });

/** n -> n+1, the same way as data/learning.ts. Schema 1 is the first; add the next step here when the shape changes. */
export const MASTERY_MIGRATIONS: Record<number, (r: Record<string, unknown>) => Record<string, unknown>> = {
  0: r => ({ ...blankRecord(String(r.id ?? '')), ...r, schema: 1 }),
};
/** Brings any stored record up to the current schema; null if it cannot be read (or was written by a newer app). */
export function migrateRecord(raw: unknown): MasteryRecord | null {
  if (!raw || typeof raw !== 'object' || typeof (raw as MasteryRecord).id !== 'string') return null;
  let r = raw as Record<string, unknown>, v = typeof r.schema === 'number' ? r.schema : 0;
  if (v > MASTERY_SCHEMA) return null;
  while (v < MASTERY_SCHEMA) { const step = MASTERY_MIGRATIONS[v]; if (!step) return null; r = step(r); v++; }
  const out = r as MasteryRecord;
  if (!Array.isArray(out.attempts) || typeof out.completed !== 'object' || !out.completed) return null;
  return out;
}

/** The only way an answer enters the log: appended, nothing before it changes. */
export const addAttempt = (r: MasteryRecord, a: Attempt): MasteryRecord => ({ ...r, attempts: [...r.attempts, a], updated: a.ts });
export const answer = (r: MasteryRecord, o: { book: string; lesson: string; qid: string; correct: boolean; firstTry: boolean; ctx: Ctx; ts: number }) =>
  addAttempt(r, { qid: o.qid, lesson: o.lesson, book: o.book, ts: o.ts, correct: o.correct, firstTry: o.firstTry, ctx: o.ctx });
/** The five stages + mastery round finished. The first finish is kept (a repeat of the lesson does not move it). */
export const complete = (r: MasteryRecord, book: string, lesson: string, ts: number): MasteryRecord => {
  if (r.completed[book]?.[lesson] != null) return r;
  return { ...r, completed: { ...r.completed, [book]: { ...r.completed[book], [lesson]: ts } }, updated: ts };
};
export const reviewed = (r: MasteryRecord, book: string, ts: number): MasteryRecord =>
  ({ ...r, reviewDone: { ...r.reviewDone, [book]: [...(r.reviewDone[book] ?? []), ts] }, updated: ts });
export const examSat = (r: MasteryRecord, s: ExamSitting): MasteryRecord => ({ ...r, exams: [...r.exams, s], updated: s.ts });
export const sealSat = (r: MasteryRecord, book: string, passed: boolean, ts: number): MasteryRecord =>
  ({ ...r, seal: { ...r.seal, [book]: { done: true, passed: passed || !!r.seal[book]?.passed, ts } }, updated: ts });
export const titled = (r: MasteryRecord, book: string, t: Title, keep: (a: Title, b: Title) => Title): MasteryRecord =>
  ({ ...r, titles: { ...r.titles, [book]: keep(r.titles[book] ?? 'none', t) } });

/** The stage a lesson in progress reached (null clears it). Not an answer: the log of attempts is not touched. */
export const resumeAt = (r: MasteryRecord, book: string, lesson: string, stage: number | null): MasteryRecord => {
  const cur = r.resume?.[book]?.[lesson];
  if ((stage == null && cur == null) || stage === cur) return r;
  const ls = { ...(r.resume?.[book] ?? {}) };
  if (stage == null) delete ls[lesson]; else ls[lesson] = stage;
  return { ...r, resume: { ...(r.resume ?? {}), [book]: ls } };
};
/** Where a lesson in progress continues: a stage 0..max, or 0 when nothing (or something unreadable) was saved. */
export const resumeStage = (r: MasteryRecord, book: string, lesson: string, max: number): number => {
  const v = r.resume?.[book]?.[lesson];
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0;
};

/** Lessons of this book finished on the local day `day` (dayNo), across all books for the daily cap. */
export const completedOn = (r: MasteryRecord, day: number, dayOf: (ts: number) => number) =>
  Object.entries(r.completed).flatMap(([book, ls]) => Object.entries(ls).filter(([, ts]) => dayOf(ts) === day).map(([lesson]) => ({ book, lesson })));

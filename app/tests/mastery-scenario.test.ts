// 13-محرك-الإتقان-للبناء.md القسم ٦: a small trial lesson with two questions lives through
// finish -> review on another day -> a wrong exam answer -> focused review -> retake, with the device day moving forward.
// The record (school/masteryRecord.ts) and the engine (school/mastery.ts) together, exactly as the app uses them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookStates, canRetake, canStartNewLesson, examBlueprint, examReport, examUnlocked, pickFocus, pickQuestions, RULES, type BookLesson } from '../src/school/mastery.ts';
import * as R from '../src/school/masteryRecord.ts';

const DAY = 86400000, TZ = 120;                       // Khartoum
const T0 = Date.UTC(2026, 11, 6, 6);                  // 08:00 local, day 0
const at = (d: number, h = 0) => T0 + d * DAY + h * 3600000;
const BOOK = 'تجربة', LESSONS: BookLesson[] = [{ id: 'ت01', trip: 1 }];
const POOL = ['ت01-س1', 'ت01-س2', 'ت01-م1', 'ت01-م2', 'ت01-م3', 'ت01-م4', 'ت01-م5'].map(qid => ({ qid, lesson: 'ت01' }));
const states = (r: R.MasteryRecord) => bookStates({ book: BOOK, lessons: LESSONS, completed: r.completed[BOOK] ?? {}, attempts: r.attempts, tzMin: TZ });
const say = (r: R.MasteryRecord, qid: string, correct: boolean, ctx: Parameters<typeof R.answer>[1]['ctx'], ts: number, firstTry = true) =>
  R.answer(r, { book: BOOK, lesson: 'ت01', qid, correct, firstTry, ctx, ts });

test('trial lesson: finish, review next day, wrong in the exam, focused review, retake', () => {
  let r = R.blankRecord('child');
  // day 0: the lesson, its two questions (the second right only on the second try), the mastery round, finished
  r = say(r, 'ت01-س1', true, 'challenge', at(0, 1));
  r = say(r, 'ت01-س2', false, 'challenge', at(0, 1.1));
  r = say(r, 'ت01-س2', true, 'challenge', at(0, 1.2), false);
  r = say(r, 'ت01-س2', true, 'mastery', at(0, 1.3));
  r = R.complete(r, BOOK, 'ت01', at(0, 1.4));
  assert.equal(states(r)[0].level, 1, 'finished = تعرّف');
  // same day: no second new lesson in this book
  const today = R.completedOn(r, Math.floor((at(0, 2) + TZ * 60000) / DAY), ts => Math.floor((ts + TZ * 60000) / DAY));
  assert.deepEqual(canStartNewLesson({ book: BOOK, grade: 2, states: states(r), completedToday: today }), { ok: false, why: 'book-today' });
  // the exam is closed until 2 days pass and a daily review is done
  assert.equal(examUnlocked({ trip: 1, lessons: LESSONS, completed: r.completed[BOOK], reviewDone: r.reviewDone[BOOK] ?? [], now: at(1), tzMin: TZ }), false);

  // day 1: daily review, one right answer -> متمكّن
  const [rq] = pickQuestions(['ت01'], POOL, r.attempts, at(1), RULES.reuseAfterDays, () => 0);
  assert.ok(rq && rq !== 'ت01-س1' && rq !== 'ت01-س2', 'review asks a question the child has not seen');
  r = say(r, rq!, true, 'review', at(1, 1));
  r = R.reviewed(r, BOOK, at(1, 1));
  assert.equal(states(r)[0].level, 2, 'right on another day = متمكّن');
  assert.equal(examUnlocked({ trip: 1, lessons: LESSONS, completed: r.completed[BOOK], reviewDone: r.reviewDone[BOOK], now: at(1, 2), tzMin: TZ }), false);

  // day 2: the exam opens; one question is wrong -> «راجعني», and new lessons of the book still allowed (one badge)
  assert.equal(examUnlocked({ trip: 1, lessons: LESSONS, completed: r.completed[BOOK], reviewDone: r.reviewDone[BOOK], now: at(2), tzMin: TZ }), true);
  const slots = examBlueprint(LESSONS, 1);
  const qs = pickQuestions(slots, POOL, r.attempts, at(2), RULES.reuseAfterDays, () => 0);
  assert.equal(qs.length, 1); assert.ok(qs[0]);
  r = say(r, qs[0]!, false, 'exam', at(2, 1));
  const sitting = r.attempts.filter(a => a.ctx === 'exam');
  r = R.examSat(r, { book: BOOK, trip: 1, ts: at(2, 1), qids: qs as string[], score: 0 });
  assert.deepEqual(examReport(sitting).map(x => [x.lesson, x.ok]), [['ت01', false]]);
  assert.equal(states(r)[0].review, true, 'a wrong exam answer raises «راجعني»');
  assert.equal(canRetake({ examLessons: ['ت01'], states: states(r), lastSitting: at(2, 1), now: at(3), tzMin: TZ }), false, 'no retake before the review');

  // day 3: focused review, three NEW questions, all right -> badge cleared, back to متمكّن
  const focus = pickFocus('ت01', POOL, r.attempts, at(3), () => 0);
  assert.equal(focus.filter(Boolean).length, 3);
  assert.equal(new Set(focus).size, 3);
  for (const qid of focus) assert.ok(!r.attempts.some(a => a.qid === qid), 'focused review uses questions not seen');
  for (const qid of focus) r = say(r, qid!, true, 'focus', at(3, 1));
  assert.equal(states(r)[0].review, false); assert.equal(states(r)[0].level, 2);

  // retake: a day after the sitting, the badge cleared, new questions only
  assert.equal(canRetake({ examLessons: ['ت01'], states: states(r), lastSitting: at(2, 1), now: at(3, 2), tzMin: TZ }), true);
  const re = pickQuestions(slots, POOL, r.attempts, at(3, 2), RULES.reuseAfterDays, () => 0);
  // every question of this tiny pool has been seen within 7 days: the slot is empty and must be REPORTED, not invented
  assert.deepEqual(re, [null]);
  // ten days later the oldest seen question may come back
  const later = pickQuestions(slots, POOL, r.attempts, at(10), RULES.reuseAfterDays, () => 0);
  assert.equal(later[0], 'ت01-س1');
  r = say(r, later[0]!, true, 'exam', at(10));
  assert.equal(states(r)[0].review, false);
});

test('the log is append-only, and the first finish is kept', () => {
  let r = R.blankRecord('c');
  r = say(r, 'a', true, 'lesson', at(0));
  const before = r.attempts;
  r = say(r, 'b', false, 'lesson', at(0, 1));
  assert.equal(r.attempts[0], before[0]); assert.equal(r.attempts.length, 2);
  r = R.complete(r, BOOK, 'ت01', at(0));
  r = R.complete(r, BOOK, 'ت01', at(5));
  assert.equal(r.completed[BOOK]['ت01'], at(0));
});

test('stored records migrate; unreadable or newer ones are refused', () => {
  assert.equal(R.migrateRecord({ id: 'x', attempts: [], completed: {} })?.schema, R.MASTERY_SCHEMA);
  assert.equal(R.migrateRecord({ id: 'x', schema: 99, attempts: [], completed: {} }), null);
  assert.equal(R.migrateRecord({ nope: 1 }), null);
});

test('a lesson left in the middle keeps the stage it reached; finishing clears it; bad data starts from the beginning', () => {
  let r = R.blankRecord('c');
  assert.equal(R.resumeStage(r, BOOK, 'ت01', 4), 0, 'nothing saved: the beginning');
  r = R.resumeAt(r, BOOK, 'ت01', 3);
  assert.equal(R.resumeStage(r, BOOK, 'ت01', 4), 3);
  assert.equal(R.resumeAt(r, BOOK, 'ت01', 3), r, 'the same stage again changes nothing (no save)');
  assert.equal(r.attempts.length, 0, 'the answer log is not touched');
  assert.equal(R.resumeStage(r, BOOK, 'ت01', 2), 2, 'never past the last stage the lesson allows');
  r = R.resumeAt(r, BOOK, 'ت01', null);
  assert.equal(R.resumeStage(r, BOOK, 'ت01', 4), 0, 'cleared when the lesson is finished');
  const odd = { ...R.blankRecord('o'), resume: { [BOOK]: { 'ت01': -2 as number } } };
  assert.equal(R.resumeStage(odd, BOOK, 'ت01', 4), 0);
  const old = R.migrateRecord({ id: 'x', attempts: [], completed: {} })!;
  assert.equal(R.resumeStage(old, BOOK, 'ت01', 4), 0, 'records from before the field have none');
});

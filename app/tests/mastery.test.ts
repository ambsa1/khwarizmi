// Run: node --experimental-strip-types --test mastery.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lessonState, canStartNewLesson, examUnlocked, examBlueprint, fitExam, RULES, pickQuestions, pickFocus, canRetake, examReport, score, sealUnlocked, bookTitle, keepHighest, bookStates, type Attempt, type BookLesson } from '../src/school/mastery.ts';

const D = 86400000, T0 = Date.UTC(2026, 11, 6, 8); // a morning, day 0
const at = (day: number, h = 0) => T0 + day * D + h * 3600000;
let n = 0;
const A = (lesson: string, day: number, correct: boolean, ctx: Attempt['ctx'] = 'review', qid?: string, firstTry = true): Attempt =>
  ({ qid: qid ?? `${lesson}-q${++n}`, lesson, book: 'رياضيات٥', ts: at(day, n % 10), correct, firstTry, ctx });

test('finished lesson = تعرّف; a right answer on another day = متمكّن', () => {
  assert.equal(lessonState('د01', null, []).level, 0);
  assert.equal(lessonState('د01', at(0), [A('د01', 0, true, 'challenge')]).level, 1); // same day is not evidence of memory
  assert.equal(lessonState('د01', at(0), [A('د01', 1, true)]).level, 2);
});

test('متقن needs 3 different questions, 2 days, last one 7+ days later, clean tail', () => {
  const s = lessonState('د01', at(0), [A('د01', 1, true), A('د01', 3, true), A('د01', 8, true)]);
  assert.equal(s.level, 3);
  // too early: everything inside the first week
  assert.equal(lessonState('د01', at(0), [A('د01', 1, true), A('د01', 3, true), A('د01', 5, true)]).level, 2);
  // the same question three times is not three pieces of evidence
  assert.equal(lessonState('د01', at(0), [A('د01', 1, true, 'review', 'x'), A('د01', 3, true, 'review', 'x'), A('د01', 8, true, 'review', 'x')]).level, 2);
  // a right answer on the second try is not evidence
  assert.equal(lessonState('د01', at(0), [A('د01', 1, true), A('د01', 3, true), A('د01', 8, true, 'review', undefined, false)]).level, 2);
});

test('a wrong answer drops one level; two in a row drop to تعرّف and raise «راجعني»', () => {
  const base = [A('د01', 1, true), A('د01', 3, true), A('د01', 8, true)];
  const one = lessonState('د01', at(0), [...base, A('د01', 9, false)]);
  assert.equal(one.level, 2); assert.equal(one.review, false);
  const two = lessonState('د01', at(0), [...base, A('د01', 9, false), A('د01', 10, false)]);
  assert.equal(two.level, 1); assert.equal(two.review, true);
});

test('a wrong exam answer raises «راجعني»; 3 right focused answers clear it and return to متمكّن', () => {
  const xs = [A('د02', 1, true), A('د02', 4, false, 'exam')];
  const s = lessonState('د02', at(0), xs);
  assert.equal(s.review, true);
  // normal reviews do not clear the badge, only focused review does
  assert.equal(lessonState('د02', at(0), [...xs, A('د02', 5, true)]).review, true);
  const f = lessonState('د02', at(0), [...xs, A('د02', 5, true, 'focus'), A('د02', 5, true, 'focus'), A('د02', 5, true, 'focus')]);
  assert.equal(f.review, false); assert.equal(f.level, 2);
  // a wrong inside the focused review restarts it
  const g = lessonState('د02', at(0), [...xs, A('د02', 5, true, 'focus'), A('د02', 5, false, 'focus'), A('د02', 5, true, 'focus'), A('د02', 5, true, 'focus')]);
  assert.equal(g.review, true);
});

test('after a drop, متقن must be earned again with fresh evidence', () => {
  const xs = [A('د03', 1, true), A('د03', 3, true), A('د03', 8, true), A('د03', 9, false), A('د03', 10, true)];
  assert.equal(lessonState('د03', at(0), xs).level, 2);
  assert.equal(lessonState('د03', at(0), [...xs, A('د03', 11, true), A('د03', 12, true)]).level, 3);
});

test('new lessons: one per book per day, a daily cap, and a lock at 2 «راجعني»', () => {
  const st = (review: boolean[]) => review.map((r, i) => ({ lesson: `د0${i}`, level: 1 as const, review: r, distinct: 0, days: 0, lastEvidence: null, lastAttempt: null }));
  assert.deepEqual(canStartNewLesson({ book: 'م', grade: 5, states: st([false]), completedToday: [] }), { ok: true });
  assert.deepEqual(canStartNewLesson({ book: 'م', grade: 5, states: st([false]), completedToday: [{ book: 'م', lesson: 'د01' }] }), { ok: false, why: 'book-today' });
  assert.deepEqual(canStartNewLesson({ book: 'ع', grade: 2, states: st([false]), completedToday: [{ book: 'م', lesson: 'د01' }, { book: 'ن', lesson: 'د01' }] }), { ok: false, why: 'daily-cap' });
  assert.deepEqual(canStartNewLesson({ book: 'م', grade: 5, states: st([true]), completedToday: [] }), { ok: true });
  assert.deepEqual(canStartNewLesson({ book: 'م', grade: 5, states: st([true, true]), completedToday: [] }), { ok: false, why: 'review' });
  assert.deepEqual(canStartNewLesson({ book: 'م', grade: 5, states: st([true, true]), completedToday: [], parentOverride: true }), { ok: false, why: 'review' });
  assert.deepEqual(canStartNewLesson({ book: 'م', grade: 5, states: st([false]), completedToday: [{ book: 'م', lesson: 'د01' }], parentOverride: true }), { ok: true });
});

test('exam opens 2 days after the last lesson of the trip, after a daily review', () => {
  const lessons: BookLesson[] = [{ id: 'د01', trip: 1 }, { id: 'د02', trip: 1 }, { id: 'د03', trip: 2 }];
  const completed = { 'د01': at(0), 'د02': at(1), 'د03': null };
  assert.equal(examUnlocked({ trip: 1, lessons, completed, reviewDone: [at(2)], now: at(2) }), false);
  assert.equal(examUnlocked({ trip: 1, lessons, completed, reviewDone: [], now: at(3) }), false);
  assert.equal(examUnlocked({ trip: 1, lessons, completed, reviewDone: [at(3)], now: at(3, 1) }), true);
  assert.equal(examUnlocked({ trip: 2, lessons, completed, reviewDone: [at(9)], now: at(9) }), false);
});

test('blueprint covers every lesson, key lessons twice; the final mixes trip 1 in', () => {
  const lessons: BookLesson[] = [{ id: 'a', trip: 1 }, { id: 'b', trip: 1, key: true }, { id: 'c', trip: 1 }, { id: 'd', trip: 2 }, { id: 'e', trip: 2, key: true }];
  assert.deepEqual(examBlueprint(lessons, 1), ['a', 'b', 'b', 'c']);
  assert.deepEqual(examBlueprint(lessons, 'final', { from2: 0, from1: 2 }), ['a', 'b', 'd', 'e', 'e']);
});

test('grade 2 sitting cap: one question per lesson first, then an even spread; other grades unchanged', () => {
  const g2: BookLesson[] = Array.from({ length: 22 }, (_, i) => ({ id: `د${i + 1}`, trip: i < 11 ? 1 : 2, key: true }));
  const trip1 = fitExam(examBlueprint(g2, 1), RULES.examCap[2]);
  assert.equal(trip1.length, 11);
  assert.deepEqual(trip1, g2.slice(0, 11).map(l => l.id), 'every lesson of the trip once, in order');
  const final = fitExam(examBlueprint(g2, 'final', { from2: 0, from1: 4 }), RULES.examCap[2]);
  assert.equal(final.length, 12);
  assert.ok(final.some(l => +l.slice(1) <= 11) && final.some(l => +l.slice(1) > 11), 'the final still mixes both trips');
  assert.equal(new Set(final).size, 12, 'no lesson twice');
  assert.deepEqual(fitExam(['a', 'b', 'b'], RULES.examCap[5]), ['a', 'b', 'b']);
});

test('questions: unseen first, seen ones only after the reuse delay, empty slot when the pool is exhausted', () => {
  const pool = [{ qid: 'q1', lesson: 'L' }, { qid: 'q2', lesson: 'L' }, { qid: 'q3', lesson: 'L' }];
  const seen: Attempt[] = [A('L', 0, true, 'review', 'q1'), A('L', 5, true, 'review', 'q2')];
  assert.deepEqual(pickQuestions(['L'], pool, seen, at(6), 7, () => 0), ['q3']);
  assert.deepEqual(pickQuestions(['L', 'L'], pool, seen, at(6), 7, () => 0), ['q3', null]);
  assert.deepEqual(pickQuestions(['L', 'L'], pool, seen, at(8), 7, () => 0), ['q3', 'q1']);
  assert.equal(pickFocus('L', pool, [], at(0), () => 0).filter(Boolean).length, 3);
});

test('retake waits a day and needs every «راجعني» of the exam cleared; report per lesson', () => {
  const s = (lesson: string, review: boolean) => ({ lesson, level: 1 as const, review, distinct: 0, days: 0, lastEvidence: null, lastAttempt: null });
  assert.equal(canRetake({ examLessons: ['a', 'b'], states: [s('a', true), s('b', false)], lastSitting: at(0), now: at(2) }), false);
  assert.equal(canRetake({ examLessons: ['a', 'b'], states: [s('a', false), s('b', false)], lastSitting: at(0), now: at(0, 3) }), false);
  assert.equal(canRetake({ examLessons: ['a', 'b'], states: [s('a', false), s('b', false)], lastSitting: at(0), now: at(1) }), true);
  const sit = [A('a', 0, true, 'exam'), A('a', 0, false, 'exam'), A('b', 0, true, 'exam')];
  assert.deepEqual(examReport(sit).map(r => [r.lesson, r.ok]), [['a', false], ['b', true]]);
  assert.equal(Math.round(score(sit) * 100), 67);
});

test('titles: bronze 70%, silver 85% + all متمكّن, gold = 100% + all متقن + seal; never taken back', () => {
  const s = (level: 1 | 2 | 3) => ({ lesson: 'x', level, review: false, distinct: 0, days: 0, lastEvidence: null, lastAttempt: null });
  assert.equal(bookTitle({ states: [s(1), s(2)], finalBest: 0.75, sealPassed: false }), 'bronze');
  assert.equal(bookTitle({ states: [s(2), s(2)], finalBest: 0.9, sealPassed: false }), 'silver');
  assert.equal(bookTitle({ states: [s(3), s(3)], finalBest: 1, sealPassed: false }), 'silver');
  assert.equal(bookTitle({ states: [s(3), s(3)], finalBest: 1, sealPassed: true }), 'gold');
  assert.equal(bookTitle({ states: [s(3), s(2)], finalBest: 1, sealPassed: true }), 'silver');
  assert.equal(keepHighest('silver', 'bronze'), 'silver');
  assert.equal(sealUnlocked([s(3), s(3)], at(0), at(6)), false);
  assert.equal(sealUnlocked([s(3), s(3)], at(0), at(7)), true);
  assert.equal(sealUnlocked([s(3), s(2)], at(0), at(9)), false);
});

test('book states read only this book', () => {
  const lessons: BookLesson[] = [{ id: 'د01', trip: 1 }];
  const other = { ...A('د01', 1, true), book: 'عربي٥' };
  assert.equal(bookStates({ book: 'رياضيات٥', lessons, completed: { 'د01': at(0) }, attempts: [other] })[0].level, 1);
});

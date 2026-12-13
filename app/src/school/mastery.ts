// mastery.ts — خوارزمية الإتقان والختم (السياسة الموحّدة، القسم الأخير، قرار صاحب التطبيق ٥ ديسمبر ٢٠٢٦)
// Pure functions only: no storage, no UI, no clock. Every function takes `now` and the attempt log, so it is testable
// and gives the same answer every time. Levels are ALWAYS recomputed from the log, never stored as editable numbers.
// Applies to every book, not only mathematics.

export type Ctx = 'lesson' | 'challenge' | 'mastery' | 'review' | 'focus' | 'exam' | 'seal' | 'extra';
/** One answer to one question. `firstTry`: the first answer the child gave to this question in this sitting. */
export type Attempt = { qid: string; lesson: string; book: string; ts: number; correct: boolean; firstTry: boolean; ctx: Ctx };
/** 0 ما بدأ · 1 تعرّف · 2 متمكّن · 3 متقن */
export type Level = 0 | 1 | 2 | 3;
export const LEVEL_NAMES = ['ما بدأ', 'تعرّف', 'متمكّن', 'متقن'] as const;
export type Grade = 2 | 3 | 5;

export const RULES = {
  masterDistinct: 3,      // متقن: 3 different questions answered right
  masterDays: 2,          //        on at least 2 different days
  masterAfterDays: 7,     //        the latest at least 7 days after the lesson
  masterCleanTail: 2,     //        and the last 2 attempts of the lesson right
  focusCount: 3,          // focused review: 3 new questions, all right, clears «راجعني»
  lockBadges: 2,          // 2+ «راجعني» in one book: new lessons of that book lock
  perBookDaily: 1,        // one new lesson per book per day
  dailyCap: { 2: 2, 3: 3, 5: 3 } as Record<Grade, number>, // new lessons per day, all books together
  examDelayDays: 2,       // exam opens 2 days after the trip's last lesson, after a daily review
  retakeDelayDays: 1,     // a retake waits a day, after every «راجعني» of the trip is cleared
  sealAfterDays: 7,       // seal test: 7 days after the best final exam
  reuseAfterDays: 7,      // a seen question may come back after 7 days (exams, focus)
  sealReuseAfterDays: 14, // seal test: only unseen questions, or seen 14+ days ago
  bronze: 0.7, silver: 0.85,
  // longest exam sitting by grade (owner 2026-12-06): a 6–7-year-old holds about 10 minutes, about 12 short questions.
  // Grades not listed keep the full blueprint.
  examCap: { 2: 12 } as Partial<Record<Grade, number>>,
};

const DAY = 86400000;
/** Local calendar day number. `tzMin` = minutes east of UTC (Cairo +120). Pass the device offset. */
export const dayNo = (ts: number, tzMin = 0) => Math.floor((ts + tzMin * 60000) / DAY);

export type LessonState = {
  lesson: string; level: Level; review: boolean;
  /** evidence counted for the current level: distinct right questions and their days, since the last drop */
  distinct: number; days: number; lastEvidence: number | null; lastAttempt: number | null;
};

/**
 * The state of one lesson, replayed from its attempts.
 * - completedAt: when the five stages + mastery round were finished (null = not finished).
 * - A wrong answer drops one level (never below تعرّف); two wrong in a row drop to تعرّف.
 * - «راجعني» is raised when: the level falls to تعرّف from higher, two wrong in a row, or any wrong in an exam or the seal test.
 * - «راجعني» is cleared by RULES.focusCount right first-try answers to different questions in ctx 'focus' with no wrong
 *   between; the lesson then returns to متمكّن.
 * - Only right FIRST-TRY answers count as evidence (policy rule 5).
 */
export function lessonState(lesson: string, completedAt: number | null, attempts: Attempt[], tzMin = 0): LessonState {
  const st: LessonState = { lesson, level: 0, review: false, distinct: 0, days: 0, lastEvidence: null, lastAttempt: null };
  if (completedAt == null) return st;
  st.level = 1;
  const mine = attempts.filter(a => a.lesson === lesson && a.ts >= completedAt).sort((a, b) => a.ts - b.ts);
  let windowStart = completedAt, prevWrong = false;
  let focus = new Set<string>();
  const ev = new Map<string, number>(); // qid -> ts of right first-try answer inside the window
  const tail: boolean[] = [];
  for (const a of mine) {
    st.lastAttempt = a.ts; tail.push(a.correct);
    if (!a.correct) {
      const before = st.level;
      st.level = (prevWrong ? 1 : Math.max(1, st.level - 1)) as Level;
      if ((before > 1 && st.level === 1) || prevWrong || a.ctx === 'exam' || a.ctx === 'seal') st.review = true;
      prevWrong = true; windowStart = a.ts; ev.clear(); focus = new Set();
      continue;
    }
    prevWrong = false;
    if (!a.firstTry) continue;
    if (st.review) {
      if (a.ctx === 'focus') { focus.add(a.qid); if (focus.size >= RULES.focusCount) { st.review = false; st.level = Math.max(st.level, 2) as Level; focus = new Set(); } }
      continue; // while «راجعني» is up, only the focused review moves the lesson
    }
    if (a.ts >= windowStart) ev.set(a.qid, a.ts);
    if (st.level === 1 && dayNo(a.ts, tzMin) !== dayNo(completedAt, tzMin)) st.level = 2;
    if (st.level === 2) {
      const ts = [...ev.values()], days = new Set(ts.map(t => dayNo(t, tzMin)));
      const latest = Math.max(...ts), clean = tail.slice(-RULES.masterCleanTail);
      if (ev.size >= RULES.masterDistinct && days.size >= RULES.masterDays && latest - completedAt >= RULES.masterAfterDays * DAY &&
          clean.length === RULES.masterCleanTail && clean.every(Boolean)) st.level = 3;
    }
  }
  const ts = [...ev.values()];
  st.distinct = ev.size; st.days = new Set(ts.map(t => dayNo(t, tzMin))).size; st.lastEvidence = ts.length ? Math.max(...ts) : null;
  return st;
}

export type BookLesson = { id: string; trip: 1 | 2; key?: boolean };
export type BookInput = { book: string; lessons: BookLesson[]; completed: Record<string, number | null>; attempts: Attempt[]; tzMin?: number };

export function bookStates(b: BookInput): LessonState[] {
  const mine = b.attempts.filter(a => a.book === b.book);
  return b.lessons.map(l => lessonState(l.id, b.completed[l.id] ?? null, mine, b.tzMin ?? 0));
}
export const reviewBadges = (states: LessonState[]) => states.filter(s => s.review).map(s => s.lesson);

/** May the child open a NEW lesson in this book now? Reviews and repeats are always allowed (not checked here). */
export function canStartNewLesson(o: {
  book: string; grade: Grade; states: LessonState[]; completedToday: { book: string; lesson: string }[]; parentOverride?: boolean;
}): { ok: true } | { ok: false; why: 'review' | 'book-today' | 'daily-cap' } {
  if (reviewBadges(o.states).length >= RULES.lockBadges) return { ok: false, why: 'review' }; // parent override does not skip this
  if (o.parentOverride) return { ok: true };
  if (o.completedToday.filter(c => c.book === o.book).length >= RULES.perBookDaily) return { ok: false, why: 'book-today' };
  if (o.completedToday.length >= RULES.dailyCap[o.grade]) return { ok: false, why: 'daily-cap' };
  return { ok: true };
}

/** Exam of a trip opens when every lesson of the trip is finished, 2 days have passed since the last one, and a daily review was done after it. */
export function examUnlocked(o: { trip: 1 | 2; lessons: BookLesson[]; completed: Record<string, number | null>; reviewDone: number[]; now: number; tzMin?: number }): boolean {
  const ids = o.lessons.filter(l => l.trip === o.trip).map(l => l.id), tz = o.tzMin ?? 0;
  const done = ids.map(id => o.completed[id]);
  if (!done.length || done.some(t => t == null)) return false;
  const last = Math.max(...(done as number[]));
  return dayNo(o.now, tz) - dayNo(last, tz) >= RULES.examDelayDays && o.reviewDone.some(t => t > last);
}

/** Questions per lesson in the exam: 1 each, 2 for lessons marked `key` (core exam points). Order = lesson order. */
export const examBlueprint = (lessons: BookLesson[], trip: 1 | 2 | 'final', finalShare?: { from2: number; from1: number }) => {
  const pick = (t: 1 | 2) => lessons.filter(l => l.trip === t).flatMap(l => (l.key ? [l.id, l.id] : [l.id]));
  if (trip !== 'final') return pick(trip);
  // final exam: the whole of trip 2 plus a spread from trip 1 (at least finalShare.from1 lessons, one question each)
  const t1 = lessons.filter(l => l.trip === 1).map(l => l.id), n1 = Math.min(t1.length, finalShare?.from1 ?? t1.length);
  const step = t1.length / n1;
  return [...Array.from({ length: n1 }, (_, i) => t1[Math.floor(i * step)]), ...pick(2)];
};

/**
 * Fit a blueprint to the sitting cap of the grade: first one question per lesson (the second question of a key lesson
 * stays in the bank for the retake), then, if still too long, an even spread over the lessons in order.
 */
export function fitExam(slots: string[], cap: number | undefined): string[] {
  if (!cap || slots.length <= cap) return slots;
  const one = slots.filter((l, i) => slots.indexOf(l) === i);
  if (one.length <= cap) return one;
  const step = one.length / cap;
  return Array.from({ length: cap }, (_, i) => one[Math.floor(i * step)]);
}

export type PoolItem = { qid: string; lesson: string };
/**
 * Choose one question per slot. Never a question the child has seen recently:
 * unseen first; otherwise the one seen longest ago, if at least `reuseDays` ago; otherwise the slot stays empty (null)
 * and the caller must report it (the pool for that lesson needs more questions).
 * `rand` is injected for testability (pass Math.random in the app).
 */
export function pickQuestions(slots: string[], pool: PoolItem[], attempts: Attempt[], now: number, reuseDays: number, rand: () => number = Math.random): (string | null)[] {
  const lastSeen = new Map<string, number>();
  for (const a of attempts) lastSeen.set(a.qid, Math.max(lastSeen.get(a.qid) ?? 0, a.ts));
  const used = new Set<string>();
  return slots.map(lesson => {
    const cands = pool.filter(p => p.lesson === lesson && !used.has(p.qid));
    const unseen = cands.filter(p => !lastSeen.has(p.qid));
    let choice: PoolItem | undefined;
    if (unseen.length) choice = unseen[Math.floor(rand() * unseen.length)];
    else {
      const old = cands.filter(p => now - (lastSeen.get(p.qid) as number) >= reuseDays * DAY).sort((a, b) => (lastSeen.get(a.qid) as number) - (lastSeen.get(b.qid) as number));
      choice = old[0];
    }
    if (!choice) return null;
    used.add(choice.qid); return choice.qid;
  });
}

/** Focused review for a «راجعني» lesson: RULES.focusCount questions the child has not seen (or not for reuseAfterDays). */
export const pickFocus = (lesson: string, pool: PoolItem[], attempts: Attempt[], now: number, rand?: () => number) =>
  pickQuestions(Array(RULES.focusCount).fill(lesson), pool, attempts, now, RULES.reuseAfterDays, rand);

/** A retake opens a day after the last sitting, once every «راجعني» lesson of that exam is cleared. */
export function canRetake(o: { examLessons: string[]; states: LessonState[]; lastSitting: number; now: number; tzMin?: number }): boolean {
  const tz = o.tzMin ?? 0;
  const pending = o.states.filter(s => s.review && o.examLessons.includes(s.lesson));
  return pending.length === 0 && dayNo(o.now, tz) - dayNo(o.lastSitting, tz) >= RULES.retakeDelayDays;
}

/** Per-lesson report after an exam: which lessons were all right, which get «راجعني». */
export function examReport(sitting: Attempt[]): { lesson: string; right: number; total: number; ok: boolean }[] {
  const by = new Map<string, { right: number; total: number }>();
  for (const a of sitting) { const r = by.get(a.lesson) ?? { right: 0, total: 0 }; r.total++; if (a.correct) r.right++; by.set(a.lesson, r); }
  return [...by.entries()].map(([lesson, r]) => ({ lesson, ...r, ok: r.right === r.total }));
}
export const score = (sitting: Attempt[]) => (sitting.length ? sitting.filter(a => a.correct).length / sitting.length : 0);

/** The seal test opens when every lesson is متقن and 7 days have passed since the best final exam. */
export const sealUnlocked = (states: LessonState[], bestFinalTs: number | null, now: number, tzMin = 0) =>
  states.length > 0 && states.every(s => s.level === 3) && bestFinalTs != null && dayNo(now, tzMin) - dayNo(bestFinalTs, tzMin) >= RULES.sealAfterDays;

export type Title = 'none' | 'bronze' | 'silver' | 'gold';
/** Highest title earned. `finalBest`: best final-exam score 0..1 (retakes count). Gold = «الكتاب مختوم». */
export function bookTitle(o: { states: LessonState[]; finalBest: number | null; sealPassed: boolean }): Title {
  const all = (lv: Level) => o.states.length > 0 && o.states.every(s => s.level >= lv);
  const f = o.finalBest ?? -1;
  if (f >= 1 && all(3) && o.sealPassed) return 'gold';
  if (f >= RULES.silver && all(2)) return 'silver';
  if (f >= RULES.bronze && all(1)) return 'bronze';
  return 'none';
}
/** Titles are never taken back: keep the highest ever reached. */
export const keepHighest = (prev: Title, next: Title): Title => {
  const r = { none: 0, bronze: 1, silver: 2, gold: 3 } as const;
  return r[next] > r[prev] ? next : prev;
};

// ------------------------------------------------------------------ the lesson's mastery round (owner decision 2026-12-13)
// A lesson is complete only when EVERY challenge question was answered right, unaided, at least once. "Unaided" = right at
// the first touch, with all its cards, no hint and no answer shown in that asking. A question answered after a wrong try,
// after the hint, with two cards, or whose answer was shown, goes into the mastery round. In the round a question that is
// not answered unaided is explained and comes back later (after every other question still waiting). So that it can never
// loop in a way that confuses the child: after RULES_ROUND.easyAfter such askings it is asked with two cards, and a right
// first touch there closes it (the wrong answers stay in the log).
export const RULES_ROUND = { easyAfter: 3 };
export type Round = { queue: number[]; misses: Record<number, number> };
/** the round for the questions that were not answered unaided in the challenge (in challenge order, each once) */
export const roundStart = (need: number[]): Round => ({ queue: [...new Set(need)].sort((a, b) => a - b), misses: {} });
/** the question being asked now (undefined = the round is over) */
export const roundCurrent = (r: Round): number | undefined => r.queue[0];
/** ask the current question with two cards? */
export const roundEasy = (r: Round): boolean => r.queue.length > 0 && (r.misses[r.queue[0]] ?? 0) >= RULES_ROUND.easyAfter;
/**
 * After the child answered the current question: 'unaided' (right at the first touch) closes it; 'aided' (right after a
 * hint) and 'shown' (the answer was shown) send it to the end of the queue, after the other questions still waiting.
 */
export function roundAfter(r: Round, outcome: 'unaided' | 'aided' | 'shown'): Round {
  const [q, ...rest] = r.queue;
  if (q == null) return r;
  if (outcome === 'unaided') return { queue: rest, misses: r.misses };
  return { queue: [...rest, q], misses: { ...r.misses, [q]: (r.misses[q] ?? 0) + 1 } };
}
export const roundDone = (r: Round) => r.queue.length === 0;
/** A challenge answer is unaided only when it is right at the first touch with every card on the screen. */
export const unaided = (o: { right: boolean; wrongsBefore: number; easier: boolean }) => o.right && o.wrongsBefore === 0 && !o.easier;

// ------------------------------------------------------------------ the exam plan of a capped grade (owner decision 2026-12-13)
/**
 * A trip exam asks one question from EACH lesson of the trip. The final asks one from each lesson of trip 2, then review
 * questions from trip 1 (at least one) up to the sitting cap, the review lessons taken in `reviewOrder` (see
 * reviewRotation). Review questions come last, so the final never opens with a question of the first exam.
 * Without a cap the final takes one review question from every lesson of trip 1.
 */
export function examPlan(lessons: BookLesson[], trip: 1 | 2 | 'final', cap: number | undefined, reviewOrder: string[] = []): string[] {
  const ids = (t: 1 | 2) => lessons.filter(l => l.trip === t).map(l => l.id);
  if (trip !== 'final') return fitExam(ids(trip), cap);
  const t1 = ids(1), t2 = ids(2);
  const order = [...reviewOrder.filter(id => t1.includes(id)), ...t1.filter(id => !reviewOrder.includes(id))];
  const nReview = Math.min(t1.length, cap ? Math.max(1, cap - t2.length) : t1.length);
  const main = fitExam(t2, cap ? cap - nReview : undefined);
  return [...main, ...order.slice(0, nReview)];
}

/**
 * The order in which trip-1 lessons are taken for review in the final: the weakest first («راجعني», then the lower
 * level), then the one asked in an exam longest ago (never asked first), then book order. Retakes rotate this way.
 */
export function reviewRotation(ids: string[], states: LessonState[], attempts: Attempt[]): string[] {
  const st = new Map(states.map(s => [s.lesson, s]));
  const last = new Map<string, number>();
  for (const a of attempts) if (a.ctx === 'exam' || a.ctx === 'seal') last.set(a.lesson, Math.max(last.get(a.lesson) ?? 0, a.ts));
  const rank = (id: string) => [st.get(id)?.review ? 0 : 1, st.get(id)?.level ?? 0, last.get(id) ?? -Infinity, ids.indexOf(id)];
  return [...ids].sort((a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; });
}

/**
 * One question per slot from that lesson's pool, never the same question twice in a sitting: a question the child has
 * not seen first (at random), otherwise the one seen longest ago, so the question of the last sitting is not asked again
 * while the lesson has another. Unlike pickQuestions, a slot stays empty (null) only when its lesson has no question left.
 */
export function pickExam(slots: string[], pool: PoolItem[], attempts: Attempt[], rand: () => number = Math.random): (string | null)[] {
  const lastSeen = new Map<string, number>();
  for (const a of attempts) lastSeen.set(a.qid, Math.max(lastSeen.get(a.qid) ?? 0, a.ts));
  const used = new Set<string>();
  return slots.map(lesson => {
    const cands = pool.filter(p => p.lesson === lesson && !used.has(p.qid));
    if (!cands.length) return null;
    const unseen = cands.filter(p => !lastSeen.has(p.qid));
    const choice = unseen.length ? unseen[Math.min(unseen.length - 1, Math.floor(rand() * unseen.length))]
      : [...cands].sort((a, b) => (lastSeen.get(a.qid) as number) - (lastSeen.get(b.qid) as number))[0];
    used.add(choice.qid); return choice.qid;
  });
}

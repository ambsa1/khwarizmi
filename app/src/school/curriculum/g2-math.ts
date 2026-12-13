// الصف الثاني · الرياضيات: the book in the new curriculum system (00-فهرس-المناهج.md).
// Shown text is taken from 2-الدروس-التفاعلية.md (never from the timing files); each line keeps its id, which is also its
// voice in audio-index.json. Lines with no voice in the index are shown as text only (no «اسمع» button, nothing invented).
import type { BookLesson } from '../mastery';

export const BOOK_ID = 'g2-math';
export const GRADE = 2;
export const TITLE = 'الرياضيات';

/** the 22 lessons; trip 1 = د01–د11. Every lesson is `key` (each has a ★ point and two exam-bank questions). */
export const LESSON_NAMES = ['العشرات حتى ١٠٠', 'المئات حتى الألف', 'الآحاد والعشرات والمئات', 'نقارن ونرتّب الأعداد', 'الجمع ضمن ٩٩٩',
  'الطرح ضمن ٩٩٩', 'ما معنى الضرب؟', 'جدولا ٢ و١٠', 'جدول ٣', 'جدول ٤', 'جدول ٥', 'جدول ٦', 'كل الجداول والمسائل', 'ما معنى القسمة؟',
  'القسمة على ٢ و٣', 'القسمة على ٤ و٥ و٦', 'الطول: المتر وأجزاؤه', 'الوزن: الجرام والكيلوجرام', 'الوقت: اليوم والأسبوع', 'الشهر والسنة',
  'الخط المستقيم والمنحني', 'المضلعات'];
export const LESSONS: BookLesson[] = LESSON_NAMES.map((_, i) => ({ id: `د${String(i + 1).padStart(2, '0')}`, trip: i < 11 ? 1 : 2, key: true }));

export type PathStage = { id: string; kind: 'explain' | 'lesson' | 'exam'; name: string; built: boolean; lesson?: string; trip?: 1 | 2 };
/** lessons built so far (د01 by hand, the rest from data: lessons.json + g2-design.ts) */
export const BUILT = new Set(LESSONS.map(l => l.id));
const lessonStage = (i: number): PathStage => ({ id: LESSONS[i].id, kind: 'lesson', name: LESSON_NAMES[i], built: BUILT.has(LESSONS[i].id), lesson: LESSONS[i].id });
/** the path of the book: explainer 1, trip 1 (د01–د11), the first exam, explainer 2, trip 2 (د12–د22), the second (final) exam */
export const PATH: PathStage[] = [
  { id: 'شرح1', kind: 'explain', name: 'الشرح الأول', built: true },
  ...LESSONS.slice(0, 11).map((_, i) => lessonStage(i)),
  { id: 'امتحان1', kind: 'exam', name: 'الامتحان الأول', built: true, trip: 1 },
  { id: 'شرح2', kind: 'explain', name: 'الشرح الثاني', built: true },
  ...LESSONS.slice(11).map((_, i) => lessonStage(i + 11)),
  { id: 'امتحان2', kind: 'exam', name: 'الامتحان الثاني', built: true, trip: 2 },
];

// ------------------------------------------------------------------ د01 · العشرات حتى ١٠٠
export type Line = { id: string | null; text: string };   // id = the voice line (null: text only, no voice in the index)
export type Card = { text: string; id: string | null; right?: boolean; reply?: Line };
export type ChallengeQ = {
  qid: string; form: string; q: Line; cards: Card[]; hint: Line; explain: Line;
  figure: 'bags10' | 'tens-ones' | 'number-line' | 'tens-seq';
};
const L = (id: string | null, text: string): Line => ({ id, text });

export const D01 = {
  id: 'د01', name: 'العشرات حتى ١٠٠',
  role: '{أنتَ|أنتِ} مساعد في دكّان التمر',
  predict: {
    q: L('د01-توقع-سؤال', 'في كلِّ كيسٍ ١٠ تمرات. كم تمرةً في الأكياس كلّها؟'),
    cards: [{ text: '١٠٠ تمرة', id: 'د01-توقع-ج1', right: true }, { text: '٢٠ تمرة', id: 'د01-توقع-ج2' }] as Card[],
    solution: L('د01-توقع-حل', '١٠ عشرات تساوي ١٠٠. هذه مِئة!'),
  },
  discover: {
    me: L('د01-اكتشف-أنا', 'في الكيسِ عشر تمرات.'),
    together: L('د01-اكتشف-معا', 'نَعُدُّ معًا: عشرة، عشرون.'),
    you: L('د01-اكتشف-أنت', '{عُدَّ|عُدّي} الأكياس كلّها.'),
    card1: L('د01-اكتشف-ك1', 'عشر عشرات تساوي مئة!'),
    card2: L('د01-اكتشف-ك2', 'أربع عشرات واثنان: اثنان وأربعون.'),
  },
  tryResult: L('د01-جرب-نتيجة', 'رتّبنا العشرات من ١٠ إلى ١٠٠.'),
  challenge: [
    { qid: 'د01-تحد-س1', form: 'أكمل', figure: 'bags10', q: L('د01-تحد-س1-سؤال', '١٠ عشرات = □'),
      cards: [{ text: '١٠٠', id: 'د01-تحد-س1-ب1', right: true }, { text: '١٠', id: 'د01-تحد-س1-ب2', reply: L('د01-تحد-س1-غلط1', 'هذه عشرة واحدة فقط.') },
        { text: '٢٠', id: 'د01-تحد-س1-ب3', reply: L('د01-تحد-س1-غلط2', 'هذه عشرتان فقط.') }],
      hint: L('د01-تحد-س1-تلميح', '١٠، ٢٠، ٣٠ …'), explain: L('د01-تحد-س1-شرح', '١٠ عشرات تساوي مئة.') },
    { qid: 'د01-تحد-س2', form: 'اختار', figure: 'tens-ones', q: L('د01-تحد-س2-سؤال', '٣ عشرات و٧ آحاد:'),
      cards: [{ text: '٣٧', id: 'د01-تحد-س2-ب1', right: true }, { text: '٧٣', id: 'د01-تحد-س2-ب2', reply: L('د01-تحد-س2-غلط1', 'هنا ٧ عشرات، لا ٣.') },
        { text: '١٠', id: 'د01-تحد-س2-ب3', reply: L('د01-تحد-س2-غلط2', 'هذه عشرة واحدة فقط.') }],
      hint: L('د01-تحد-س2-تلميح', '٣ أكياس و٧ تمرات.'), explain: L('د01-تحد-س2-شرح', '٣ عشرات و٧ آحاد = ٣٧.') },
    { qid: 'د01-تحد-س3', form: 'اختار (فخ)', figure: 'number-line', q: L('د01-تحد-س3-سؤال', 'ما العدد بعد ١٧؟'),
      cards: [{ text: '١٨', id: 'د01-تحد-س3-ب1', right: true }, { text: '١٦', id: 'د01-تحد-س3-ب2', reply: L('د01-تحد-س3-غلط1', '١٦ قبل ١٧، لا بعده.') },
        { text: '٢٧', id: 'د01-تحد-س3-ب3', reply: L('د01-تحد-س3-غلط2', 'زدنا عشرة، لا واحدًا.') }],
      hint: L('د01-تحد-س3-تلميح', '{عُدَّ|عُدّي} واحدًا زيادة.'), explain: L('د01-تحد-س3-شرح', 'بعد ١٧ يأتي ١٨.') },
    { qid: 'د01-تحد-س4', form: 'أكمل (تطبيق)', figure: 'tens-seq', q: L('د01-تحد-س4-سؤال', '١٠، ٢٠، ٣٠، ثمّ؟'),
      cards: [{ text: '٤٠', id: 'د01-تحد-س4-ب1', right: true }, { text: '٣١', id: 'د01-تحد-س4-ب2', reply: L('د01-تحد-س4-غلط1', 'زدنا واحدًا، لا عشرة.') },
        { text: '٥٠', id: 'د01-تحد-س4-ب3', reply: L('د01-تحد-س4-غلط2', 'قفزنا عشرتين، لا عشرة.') }],
      hint: L('د01-تحد-س4-تلميح', '٣٠ وعشرة…'), explain: L('د01-تحد-س4-شرح', 'بعد ٣٠ يأتي ٤٠.') },
  ] as ChallengeQ[],
  extra: {
    qid: 'د01-تحدي', q: L('د01-تحدي-سؤال', 'كم كيسًا نحتاج لستّين تمرة؟'),
    // digits like every other lesson; each clip says the number itself (ستّة، ستّون، عشرة), so text and voice still agree
    cards: [{ text: '٦', id: 'د01-تحدي-ب1', right: true }, { text: '٦٠', id: 'د01-تحدي-ب2' }, { text: '١٠', id: 'د01-تحدي-ب3' }] as Card[],
    explain: L('د01-تحدي-شرح', 'في كلّ كيس ١٠ تمرات. ستّ عشرات تساوي ستّين.'),
  },
  recall: {
    core: { qid: 'د01-تذكر-سؤال', q: L('د01-تذكر-سؤال', 'كم عشرةً في المئة؟'),
      // the cards reuse the number clips already recorded for the challenge (عشرة, مئة); «اثنان» was added
      cards: [{ text: '١٠', id: 'د01-تحد-س1-ب2', right: true }, { text: '١٠٠', id: 'د01-تحد-س1-ب1' }, { text: '٢', id: 'د01-تذكر-ب3' }] as Card[] },
    missing: { qid: 'د01-تذكر-ك1', q: L('د01-تذكر-ك1', '٤٠، ٥٠، ___، ٧٠'),
      cards: [{ text: '٦٠', id: 'د01-تذكر-ك1-ب1', right: true }, { text: '٥٥', id: 'د01-تذكر-ك1-ب2' }] as Card[] },
  },
  /** from 12-الدروس-التجريبية.md (the reference lesson); voice added 2026-12-06 (boy and girl) */
  family: L('د01-أسرة', '{عُدَّ|عُدّي} أشياء البيت مع أهلك. عشرة، عشرة!'),
  /** the counting voice while the child opens the sacks: عشرة … مئة (added 2026-12-06) */
  countId: (n: number) => `د01-عد-${n}`,
  praise: '{أحسنتَ|أحسنتِ}! {عددتَ|عددتِ} بدقّة يا {فارس|فارسة} الأرقام.',
  praiseRetry: '{حاولتَ|حاولتِ} مرة أخرى {فنجحتَ|فنجحتِ}. هكذا يتعلّم الأذكياء.',
};

/** the question store of each built lesson (engine PoolItem): challenge, review bank, optional challenge, exam bank */
export const POOL = [
  ...['د01-تحد-س1', 'د01-تحد-س2', 'د01-تحد-س3', 'د01-تحد-س4', 'د01-م1', 'د01-م2', 'د01-م3', 'د01-تحدي', 'امتحان-س001', 'امتحان-س002'].map(qid => ({ qid, lesson: 'د01' })),
];

// The lesson text of الصف الثاني · الرياضيات د02 onward and the two exam banks, built from the book file by
// tools/g2-math-lessons.py into public/school-data/g2-math/lessons.json (shown text with digits; each line keeps its voice id,
// null when the line has no recording).
export type GLine = { id: string | null; text: string };
export type GCard = GLine & { right?: boolean; reply?: GLine };
export type GQ = { qid: string; form: string; q: GLine; cards: GCard[]; hint: GLine; explain: GLine; note: GLine };
export type GL = {
  id: string; name: string; role: string; scene: string;
  predict: { q: GLine; cards: GCard[]; solution: GLine };
  discover: { instr: string | null; act: string; result: string; card: GLine; more?: GLine }[];
  try: { title: string; instr: string | null; desc: string; result: GLine | null };
  challenge: GQ[];
  recall: { sentence: { chips: string[]; line: GLine }; missing: { qid: string; q: GLine; cards: GCard[] } };
  extra: { qid: string; q: GLine; cards: GCard[]; explain: GLine | null } | null;
  bank: { qid: string; q: GLine; cards: GCard[]; examSkip?: boolean }[];
  family: GLine | null;
};
export type ExamQ = { qid: string; lesson: string; form: string; q: GLine; cards: GCard[]; examSkip?: boolean };
export type GData = { book: string; lessons: GL[]; exam: ExamQ[] };

let cache: Promise<GData> | null = null;
export const loadLessons = () =>
  (cache ??= fetch(new URL('school-data/g2-math/lessons.json', document.baseURI).href).then(r => {
    if (!r.ok) throw new Error('lessons.json ' + r.status);
    return r.json() as Promise<GData>;
  }).catch(e => { cache = null; throw e; }));

// The explainer player of the new curriculum (الصف الثاني · الرياضيات: الشرح الأول «طائرة المقاعد», الشرح الثاني «أكواب الأصدقاء»).
// The narration (شرح1.mp3, never processed, playbackRate 1) is the clock: the scene renders at audio.currentTime.
// After the voice ends the clock runs on for the scene's silent tail (TOTAL - narration), e.g. the answer of «٣ × ٤ = ؟»
// in explainer 1 (review item 6); the end buttons come once the tail has played.
// Reduced motion: each beat shows its settled picture (STILLS).
// The first viewing plays to the end (no skip); a stop resumes from the start of the part it stopped in.
// Captions (review item 55): the sentence being spoken, always shown under the stage (a side column on wide screens), word by
// word as it is said, with the spoken numbers written as digits (SAY_NUM of each scene, school/digits.tsx for readable
// digits). One start button only, in the action bar (review item 20); before the start the stage shows a short line of
// what the explainer is about.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp, useProfile } from '../state/store';
import { back } from '../ui/nav';
import { StageView } from '../explainer/StageView';
import * as X1 from '../explainer/scenes/g2-math/explain1';
import * as X2 from '../explainer/scenes/g2-math/explain2';
import { g, useProgress } from '../school/book';
import { Sfx } from '../school/sfx';
import { usePrefersReduced } from '../ui/kit';
import { BOOK_ID } from '../school/curriculum/g2-math';
import { ReviewBar, useReview } from '../school/review';
import { Num } from '../school/digits';
import { Sound } from '../audio/SoundManager';
import '../styles/g2-explain.css';

/** each explainer: its scene, the lesson it leads to, its title and the stage's spoken-free description */
const EXPLAINERS = {
  'شرح1': { x: X1, next: 'د01', title: 'الشرح الأول', label: 'من مقاعد الطائرة إلى حُزَم الأقلام وصناديقها والبالونات: نعدّ بالعشرات والمئات حتى الألف، ونتعرّف على الضرب: ٣ × ٤ = ١٢' },
  'شرح2': { x: X2, next: 'د12', title: 'الشرح الثاني', label: 'اثنا عشر قلمًا لثلاثة أصدقاء: نوزّعها بالتساوي فيأخذ كلّ صديق ٤ أقلام، ثم القياس والوزن والأيام والأشكال، ولقب فارس الأرقام' },
} as const;
type Word = { w: string; start: number; end: number };
type Seg = { id: string; start: number; end: number; words: Word[] };
const url = (f: string) => new URL(`school-data/${BOOK_ID}/audio/${encodeURIComponent(f)}`, document.baseURI).href;

/** the narration as caption sentences: each word with what the caption shows for it (numbers as digits) */
type Cap = { start: number; words: { show: string; start: number }[] };
function sentences(segs: Seg[], sayNum: Record<string, string>): Cap[] {
  const out: Cap[] = [];
  for (const s of segs) {
    let cur: Cap | null = null;
    for (const w of s.words) {
      if (!cur) { cur = { start: w.start, words: [] }; out.push(cur); }
      const show = sayNum[w.w] ?? w.w;
      if (show !== '') cur.words.push({ show, start: w.start });   // '' = said as part of the word before («اثنا عَشَر» -> «١٢»)
      if (/[.!?؟…]$/.test(w.w)) cur = null;
    }
  }
  return out;
}

export function CExplain() {
  const id = useApp(s => (s.school.stage === 'شرح2' ? 'شرح2' : 'شرح1'));
  return <Player key={id} ID={id} />;
}

function Player({ ID }: { ID: keyof typeof EXPLAINERS }) {
  const X = EXPLAINERS[ID], { scene, STILLS, TOTAL, SAY_NUM, POSTER } = X.x;
  const review = useReview();
  const still = (t: number) => { let v = 0.01; for (const [from, to] of STILLS) if (t >= from) v = to; return v; };
  const p = useProfile();
  const gender = p?.gender ?? 'm';
  const reduced = usePrefersReduced();
  const st = useProgress(s => (p ? s.p[p.id]?.[BOOK_ID]?.[ID] : undefined));
  const seen = !!st?.done;
  const audio = useMemo(() => { const a = new Audio(url(`${ID}.mp3`)); a.preload = 'auto'; a.playbackRate = 1; return a; }, []);
  const [segs, setSegs] = useState<Seg[]>([]);
  const [state, setState] = useState<'ready' | 'play' | 'pause' | 'end'>('ready');
  const [t, setT] = useState(0);
  const now = useRef(0);                       // the scene clock (s)
  const endAt = useRef<number | null>(null);   // performance.now() when the voice ended (the silent tail runs from there)
  const voiceOn = Sound.get().voice;
  const caps = useMemo(() => sentences(segs, SAY_NUM), [segs, SAY_NUM]);

  useEffect(() => {
    fetch(url(`${ID}-توقيت.json`)).then(r => r.json()).then(j => setSegs(j.segments)).catch(() => {});
    audio.muted = !voiceOn;
    // resume from the start of the part the child stopped in
    if (st?.pos && !st.done) audio.currentTime = st.pos;
    const onEnd = () => {
      endAt.current = performance.now(); setState('end');
      if (p) useProgress.getState().set(p.id, BOOK_ID, ID, { done: true, pos: 0 });
      Sfx.play('stage-done');
    };
    audio.addEventListener('ended', onEnd);
    return () => { audio.pause(); audio.removeEventListener('ended', onEnd); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio]);

  // the clock: the narration while it plays, then the silent tail up to TOTAL (explainers have no sound effects: owner decision 2026-12-06)
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const voiceEnd = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : audio.currentTime;
      const v = endAt.current == null ? audio.currentTime : Math.min(TOTAL, voiceEnd + (performance.now() - endAt.current) / 1000);
      now.current = v; setT(v);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [audio, TOTAL]);

  // remember the part we are in (so a stop resumes there)
  const segNow = segs.find(s => t >= s.start && t < s.end + 0.6) ?? null;
  useEffect(() => {
    if (!p || !segNow || seen) return;
    useProgress.getState().set(p.id, BOOK_ID, ID, { pos: segNow.start });
  }, [segNow?.id]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (!p) return null;
  const play = () => { Sfx.play('tap'); void audio.play().then(() => setState('play')).catch(() => setState('pause')); };
  const pause = () => { Sfx.play('tap'); audio.pause(); setState('pause'); };
  const again = () => { endAt.current = null; audio.currentTime = 0; now.current = 0; play(); };
  const clock = () => (reduced ? still(now.current) : now.current);
  const toLesson = () => { Sfx.play('tap'); useApp.getState().openSchool(BOOK_ID, X.next, 'clesson'); };
  const tailDone = state === 'end' && t >= TOTAL - 0.05;

  // the caption: the sentence being said (kept through the pause after it, until the next one starts)
  const ci = caps.reduce((k, c, i) => (t >= c.start - 0.15 ? i : k), -1);
  const cap = state === 'ready' || ci < 0 ? null : caps[ci];

  return (
    <div className="screen cx-screen" dir="rtl">
      <header className="cl-top">
        <button className="back-btn cx-back" aria-label="رجوع" onClick={() => { audio.pause(); back('cbook'); }}>
          <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
        </button>
        <h1 className="cx-title">{X.title}</h1>
        <div className="cx-bar" aria-hidden><i style={{ width: `${Math.min(100, (t / TOTAL) * 100)}%` }} /></div>
        <ReviewBar id={ID} />
      </header>
      <main className="cx-stage">
        <StageView scene={scene} clock={clock} label={X.label} />
        {state === 'ready' && <p className="cx-poster" aria-hidden><Num text={POSTER} /></p>}
      </main>
      <p className="cx-caption cx-cap" aria-live="off">
        {cap && <span className="cx-line">{cap.words.map((w, i) => (
          <span key={i}>{i ? ' ' : ''}<span className={t >= w.start ? 'said' : undefined}><Num text={w.show} /></span></span>
        ))}</span>}
      </p>
      <footer className="cl-action">
        {state === 'ready' && (
          <button className="cbtn cx-go" onClick={play}>
            <svg viewBox="0 0 24 24" aria-hidden><path d="M8 5v14l11-7z" /></svg>
            {g(st?.pos && !seen ? '{تابع|تابعي} الشرح' : '{ابدأ|ابدئي} الشرح', gender)}
          </button>
        )}
        {state === 'play' && <button className="cbtn ghost" onClick={pause}>إيقاف</button>}
        {state === 'pause' && <button className="cbtn" onClick={play}>نكمّل</button>}
        {state === 'play' && (seen || review) && <button className="cbtn ghost" onClick={() => { audio.pause(); toLesson(); }}>إلى الدرس</button>}
        {state === 'end' && !tailDone && <span className="cl-wait" />}
        {tailDone && <><button className="cbtn ghost" onClick={again}>{g('{شاهد|شاهدي} مرة أخرى', gender)}</button><button className="cbtn" onClick={toLesson}>إلى الدرس</button></>}
      </footer>
    </div>
  );
}

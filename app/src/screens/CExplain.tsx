// The explainer player of the new curriculum (الصف الثاني · الرياضيات: الشرح الأول «طائرة المقاعد», الشرح الثاني «أكواب الأصدقاء»).
// The narration (شرح1.mp3, never processed, playbackRate 1) is the clock: the scene renders at audio.currentTime.
// Effects fire when the clock crosses their time. Reduced motion: each beat shows its settled picture (STILLS).
// The first viewing plays to the end (no skip); a stop resumes from the start of the part it stopped in.
// When the voice is off in the settings the audio still runs silently as the clock, and the words are shown as text.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp, useProfile } from '../state/store';
import { back } from '../ui/nav';
import { StageView } from '../explainer/StageView';
import * as X1 from '../explainer/scenes/g2-math/explain1';
import * as X2 from '../explainer/scenes/g2-math/explain2';
import { g, useProgress } from '../school/book';
import { Sfx } from '../school/sfx';
import { Sound } from '../audio/SoundManager';
import { usePrefersReduced } from '../ui/kit';
import { BOOK_ID } from '../school/curriculum/g2-math';

/** each explainer: its scene, the lesson it leads to, its title and the stage's spoken-free description */
const EXPLAINERS = {
  'شرح1': { x: X1, next: 'د01', title: 'الشرح الأول', label: 'من مقاعد الطائرة إلى مكعّبات العدّ والبالونات: نعدّ بالعشرات والمئات حتى الألف' },
  'شرح2': { x: X2, next: 'د12', title: 'الشرح الثاني', label: 'اثنا عشر قلمًا لثلاثة أصدقاء: نوزّعها بالتساوي، ثم القياس والوزن والأيام والأشكال، ولقب فارس الأرقام' },
} as const;
type Seg = { id: string; start: number; end: number; words: { w: string; start: number; end: number }[] };
const url = (f: string) => new URL(`school-data/${BOOK_ID}/audio/${encodeURIComponent(f)}`, document.baseURI).href;

export function CExplain() {
  const id = useApp(s => (s.school.stage === 'شرح2' ? 'شرح2' : 'شرح1'));
  return <Player key={id} ID={id} />;
}

function Player({ ID }: { ID: keyof typeof EXPLAINERS }) {
  const X = EXPLAINERS[ID], { scene, STILLS, TOTAL } = X.x;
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
  const last = useRef(0);
  const voiceOn = Sound.get().voice;

  useEffect(() => {
    fetch(url(`${ID}-توقيت.json`)).then(r => r.json()).then(j => setSegs(j.segments)).catch(() => {});
    audio.muted = !voiceOn;
    // resume from the start of the part the child stopped in
    if (st?.pos && !st.done) audio.currentTime = st.pos;
    const onEnd = () => { setState('end'); if (p) useProgress.getState().set(p.id, BOOK_ID, ID, { done: true, pos: 0 }); Sfx.play('stage-done'); };
    audio.addEventListener('ended', onEnd);
    return () => { audio.pause(); audio.removeEventListener('ended', onEnd); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio]);

  // the shown time follows the clock (explainers have no sound effects: owner decision 2026-12-06)
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const now = audio.currentTime;
      last.current = now; setT(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [audio]);

  // remember the part we are in (so a stop resumes there)
  const segNow = segs.find(s => t >= s.start && t < s.end + 0.6) ?? null;
  useEffect(() => {
    if (!p || !segNow || seen) return;
    useProgress.getState().set(p.id, BOOK_ID, ID, { pos: segNow.start });
  }, [segNow?.id]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (!p) return null;
  const play = () => { Sfx.play('tap'); last.current = audio.currentTime; void audio.play().then(() => setState('play')).catch(() => setState('pause')); };
  const pause = () => { Sfx.play('tap'); audio.pause(); setState('pause'); };
  const again = () => { audio.currentTime = 0; last.current = 0; play(); };
  const caption = !voiceOn && segNow ? segNow.words.filter(w => w.start <= t).map(w => w.w).join(' ') : '';
  const clock = () => (state === 'end' ? TOTAL : reduced ? still(audio.currentTime) : audio.currentTime);
  const toLesson = () => { Sfx.play('tap'); useApp.getState().openSchool(BOOK_ID, X.next, 'clesson'); };

  return (
    <div className="screen cx-screen" dir="rtl">
      <header className="cl-top">
        <button className="back-btn cx-back" aria-label="رجوع" onClick={() => { audio.pause(); back('cbook'); }}>
          <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
        </button>
        <h1 className="cx-title">{X.title}</h1>
        <div className="cx-bar" aria-hidden><i style={{ width: `${Math.min(100, (t / TOTAL) * 100)}%` }} /></div>
      </header>
      <main className="cx-stage">
        <StageView scene={scene} clock={clock} label={X.label} />
        {state === 'ready' && (
          <button className="cx-start" onClick={play} aria-label={g('{ابدأ|ابدئي} الشرح', gender)}>
            <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
          </button>
        )}
      </main>
      {caption && <p className="cx-caption">{caption}</p>}
      <footer className="cl-action">
        {state === 'play' && <button className="cbtn ghost" onClick={pause}>إيقاف</button>}
        {state === 'pause' && <button className="cbtn" onClick={play}>نكمّل</button>}
        {state === 'play' && seen && <button className="cbtn ghost" onClick={() => { audio.pause(); toLesson(); }}>إلى الدرس</button>}
        {state === 'end' && <><button className="cbtn ghost" onClick={again}>{g('{شاهد|شاهدي} مرة أخرى', gender)}</button><button className="cbtn" onClick={toLesson}>إلى الدرس</button></>}
        {state === 'ready' && <button className="cbtn" onClick={play}>{g('{ابدأ|ابدئي}', gender)}</button>}
      </footer>
    </div>
  );
}

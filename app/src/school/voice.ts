// The narrator for the curriculum lessons, by the rules of الصوت/01-تشغيل-أصوات-الدروس.md:
//   one clip at a time (a new line stops the old one at once) · the index (audio-index.json) is the only reference ·
//   boy/girl version by the child's gender · clips in order with a real silence of gap_after between them ·
//   playbackRate is always 1.0, no processing · a missing clip shows the text, plays nothing, logs 'missing-audio' ·
//   effects duck to 30 % while the narrator talks · the fixed phrases (ث-…) come from school-data/common/phrases.
import { useSyncExternalStore } from 'react';
import { Sfx } from './sfx';
import { logError } from '../ui/ErrorBoundary';
import { Sound } from '../audio/SoundManager';

type Clip = { clip: string; lang: string; gap_after: number };
type Row = { الكل?: Clip[]; ذ?: Clip[]; ث?: Clip[]; قارئ?: string };
type Index = { book: string; rows: Record<string, Row> };

const base = () => new URL('school-data/', document.baseURI).href;
const indexes = new Map<string, Promise<Index | null>>();
const loaded = new Map<string, Index>();
export function loadVoiceIndex(book: string) {
  if (!indexes.has(book)) indexes.set(book, fetch(`${base()}${book}/audio-index.json`).then(r => (r.ok ? r.json() : null))
    .then((ix: Index | null) => { if (ix) loaded.set(book, ix); return ix; }).catch(() => null));
  return indexes.get(book)!;
}
const isPhrase = (id: string) => id.startsWith('ث-');
/** Does this line have a voice? (only then the «اسمع تاني» button is shown) */
export const hasVoice = (book: string, id: string) => isPhrase(id) || !!loaded.get(book)?.rows[id];

let speaking: string | null = null, token = 0, current: HTMLAudioElement | null = null, timer = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(f => f());
const cache = new Map<string, HTMLAudioElement>();
function audioFor(url: string) {
  let a = cache.get(url);
  if (!a) { a = new Audio(url); a.preload = 'auto'; cache.set(url, a); }
  return a;
}
function urlsFor(book: string, id: string, gender: 'm' | 'f'): { url: string; gap: number }[] | null {
  if (isPhrase(id)) return [{ url: `${base()}common/phrases/${encodeURIComponent(id)}.mp3`, gap: 0 }];
  const row = loaded.get(book)?.rows[id]; if (!row) return null;
  const clips = row.ذ && row.ث ? (gender === 'f' ? row.ث : row.ذ) : row.الكل; if (!clips) return null;
  return clips.map(c => ({ url: `${base()}${book}/audio/${encodeURIComponent(c.clip)}.mp3`, gap: c.gap_after }));
}

let cancel: (() => void) | null = null;
export const Voice = {
  /** stop whatever is speaking (any touch of the child stops the voice, rule ٤-٧) */
  stop() {
    token++; clearTimeout(timer);
    const c = cancel; cancel = null; c?.();      // the line that was speaking resolves (interrupted) instead of waiting forever
    if (current) { current.pause(); current.currentTime = 0; current = null; }
    if (speaking) { speaking = null; Sfx.duck(false); emit(); }
  },
  /** Speak one line (or several in order, e.g. instruction then question). Resolves when done or interrupted. */
  async say(book: string, ids: string | string[], gender: 'm' | 'f'): Promise<boolean> {
    Voice.stop();
    const my = ++token, list = Array.isArray(ids) ? ids : [ids];
    if (!Sound.get().voice) return false;
    await loadVoiceIndex(book);
    for (const id of list) {
      if (my !== token) return false;
      const parts = urlsFor(book, id, gender);
      if (!parts) { void logError(new Error(`missing-audio ${book} ${id}`), 'missing-audio'); continue; }
      speaking = id; Sfx.duck(true); emit();
      for (const p of parts) {
        if (my !== token) return false;
        const a = audioFor(p.url); current = a; a.playbackRate = 1; a.currentTime = 0;
        const ok = await new Promise<boolean>(res => {
          cancel = () => res(false);
          a.onended = () => res(true);
          a.onerror = () => { void logError(new Error(`missing-audio ${p.url}`), 'missing-audio'); res(true); };
          a.play().catch(() => res(false));
        });
        if (!ok || my !== token) return false;
        cancel = null;
        if (p.gap > 0) await new Promise<void>(r => { cancel = r; timer = window.setTimeout(r, p.gap * 1000); });
        cancel = null;
      }
    }
    if (my === token) { speaking = null; current = null; Sfx.duck(false); emit(); }
    return my === token;
  },
  /** fetch the clips of the next stage into memory (rule ٨-٢) */
  preload(book: string, ids: string[], gender: 'm' | 'f') {
    void loadVoiceIndex(book).then(() => ids.forEach(id => urlsFor(book, id, gender)?.forEach(p => audioFor(p.url))));
  },
  speaking: () => speaking,
};
export const useSpeaking = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f); }, () => speaking);

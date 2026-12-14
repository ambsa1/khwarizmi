// The review code: chosen by the parent on this device the first time review mode is opened, kept here only as a
// slow salted hash (never the code itself). Forgotten? the developer code, or the family's personal code, clears it.
const KEY = 'khawarizmi.reviewGate';
const ITER = 210000;
type Gate = { salt: string; hash: string; iter: number };
const enc = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const dec = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

function read(): Gate | null {
  try { const g = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return g && g.salt && g.hash ? g : null; } catch { return null; }
}
async function derive(code: string, salt: Uint8Array, iter: number) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code.normalize('NFC').trim()), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, 256));
}
export const hasReviewCode = () => read() !== null;
export async function setReviewCode(code: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(code, salt, ITER);
  localStorage.setItem(KEY, JSON.stringify({ salt: enc(salt), hash: enc(hash), iter: ITER } satisfies Gate));
}
export async function checkReviewCode(code: string) {
  const g = read();
  if (!g) return false;
  try {
    const got = await derive(code, dec(g.salt), g.iter), want = dec(g.hash);
    return got.length === want.length && got.every((v, i) => v === want[i]);
  } catch { return false; }
}
export const clearReviewCode = () => localStorage.removeItem(KEY);

import React from 'react';
import {AbsoluteFill, useCurrentFrame, interpolate, spring, useVideoConfig, Easing} from 'remotion';
import {getLength, getPointAtLength} from '@remotion/paths';
import {loadFont as loadAlex} from '@remotion/google-fonts/Alexandria';
import {loadFont as loadBaloo} from '@remotion/google-fonts/BalooBhaijaan2';

const {fontFamily: ALEX} = loadAlex('normal', {weights: ['500', '600', '700'], subsets: ['arabic', 'latin']});
const {fontFamily: BALOO} = loadBaloo('normal', {weights: ['700', '800'], subsets: ['arabic', 'latin']});

/* ---------- الألوان ---------- */
const C = {ink: '#2B2118', soft: '#C4B39B', gold: '#FFB627', goldD: '#C98A00', nile: '#1F5FAD', nileL: '#E3EDFA', card: '#FFFBF3', line: '#E8D7B8'};

/* ---------- النص: مقاطع، وكل مقطع سطرين بالكتير ---------- */
type Tok = {t: string; k?: boolean; pre?: string; post?: string; cue?: string};
type Chunk = {start: number; lines: Tok[][]};
const w = (t: string, o: Partial<Tok> = {}): Tok => ({t, ...o});
const RAW: {start: number; lines: Tok[][]}[] = [
  {start: 18, lines: [[w('اليوم'), w('يا'), w('أحباب'), w('حنتكلم'), w('عن')], [w('الجهاز التنفسي', {k: true, cue: 'reveal'})]]},
  {start: 0, lines: [[w('بيدخّل'), w('الأكسجين', {k: true, cue: 'o2'}), w('للجسم')], [w('وبيطلّع'), w('ثاني أكسيد الكربون', {k: true, cue: 'co2'})]]},
  {start: 0, lines: [[w('بيتكوّن'), w('من'), w('الأنف', {k: true, post: '،', cue: 'f:nose'}), w('البلعوم', {k: true, pre: 'و', post: '،', cue: 'f:pharynx'})], [w('الحنجرة', {k: true, pre: 'و', post: '،', cue: 'f:larynx'}), w('القصبة', {k: true, pre: 'و', post: '،', cue: 'f:trachea'}), w('الرئتين', {k: true, pre: 'و', cue: 'f:lungs'})]]},
  {start: 0, lines: [[w('الأنف', {k: true, cue: 'f:nose'}), w('بينضّف'), w('الهوا'), w('من'), w('الغبار', {k: true, cue: 'dust'})]]},
  {start: 0, lines: [[w('دخول'), w('الهوا'), w('اسمه'), w('الشهيق', {k: true, post: '،', cue: 'in'})], [w('وطلوعه'), w('اسمه'), w('الزفير', {k: true, cue: 'out'})]]},
];
/* توقيت الكلمات (تقريبي هنا، وفي التطبيق بيجي من ملف توقيت الصوت) */
type TT = Tok & {s: number; e: number};
type CT = {start: number; end: number; lines: TT[][]};
const CHUNKS: CT[] = [];
let f = 18;
for (const r of RAW) {
  const st = f;
  const lines = r.lines.map((ln) =>
    ln.map((tk) => {
      const len = (tk.pre || '').length + tk.t.replace(/\s/g, '').length;
      const d = Math.round(7 + len * 2.3 + (tk.k ? 8 : 0) + (tk.post ? 6 : 0));
      const o = {...tk, s: f, e: f + d};
      f += d + 2;
      return o;
    })
  );
  f += 34;
  CHUNKS.push({start: st, end: f, lines});
}
export const TOTAL = f + 40;
const allTok = CHUNKS.flatMap((c) => c.lines.flat());
const cueAt = (name: string) => allTok.find((t) => t.cue === name)?.s ?? -999;
const cuesFlash = allTok.filter((t) => t.cue?.startsWith('f:')).map((t) => ({part: t.cue!.slice(2), s: t.s}));

/* ---------- الرسم ---------- */
const BODY = 'M640 470C700 430 722 330 692 250C662 170 592 128 520 138C448 148 408 198 404 258C402 284 398 300 388 318C376 336 368 350 382 358C392 364 400 372 400 386C400 404 404 424 414 440C430 458 456 466 478 472L482 520C484 560 470 590 420 610C330 640 262 690 242 790L222 1150L858 1150L838 790C818 690 760 640 690 615C660 600 646 570 646 530Z';
const NASAL = 'M406 345C440 328 500 324 546 339C557 345 559 356 553 363C520 356 470 353 412 356Z';
const LUNG_R = 'M168 140C150 132 118 150 104 196C94 230 96 266 108 282C124 291 150 287 166 277C172 240 172 180 168 140Z';
const LUNG_L = 'M192 140C210 132 242 150 256 196C266 230 264 266 252 282C236 291 212 287 197 279C201 264 210 253 206 241C200 229 194 222 194 207C194 181 194 160 192 140Z';
const TREE = 'M180 150L152 172M180 150L208 172M152 172L130 198M152 172L146 214M130 198L116 222M130 198L132 238M146 214L148 252M146 214L124 258M208 172L230 198M208 172L216 214M230 198L246 222M230 198L230 240M216 214L214 252M216 214L240 258';
const AIR_L = 'M384 350C430 334 500 330 548 346C556 380 552 440 546 490L535 520L535 704L462 761L405 829';
const AIR_R = 'M384 350C430 334 500 330 548 346C556 380 552 440 546 490L535 520L535 704L608 761L665 829';
const DUST = 'M190 250C250 270 320 320 382 349';
const LEN_L = getLength(AIR_L), LEN_R = getLength(AIR_R), LEN_D = getLength(DUST);
const POINT: Record<string, [number, number][]> = {
  nose: [[386, 346]], pharynx: [[552, 420]], larynx: [[540, 505]], trachea: [[535, 612]], lungs: [[418, 860], [652, 860]],
};

const Flash: React.FC<{x: number; y: number; s: number; until: number}> = ({x, y, s, until}) => {
  const fr = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (fr < s) return null;
  const p = (fr - s) / 26;
  const live = fr < until;
  const pop = spring({frame: fr - s, fps, config: {damping: 12, stiffness: 180}});
  const fade = live ? 1 : interpolate(fr - until, [0, 12], [1, 0], {extrapolateRight: 'clamp'});
  if (fade <= 0) return null;
  const breath = 0.75 + 0.25 * Math.sin((fr - s) / 6);
  return (
    <g opacity={fade}>
      <circle cx={x} cy={y} r={70} fill="url(#glow)" opacity={0.9 * breath} />
      {[0, 1].map((i) => {
        const q = ((fr - s - i * 13) % 40) / 40;
        if (fr - s - i * 13 < 0) return null;
        return <circle key={i} cx={x} cy={y} r={22 + q * 70} fill="none" stroke={C.gold} strokeWidth={6 * (1 - q)} opacity={(1 - q) * 0.9} />;
      })}
      <circle cx={x} cy={y} r={15 * pop} fill="#fff" stroke={C.gold} strokeWidth={6} />
    </g>
  );
};

const Dots: React.FC<{kind: 'o2' | 'co2'; s: number}> = ({kind, s}) => {
  const fr = useCurrentFrame();
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 10; i++) {
    const st = s + i * 5;
    const k = (fr - st) / 50;
    if (k < 0 || k > 1) continue;
    const e = Easing.inOut(Easing.cubic)(k);
    const path = i % 2 ? AIR_R : AIR_L;
    const L = i % 2 ? LEN_R : LEN_L;
    const pos = kind === 'o2' ? e : 1 - e;
    const pt = getPointAtLength(path, L * pos);
    const op = k < 0.1 ? k * 10 : k > 0.85 ? (1 - k) * 6.6 : 1;
    out.push(
      kind === 'o2' ? (
        <g key={i} opacity={op}><circle cx={pt.x} cy={pt.y} r={13} fill={C.nile} /><circle cx={pt.x - 4} cy={pt.y - 4} r={4} fill="#BFD6F5" /></g>
      ) : (
        <g key={i} opacity={op * 0.9}><circle cx={pt.x} cy={pt.y} r={12} fill="#8C8C8C" /><circle cx={pt.x + 12} cy={pt.y + 5} r={8} fill="#A9A9A9" /></g>
      )
    );
  }
  return <>{out}</>;
};

const Dust: React.FC<{s: number}> = ({s}) => {
  const fr = useCurrentFrame();
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 9; i++) {
    const st = s + i * 6;
    const k = (fr - st) / 40;
    if (k < 0 || k > 1.4) continue;
    const e = Easing.out(Easing.quad)(Math.min(1, k));
    const pt = getPointAtLength(DUST, LEN_D * e * 0.97);
    const jitter = (i % 3 - 1) * 14 * (1 - e);
    const op = k > 1 ? Math.max(0, 1 - (k - 1) * 2.5) : 1;
    out.push(<circle key={i} cx={pt.x} cy={pt.y + jitter} r={7} fill="#8A5A3B" opacity={op} />);
  }
  return <>{out}</>;
};

const Figure: React.FC = () => {
  const fr = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rev = cueAt('reveal');
  const a0 = spring({frame: fr - 4, fps, config: {damping: 200}});
  const organs = interpolate(fr, [rev - 10, rev + 20], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  /* التنفّس */
  const tin = cueAt('in'), tout = cueAt('out');
  let b = Math.sin(fr / 30 * Math.PI * 0.5) * 0.012;
  const inh = spring({frame: fr - tin, fps, config: {damping: 18, stiffness: 40}});
  const exh = spring({frame: fr - tout, fps, config: {damping: 18, stiffness: 40}});
  const deep = fr >= tin ? 0.08 * inh - 0.08 * (fr >= tout ? exh : 0) : 0;
  b += deep;
  const dia = Math.max(0, deep) * 70;
  /* الجزء الحالي: الباقي بيخفت شوية */
  const curFlash = [...cuesFlash].reverse().find((c) => fr >= c.s);
  const flashEnd = cueAt('dust') + 10;
  const focus = curFlash && fr < flashEnd ? curFlash.part : null;
  const dim = (p: string) => (focus && focus !== p ? 0.45 : 1);
  return (
    <svg viewBox="0 0 1080 1150" style={{width: '100%', height: '100%'}}>
      <defs>
        <radialGradient id="bg" cx="50%" cy="40%" r="75%"><stop offset="0" stopColor="#FFF9EE" /><stop offset="1" stopColor="#F2E0C3" /></radialGradient>
        <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EEDDC5" /><stop offset="1" stopColor="#DFC6A6" /></linearGradient>
        <radialGradient id="lung" cx="40%" cy="30%" r="80%"><stop offset="0" stopColor="#FBC6C3" /><stop offset=".55" stopColor="#EE959A" /><stop offset="1" stopColor="#C9636F" /></radialGradient>
        <linearGradient id="cart" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#E9D3BC" /><stop offset=".5" stopColor="#FFF4E6" /><stop offset="1" stopColor="#E2C6A8" /></linearGradient>
        <radialGradient id="glow"><stop offset="0" stopColor="#FFE59A" stopOpacity="1" /><stop offset=".55" stopColor="#FFC94D" stopOpacity=".55" /><stop offset="1" stopColor="#FFB627" stopOpacity="0" /></radialGradient>
        <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#5A3E22" floodOpacity=".18" /></filter>
      </defs>
      <rect width="1080" height="1150" fill="url(#bg)" />
      <g opacity={a0} transform={`translate(0 ${(1 - a0) * 40})`}>
        <path d={BODY} fill="url(#skin)" filter="url(#soft)" />
        <g opacity={organs}>
          <path d={NASAL} fill="#F7C9C5" stroke="#D08A90" strokeWidth={3} opacity={dim('nose')} />
          <rect x={538} y={350} width={24} height={146} rx={12} fill="#F0A7A6" stroke="#C9727B" strokeWidth={4} opacity={dim('pharynx')} />
          <rect x={518} y={488} width={44} height={38} rx={14} fill="#E7B98F" stroke="#B9875C" strokeWidth={4} opacity={dim('larynx')} />
          <g opacity={dim('trachea')}>
            <rect x={521} y={524} width={28} height={184} rx={12} fill="url(#cart)" stroke="#B9875C" strokeWidth={4} />
            {[...Array(10)].map((_, i) => <path key={i} d={`M524 ${540 + i * 16}h22`} stroke="#C9A37F" strokeWidth={4} strokeLinecap="round" />)}
          </g>
          <g opacity={dim('lungs')} transform={`translate(535 860) scale(${1 + b} ${1 + b * 1.25}) translate(-535 -860)`}>
            <g transform="translate(67 314) scale(2.6)">
              <path d="M196 214c10-9 26-2 23 14c-3 13-17 23-24 28c-5-6-13-16-13-27c0-12 9-19 14-15z" fill="#B8394A" opacity={0.85} />
              <path d={LUNG_R} fill="url(#lung)" stroke="#B4505D" strokeWidth={1.4} />
              <path d={LUNG_L} fill="url(#lung)" stroke="#B4505D" strokeWidth={1.4} />
              <path d="M106 210C130 206 150 214 166 206M108 248C126 238 146 236 162 226M254 226C236 220 214 214 197 198" fill="none" stroke="#B4505D" strokeWidth={0.9} opacity={0.5} />
              <ellipse cx={128} cy={186} rx={13} ry={25} fill="#fff" opacity={0.22} transform="rotate(18 128 186)" />
              <ellipse cx={236} cy={186} rx={11} ry={23} fill="#fff" opacity={0.18} transform="rotate(-18 236 186)" />
              <path d={TREE} fill="none" stroke="#FFF1E6" strokeWidth={2.2} strokeLinecap="round" />
            </g>
          </g>
          <g transform="translate(67 314) scale(2.6)">
            <path d={`M96 ${290 + dia * 0.12}C140 ${262 + dia * 0.3} 220 ${262 + dia * 0.3} 264 ${290 + dia * 0.12}`} fill="none" stroke="#C76B4A" strokeWidth={3} strokeLinecap="round" />
          </g>
        </g>
        <Dots kind="o2" s={cueAt('o2')} />
        <Dots kind="co2" s={cueAt('co2')} />
        <Dots kind="o2" s={tin} />
        <Dots kind="co2" s={tout} />
        <Dust s={cueAt('dust') - 20} />
        {cuesFlash.map((c, i) => {
          const next = cuesFlash[i + 1];
          const until = next ? next.s : flashEnd;
          return POINT[c.part].map(([x, y], j) => <Flash key={`${i}-${j}`} x={x} y={y} s={c.s} until={until} />);
        })}
      </g>
    </svg>
  );
};

/* ---------- مربع النص: سطرين ثابتين ---------- */
const Caption: React.FC = () => {
  const fr = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ci = CHUNKS.findIndex((c) => fr >= c.start - 6 && fr < c.end);
  if (ci < 0) return null;
  const c = CHUNKS[ci];
  const enter = spring({frame: fr - (c.start - 6), fps, config: {damping: 200}, durationInFrames: 14});
  const leave = interpolate(fr, [c.end - 8, c.end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const lines = c.lines.length === 1 ? [null, c.lines[0]] : c.lines;
  return (
    <div style={{height: 300, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', opacity: enter * leave, transform: `translateY(${(1 - enter) * 40 - (1 - leave) * 30}px)`}}>
      {lines.map((ln, li) => (
        <div key={li} style={{height: 140, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14, direction: 'rtl', whiteSpace: 'nowrap'}}>
          {ln && ln.map((t, i) => {
            const said = fr >= t.s;
            const now = fr >= t.s && fr < t.e + 6;
            if (!t.k) return <span key={i} style={{fontFamily: ALEX, fontWeight: 600, fontSize: 52, color: said ? C.ink : C.soft}}>{t.t}</span>;
            const pop = spring({frame: fr - t.s, fps, config: {damping: 11, stiffness: 200}});
            const sc = now ? 1 + 0.07 * pop : 1;
            return (
              <span key={i} style={{display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: ALEX, fontWeight: 600, fontSize: 52, color: said ? C.ink : C.soft}}>
                {t.pre}
                <span style={{fontFamily: BALOO, fontWeight: 800, fontSize: 54, lineHeight: '86px', padding: '0 22px', borderRadius: 26, transform: `scale(${sc})`,
                  background: now ? C.gold : said ? C.nileL : 'rgba(227,237,250,.45)', color: now ? C.ink : said ? C.nile : 'rgba(31,95,173,.45)',
                  boxShadow: now ? `0 10px 0 ${C.goldD}` : 'none', marginTop: now ? -10 : 0}}>{t.t}</span>
                              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export const Intro: React.FC = () => {
  const fr = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.card}}>
      <div style={{position: 'absolute', top: 0, left: 0, width: 1080, height: 1150, overflow: 'hidden'}}><Figure /></div>
      <div style={{position: 'absolute', top: 1150, left: 0, width: 1080, height: 1, background: C.line}} />
      <div style={{position: 'absolute', top: 1260, left: 50, right: 50}}><Caption /></div>
      <div style={{position: 'absolute', bottom: 120, left: 60, right: 60, height: 14, borderRadius: 7, background: '#F3E6CF', overflow: 'hidden', direction: 'rtl'}}>
        <div style={{height: '100%', width: `${Math.min(100, (fr / TOTAL) * 100)}%`, background: C.gold, marginInlineStart: 0, float: 'right'}} />
      </div>
    </AbsoluteFill>
  );
};

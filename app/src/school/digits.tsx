// Readable Eastern Arabic numbers for 7-8 year olds (review items 43, 44), for every screen (HTML) and figure (SVG):
//  - the zero «٠» is a tiny dot in every font of the app, so ١٠٠٠ read as «ا•••»: each ٠ is drawn bigger (1.9em) and set
//    back on the middle of the digits; a number gets a little letter-spacing so ١١ and ١٠٠٠ separate clearly;
//  - the comparison signs < > = are never text (right-to-left text mirrors < and >, so the same card showed both shapes):
//    they are drawn as one path whose open side faces the bigger number, with a spoken name for screen readers.
// HTML:  <Num text="..."/> or numNodes(text)   (also turns < > in a sentence into the drawn sign)
// SVG:   svgDigits(text, fontSize) -> tspans for a <text> element; <SignPath/> inside an <svg>; <SignIcon/> inline in HTML.
import { Fragment, type ReactNode } from 'react';
import '../styles/g2-fig.css';

export type Sign = '<' | '>' | '=';
export const SIGN_NAME: Record<Sign, string> = { '>': 'أكبر من', '<': 'أصغر من', '=': 'يساوي' };

/** Which way the sign opens on screen. `first` is the side where the number written FIRST stands: in the book's
 *  right-to-left lines («٥١٩ □ ٥١٤») the first number is on the right. «a > b» opens toward a, «a < b» toward b. */
export function signFacing(sign: Sign, first: 'right' | 'left' = 'right'): 'right' | 'left' | 'both' {
  if (sign === '=') return 'both';
  const other = first === 'right' ? 'left' : 'right';
  return sign === '>' ? first : other;
}

/** the sign as a path in a 100×100 box centred on (0,0): a chevron whose mouth opens to `open`, or two bars */
export function signD(open: 'right' | 'left' | 'both'): string {
  if (open === 'both') return 'M-32 -16 H32 M-32 16 H32';
  // the point is on the closed side
  return open === 'right' ? 'M30 -30 L-28 0 L30 30' : 'M-30 -30 L28 0 L-30 30';
}

/** the sign inside an SVG figure, centred on (x, y), `size` user units tall */
export function SignPath({ sign, x, y, size = 80, color = '#E2A93B', first = 'right' }: { sign: Sign; x: number; y: number; size?: number; color?: string; first?: 'right' | 'left' }) {
  const k = size / 100;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} role="img" aria-label={SIGN_NAME[sign]}>
      <path d={signD(signFacing(sign, first))} fill="none" stroke={color} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** the sign inline in HTML text or on a card (1em tall, follows the text colour); the screen reader says its name */
export function SignIcon({ sign, first = 'right' }: { sign: Sign; first?: 'right' | 'left' }) {
  return (
    <span className="g2-sign">
      <svg viewBox="-50 -50 100 100" aria-hidden focusable="false">
        <path d={signD(signFacing(sign, first))} fill="none" stroke="currentColor" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="g2-sr">{SIGN_NAME[sign]}</span>
    </span>
  );
}

const DIGITS = /[٠-٩][٠-٩٫,]*[٠-٩]|[٠-٩]/g;
/** a comparison sign in a sentence («> أكبر من، و< أصغر من»): the book's Arabic text uses < > for nothing else */
const SIGNS = /[<>]/g;

/** one run of digits: the zeros drawn bigger, the run slightly spaced; read by screen readers as written */
function numRun(run: string, key: string | number): ReactNode {
  if (!run.includes('٠')) return <span key={key} className="g2-num">{run}</span>;
  return (
    <span key={key} className="g2-num">
      <span aria-hidden>{run.split('').map((ch, i) => (ch === '٠' ? <span key={i} className="g2-z">٠</span> : ch))}</span>
      <span className="g2-sr">{run}</span>
    </span>
  );
}

/** text -> nodes: every number made readable, every < > drawn as the sign */
export function numNodes(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  // first the signs (they split the text), then the digit runs inside each piece
  const pieces: (string | Sign)[] = [];
  let last = 0;
  text.replace(SIGNS, (s: string, at: number) => {
    pieces.push(text.slice(last, at), s as Sign);
    last = at + 1;
    return s;
  });
  pieces.push(text.slice(last));
  pieces.forEach((p, i) => {
    if (p === '<' || p === '>') { out.push(<SignIcon key={'s' + i} sign={p} />); return; }
    let j = 0;
    (p as string).replace(DIGITS, (run, at: number) => {
      if (at > j) out.push((p as string).slice(j, at));
      out.push(numRun(run, i + '-' + at));
      j = at + run.length;
      return run;
    });
    if (j < (p as string).length) out.push((p as string).slice(j));
  });
  return out;
}

export function Num({ text }: { text: string }) { return <>{numNodes(text).map((n, i) => <Fragment key={i}>{n}</Fragment>)}</>; }

// ---------------------------------------------------------------------------------------------------- SVG text
/** How far the bigger zero is set down (fraction of the text size) so it sits on the middle of the digits; measured on
 *  the figure font (Baloo Bhaijaan 2: the dot's centre is 0.33 em above the baseline, the digits' middle 0.31 em).
 *  The zero tspan is aligned on the alphabetic baseline, so the result does not depend on the font's ascent/descent. */
const Z = { scale: 1.9, shift: 0.317, spacing: 0.07 };

/** text for an SVG <text>: digit runs spaced, zeros as bigger tspans; other children pass through unchanged */
export function svgDigits(children: ReactNode, size: number): ReactNode {
  if (typeof children === 'number') children = String(children);
  if (typeof children !== 'string') return children;
  const s = children;
  if (!/[٠-٩]/.test(s)) return s;
  const out: ReactNode[] = [];
  let j = 0;
  s.replace(DIGITS, (run, at: number) => {
    if (at > j) out.push(s.slice(j, at));
    out.push(
      <tspan key={at} letterSpacing={run.length > 1 ? size * Z.spacing : undefined}>
        {run.split('').map((ch, i) => (ch === '٠'
          ? <tspan key={i} fontSize={size * Z.scale} alignmentBaseline="alphabetic" baselineShift={-size * Z.shift}>٠</tspan>
          : ch))}
      </tspan>,
    );
    j = at + run.length;
    return run;
  });
  if (j < s.length) out.push(s.slice(j));
  return out;
}

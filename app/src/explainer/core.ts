// The invisible engineering shared by every explainer and lesson stage, ported from
// app/المناهج/عينات-ذهبية/مشترك/explainer-core.js WITH THE SAME BEHAVIOUR (02أ-توجيه-موشن-الرياضيات.md, القسم ١٧):
//   regions + one layout resolver (phone portrait first, landscape from the same build), hero camera windows,
//   the 16px floor for annotations, and a scene clock driven by the narration.
// NOT shared: anything the child sees. Each scene (scenes/<grade>-<book>/...) draws its own world on top of this.
const NS = 'http://www.w3.org/2000/svg';
export const cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const E = {
  oc: (x: number) => 1 - Math.pow(1 - x, 3),                                     // easeOutCubic
  ic: (x: number) => x * x * x,                                                  // easeInCubic
  ioc: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), // easeInOutCubic
  ios: (x: number) => -(Math.cos(Math.PI * x) - 1) / 2,                          // easeInOutSine
  ob: (x: number) => { const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }, // easeOutBack(1.4)
  lin: (x: number) => x,
};
export type Ease = keyof typeof E;
/** progress 0..1 of a move that starts at `a` and lasts `d` seconds, eased */
export const P = (t: number, a: number, d: number, e: Ease = 'oc') => E[e](cl((t - a) / d));
/** Eastern Arabic digits, as in the child's book */
export const AR = (n: number | string) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]).replace(/\./g, '٫');
/** Writes child-facing text that holds numbers into an SVG <text> (review item 44). In the book font the zero is a small
 *  dot and the one a plain stick, so «١٠٠٠» read as «ا•••»: every run of digits gets a little air between its digits and
 *  each ٠ is drawn 1.4× bigger, set down onto the middle of the digits. Same measures as school/digits.tsx (svgDigits),
 *  in em so they follow the 16px floor that `ann` applies to the text's font-size. Western digits become Eastern ones.
 *  Cheap to call every frame: the text is rebuilt only when the string changes. */
export function setNum(t: SVGTextElement, s: string | number) {
  const v = typeof s === 'number' ? AR(s) : s.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
  if (t.dataset.num === v) return;
  t.dataset.num = v;
  while (t.firstChild) t.removeChild(t.firstChild);
  for (const part of v.split(/([٠-٩](?:[٠-٩٫]*[٠-٩])?)/)) {
    if (!part) continue;
    if (!/^[٠-٩]/.test(part)) { t.appendChild(document.createTextNode(part)); continue; }
    const run = document.createElementNS(NS, 'tspan');
    if (part.length > 1) run.setAttribute('letter-spacing', '0.07em');
    for (const ch of part) {
      if (ch !== '٠') { run.appendChild(document.createTextNode(ch)); continue; }
      const z = document.createElementNS(NS, 'tspan');
      // 1.4× the text size; set down 0.15 of the text size (= 0.107 of its own) onto the digits' middle
      z.setAttribute('font-size', '140%'); z.setAttribute('alignment-baseline', 'alphabetic'); z.setAttribute('baseline-shift', '-0.107em');
      z.textContent = ch; run.appendChild(z);
    }
    t.appendChild(run);
  }
}

export type Win = { x: number; y: number; w: number; h: number };
export type Api = {
  svg: SVGSVGElement; defs: SVGDefsElement;
  bg: SVGGElement; hero: SVGGElement; sym: SVGGElement;
  el: <K extends keyof SVGElementTagNameMap>(n: K, a?: Record<string, string | number>, p?: Element) => SVGElementTagNameMap[K];
  set: (e: Element, a: Record<string, string | number>) => void;
  op: (e: Element, a: number) => void;
  draw: (e: SVGElement, k: number) => void;
  txt: (s: string, x: number, y: number, size: number, fill: string, p?: Element, w?: number) => SVGTextElement;
  tr: (e: Element, x: number, y: number, s?: number, r?: number) => void;
  /** register a text inside the hero that must never fall below the 16px floor on the real screen */
  ann: <T extends SVGTextElement | SVGGElement>(e: T) => T;
  /** true = portrait (phone) layout */
  readonly O: boolean;
  onLayout: (f: (portrait: boolean, W: number, H: number) => void) => void;
};
export type Scene = {
  total: number;
  /** the hero camera window at time t (portrait / landscape), in scene units */
  window: (t: number, portrait: boolean) => Win;
  build: (api: Api) => (t: number) => void;
  font?: string;
  minPx?: number;
};

export function mountStage(svg: SVGSVGElement, scene: Scene) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const el: Api['el'] = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, String(a[k])); (p ?? svg).appendChild(e); return e; };
  const set = (e: Element, a: Record<string, string | number>) => { for (const k in a) e.setAttribute(k, String(a[k])); };
  const op = (e: Element, a: number) => { e.setAttribute('opacity', String(a)); (e as SVGElement).style.display = a <= 0.001 ? 'none' : ''; };
  const draw = (e: SVGElement, k: number) => { e.setAttribute('pathLength', '1'); e.setAttribute('stroke-dasharray', '1'); e.setAttribute('stroke-dashoffset', String(1 - k)); };
  const defs = el('defs');
  const clipId = 'hc' + Math.random().toString(36).slice(2, 7);
  const bg = el('g'), heroRoot = el('g'), clip = el('clipPath', { id: clipId }, defs), clipR = el('rect', { x: 0, y: 0, width: 1000, height: 1000 }, clip);
  heroRoot.setAttribute('clip-path', `url(#${clipId})`);
  const inner = el('g', {}, heroRoot), sym = el('g');
  const font = scene.font ?? "'Baloo Bhaijaan 2', 'Cairo', sans-serif";
  const txt = (s: string, x: number, y: number, size: number, fill: string, p?: Element, w = 800) => {
    const t = el('text', { x, y, 'font-size': size, 'font-weight': w, 'font-family': font, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill }, p);
    t.textContent = s; return t;
  };
  const ANN: (SVGTextElement | SVGGElement)[] = [];
  const ann = <T extends SVGTextElement | SVGGElement>(e: T) => { e.dataset.fs = e.getAttribute('font-size') ?? '16'; ANN.push(e); return e; };
  const st = { O: false, L: { ih: 1000 } };
  const hooks: ((o: boolean, W: number, H: number) => void)[] = [];
  const api: Api = {
    svg, defs, bg, hero: inner, sym, el, set, op, draw, txt, ann,
    get O() { return st.O; }, onLayout: f => hooks.push(f),
    tr: (e, x, y, s = 1, r = 0) => e.setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${s})`),
  };
  const render = scene.build(api);
  let last = 0;
  function layout() {
    const r = svg.getBoundingClientRect(), W = Math.max(1, r.width), H = Math.max(1, r.height);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    st.O = W / H < 1;
    let hx, hy, hw, hh, sx, sy, sw, sh;
    if (st.O) { const pad = W * 0.05; sh = Math.max(110, H * 0.14); hw = W - 2 * pad; hh = H - sh - 3 * pad; hx = pad; hy = pad; sx = pad; sw = hw; sy = hy + hh + pad; }
    else { const pad = H * 0.05; hh = H - 2 * pad; hw = Math.min(W * 0.62, hh * 1.6); hx = W - pad - hw; hy = pad; sx = pad; sw = hx - 2 * pad; sh = H * 0.3; sy = (H - sh) / 2; }
    st.L = { ih: (1000 * hh) / hw };
    heroRoot.setAttribute('transform', `translate(${hx} ${hy}) scale(${hw / 1000})`);
    clipR.setAttribute('height', String(st.L.ih));
    const k = Math.min(sw / 1000, sh / 220);
    sym.setAttribute('transform', `translate(${sx + sw / 2} ${sy + sh / 2}) scale(${k})`);
    hooks.forEach(f => f(st.O, W, H));
  }
  function frame(t: number) {
    last = t;
    const c = scene.window(t, st.O), z = Math.min(1000 / c.w, st.L.ih / c.h);
    inner.setAttribute('transform', `translate(500 ${st.L.ih / 2}) scale(${z}) translate(${-c.x} ${-c.y})`);
    render(t);
    const min = scene.minPx ?? 16;
    for (const a of ANN) {
      if (a.style.display === 'none') continue;
      const m = (a as SVGGraphicsElement).getCTM(); if (!m) continue;
      const s = Math.hypot(m.a, m.b), b = +(a.dataset.fs ?? 16);
      a.setAttribute('font-size', String(b * s < min ? min / s : b));
    }
  }
  const onResize = () => { layout(); frame(last); };
  layout(); frame(0);
  addEventListener('resize', onResize);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null; ro?.observe(svg);
  return { frame, layout, destroy: () => { removeEventListener('resize', onResize); ro?.disconnect(); }, get portrait() { return st.O; } };
}

// explainer-core.js — the invisible engineering shared by every explanation.
// Reusable: regions + layout (phone first), hero camera windows, word-synced clock, min sizes, sound, video export hooks.
// NOT reusable: anything the child sees. Each lesson draws its own world on top of this.
(function(){
const NS='http://www.w3.org/2000/svg';
const cl=x=>x<0?0:x>1?1:x,lerp=(a,b,k)=>a+(b-a)*k;
const E={oc:x=>1-Math.pow(1-x,3),ic:x=>x*x*x,ioc:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,ios:x=>-(Math.cos(Math.PI*x)-1)/2,
 ob:x=>{const c=1.4;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)},lin:x=>x};
const P=(t,a,d,e='oc')=>E[e](cl((t-a)/d));
const AR=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]).replace(/\./g,'٫');
window.ExplainerCore={start(cfg){
 const sv=document.getElementById('sv');
 const el=(n,a={},p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);(p||sv).appendChild(e);return e};
 const set=(e,a)=>{for(const k in a)e.setAttribute(k,a[k])};
 const op=(e,a)=>{e.setAttribute('opacity',a);e.style.display=a<=0.001?'none':''};
 const draw=(e,k)=>{e.setAttribute('pathLength',1);e.setAttribute('stroke-dasharray',1);e.setAttribute('stroke-dashoffset',1-k)};
 const defs=el('defs');
 const bgLayer=el('g'),heroRoot=el('g'),clip=el('clipPath',{id:'hc'},defs),clipR=el('rect',{x:0,y:0,width:1000,height:1000},clip);
 heroRoot.setAttribute('clip-path','url(#hc)');const inner=el('g',{},heroRoot),sym=el('g');
 const txt=(s,x,y,size,fill,p,w=800)=>{const t=el('text',{x,y,'font-size':size,'font-weight':w,'font-family':cfg.font||'Baloo Bhaijaan 2','text-anchor':'middle','dominant-baseline':'central',fill},p);t.textContent=s;return t};
 // stacked fraction: numerator over bar over denominator, centred on (x,y)
 const frac=(n,d,x,y,size,fill,p)=>{const g=el('g',{transform:`translate(${x} ${y})`},p);txt(AR(n),0,-size*.62,size,fill,g);el('rect',{x:-size*.45,y:-size*.06,width:size*.9,height:size*.12,rx:size*.06,fill},g);txt(AR(d),0,size*.66,size,fill,g);return g};
 const ANN=[];const ann=e=>{e.dataset.fs=e.getAttribute('font-size');ANN.push(e);return e};
 const EV=[];const ev=(t,k)=>EV.push([t,k]);
 const st={O:false,L:{ih:1000}};const onLayout=[];
 const api={sv,el,set,op,draw,txt,frac,AR,P,E,cl,lerp,defs,bg:bgLayer,hero:inner,sym,ann,ev,get O(){return st.O},onLayout:f=>onLayout.push(f),
  tr:(e,x,y,s=1,r=0)=>e.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${s})`)};
 const render=cfg.build(api);
 function layout(){const r=sv.getBoundingClientRect(),W=Math.max(1,r.width),H=Math.max(1,r.height);sv.setAttribute('viewBox',`0 0 ${W} ${H}`);
  st.O=W/H<1;let hx,hy,hw,hh,sx,sy,sw,sh;
  if(st.O){const pad=W*.05;sh=Math.max(110,H*.14);hw=W-2*pad;hh=H-sh-3*pad;hx=pad;hy=pad;sx=pad;sw=hw;sy=hy+hh+pad}
  else{const pad=H*.05;hh=H-2*pad;hw=Math.min(W*.62,hh*1.6);hx=W-pad-hw;hy=pad;sx=pad;sw=hx-2*pad;sh=H*.3;sy=(H-sh)/2}
  st.L={W,H,hw,hh,ih:1000*hh/hw};heroRoot.setAttribute('transform',`translate(${hx} ${hy}) scale(${hw/1000})`);clipR.setAttribute('height',st.L.ih);
  const k=Math.min(sw/1000,sh/220);sym.setAttribute('transform',`translate(${sx+sw/2} ${sy+sh/2}) scale(${k})`);
  onLayout.forEach(f=>f(st.O,W,H))}
 function frame(t){const c=cfg.window(t,st.O),z=Math.min(1000/c.w,st.L.ih/c.h);
  inner.setAttribute('transform',`translate(500 ${st.L.ih/2}) scale(${z}) translate(${-c.x} ${-c.y})`);render(t);
  ANN.forEach(a=>{if(a.style.display==='none')return;const m=a.getCTM();if(!m)return;const s=Math.hypot(m.a,m.b),b=+a.dataset.fs;a.setAttribute('font-size',b*s<(cfg.minPx||16)?(cfg.minPx||16)/s:b)})}
 layout();addEventListener('resize',layout);frame(0);
 window.__render=t=>{layout();frame(t)};window.__events=EV;window.__total=cfg.total;
 // playback: narration drives the clock
 const btn=document.getElementById('play'),audio=new Audio(cfg.audio);
 const sfx=(ctx,at,kind)=>{const g=ctx.createGain();g.connect(ctx.destination);const S=cfg.sounds||{};const s=S[kind]||{f:600,type:'sine',v:.035};
  if(s.noise){const b=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/d.length);const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=s.f;n.buffer=b;n.connect(f).connect(g);g.gain.value=s.v;n.start(at);return}
  const o=ctx.createOscillator();o.type=s.type;o.frequency.setValueAtTime(s.f,at);o.frequency.exponentialRampToValueAtTime(s.f*(s.glide||1.4),at+.08);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(s.v,at+.01);g.gain.exponentialRampToValueAtTime(.0001,at+(s.len||.16));o.connect(g);o.start(at);o.stop(at+(s.len||.16)+.02)};
 btn.onclick=async()=>{btn.hidden=true;audio.currentTime=0;try{const ctx=new AudioContext(),n=ctx.currentTime+.05;EV.forEach(([t,k])=>sfx(ctx,n+t,k))}catch(e){}
  try{await audio.play()}catch(e){}const t0=performance.now();(function loop(){const t=audio.paused&&audio.currentTime===0?(performance.now()-t0)/1000:audio.currentTime;frame(t);if(t<cfg.total)requestAnimationFrame(loop);else{btn.hidden=false;btn.textContent='↻'}})()};
}};
})();

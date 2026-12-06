// ExplainerStage: the one React component for the stage. It mounts the shared core on an <svg>, and every animation
// frame renders the scene at clock() seconds (the narration time for explainers, the time since opening for lessons).
import { useEffect, useRef } from 'react';
import { mountStage, type Scene } from './core';

export function StageView({ scene, clock, label, className }: { scene: Scene; clock: () => number; label: string; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const clockRef = useRef(clock); clockRef.current = clock;
  useEffect(() => {
    const svg = ref.current; if (!svg) return;
    const st = mountStage(svg, scene);
    let raf = 0, alive = true;
    const loop = () => { if (!alive) return; st.frame(clockRef.current()); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    // automated checks render a given moment directly
    (window as unknown as { __stage?: (t: number) => void }).__stage = t => st.frame(t);
    return () => { alive = false; cancelAnimationFrame(raf); st.destroy(); };
  }, [scene]);
  return <svg ref={ref} className={'stage-svg ' + (className ?? '')} role="img" aria-label={label} />;
}

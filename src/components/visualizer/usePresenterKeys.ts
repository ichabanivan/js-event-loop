// Presenter shortcuts: → step, ← back, Home restart, Space play/pause, Mod+Enter run while editing.
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { Simulation } from './useSimulation.ts';

const FIELDS = 'input, select, textarea, [contenteditable="true"], .cm-editor';
const CONTROLS = 'button, a, summary, [tabindex]';

/**
 * Keys act when focus is inside the visualizer (clicking any part of it focuses its tabIndex=-1 root).
 * ← → also work from the page body while the visualizer is on screen, for presenting right after load;
 * Space and Home there keep their usual page scrolling.
 */
export function usePresenterKeys(root: RefObject<HTMLElement | null>, sim: Simulation) {
  const latest = useRef(sim);
  useLayoutEffect(() => {
    latest.current = sim;
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let onScreen = false;
    const io = new IntersectionObserver(([entry]) => (onScreen = !!entry?.isIntersecting));
    io.observe(el);

    const onKey = (e: KeyboardEvent) => {
      const s = latest.current;
      if (e.defaultPrevented || e.altKey) return;
      const target = e.target instanceof Element ? e.target : null;
      const inside = !!target && el.contains(target);
      const onPage = target === document.body || target === document.documentElement || target?.id === 'main';
      const arrow = e.key === 'ArrowRight' || e.key === 'ArrowLeft';
      if (!inside && !(onPage && onScreen && arrow)) return;
      // the root itself is focusable (tabIndex -1) and must not count as a control
      const control = target?.closest(CONTROLS);

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (!s.editing) return;
        e.preventDefault();
        void s.run(s.code, true);
        return;
      }
      if (e.ctrlKey || e.metaKey || s.editing || target?.closest(FIELDS)) return;
      if (e.key === 'ArrowRight') s.step();
      else if (e.key === 'ArrowLeft') s.back();
      else if (e.key === 'Home') s.restart();
      else if (e.key === 'End') s.seek(s.trace.length - 1);
      else if (e.key === ' ' && (!control || control === el)) s.togglePlay();
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      io.disconnect();
      document.removeEventListener('keydown', onKey);
    };
  }, [root]);
}

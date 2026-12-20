// Presenter shortcuts: → step, ← back, Home restart, Space play/pause, Mod+Enter run while editing.
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { Simulation } from './useSimulation.ts';

const FIELDS = 'input, select, textarea, [contenteditable="true"], .cm-editor';
const CONTROLS = 'button, a, summary, [tabindex]';

/**
 * Keys act only when focus is inside the visualizer, or on the page body while the visualizer is on screen,
 * so Space and Home keep scrolling the rest of the page.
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
      if (!inside && !(onPage && onScreen)) return;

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
      else if (e.key === ' ' && !target?.closest(CONTROLS)) s.togglePlay();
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

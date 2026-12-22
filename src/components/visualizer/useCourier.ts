// "The courier": a chip that changes region between two snapshots flies from its old rect to its new one.
import { useCallback, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { courierArc, duration, ease, prefersReducedMotion } from '../../lib/motion.ts';

gsap.registerPlugin(useGSAP);

interface Seen {
  rect: DOMRect;
  region: string;
}

/**
 * Chips carry `data-cid` (courier id, stable for a callback's whole life) and `data-region`.
 * Call `capture()` right before a forward step; after the next commit every chip whose region changed
 * flies from the captured rect. A chip that is new outside the call stack flies from the frame that
 * created it (the previous top frame, `data-top`). Back steps and scrubbing never call `capture()`.
 */
export function useCourier(scope: RefObject<HTMLElement | null>, index: number) {
  const seen = useRef<Map<string, Seen> | null>(null);
  const origin = useRef<DOMRect | null>(null);
  const flights = useRef<gsap.core.Tween[]>([]);

  const capture = useCallback(() => {
    const root = scope.current;
    if (!root || prefersReducedMotion()) return;
    const map = new Map<string, Seen>();
    for (const el of root.querySelectorAll<HTMLElement>('[data-cid]')) {
      const cid = el.dataset['cid'];
      if (cid && !map.has(cid))
        map.set(cid, { rect: el.getBoundingClientRect(), region: el.dataset['region'] ?? '' });
    }
    seen.current = map;
    origin.current = root.querySelector('[data-top]')?.getBoundingClientRect() ?? null;
  }, [scope]);

  useGSAP(
    () => {
      // Land any flight still in the air before starting the next step.
      for (const t of flights.current) t.progress(1);
      flights.current = [];
      const before = seen.current;
      seen.current = null;
      const root = scope.current;
      const layer = root?.querySelector<HTMLElement>('[data-courier-layer]');
      if (!before || !root || !layer) return;

      // Measure every chip first, then create clones: interleaving reads and writes forces a reflow per chip.
      const plans: Array<[HTMLElement, DOMRect, DOMRect]> = [];
      for (const el of root.querySelectorAll<HTMLElement>('[data-cid]')) {
        const prev = before.get(el.dataset['cid'] ?? '');
        const region = el.dataset['region'];
        const moved = prev && prev.region !== region;
        const from = moved ? prev.rect : !prev && region !== 'stack' ? origin.current : null;
        const to = el.getBoundingClientRect();
        if (from && to.width > 0) plans.push([el, from, to]); // a hidden chip has no place to land
      }
      flights.current = plans.map(([el, from, to]) => fly(el, from, to, layer));
    },
    { scope, dependencies: [index] },
  );

  return capture;
}

function fly(el: HTMLElement, from: DOMRect, to: DOMRect, layer: HTMLElement): gsap.core.Tween {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.removeAttribute('data-cid');
  clone.removeAttribute('data-top');
  Object.assign(clone.style, {
    position: 'fixed',
    left: `${to.left}px`,
    top: `${to.top}px`,
    width: `${to.width}px`,
    height: `${to.height}px`,
    margin: '0',
    boxShadow: 'var(--shadow-glow)',
  });
  layer.append(clone);
  gsap.set(el, { opacity: 0 });

  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const lift = courierArc * Math.hypot(dx, dy);
  const p = { t: 0 };
  return gsap.to(p, {
    t: 1,
    duration: duration.courier,
    ease: ease.courier,
    onUpdate: () => {
      const k = p.t;
      // Straight line from old to new rect, lifted by a parabola for the curved path.
      gsap.set(clone, { x: dx * (1 - k), y: dy * (1 - k) - lift * 4 * k * (1 - k) });
    },
    onComplete: () => {
      clone.remove();
      gsap.set(el, { clearProps: 'opacity' });
    },
  });
}

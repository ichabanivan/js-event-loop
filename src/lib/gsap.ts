// Shared GSAP setup for content pages (the home hero). Plugins are registered once per module load.
import { gsap } from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(SplitText, ScrambleTextPlugin);

/** Lenis smooth scroll driven by the GSAP ticker. Returns a cleanup for `astro:before-swap`. */
export function startLenis(): () => void {
  const lenis = new Lenis({ autoRaf: false });
  const tick = (time: number) => lenis.raf(time * 1000); // ticker gives seconds, Lenis wants ms
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}

export { gsap, SplitText };

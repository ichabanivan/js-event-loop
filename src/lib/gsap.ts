// Shared GSAP setup for content pages (the home hero). Plugins are registered once per module load.
import { gsap } from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(SplitText, ScrambleTextPlugin);

// GSAP's default lag smoothing (ms).
const LAG_THRESHOLD_MS = 500;
const LAG_ADJUSTED_MS = 33;

/** Lenis smooth scroll driven by the GSAP ticker. Returns a cleanup for `astro:before-swap`. */
export function startLenis(): () => void {
  const lenis = new Lenis({ autoRaf: false });
  const tick = (time: number) => lenis.raf(time * 1000); // ticker gives seconds, Lenis wants ms
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0); // Lenis needs every frame; restored below for the other pages
  return () => {
    gsap.ticker.lagSmoothing(LAG_THRESHOLD_MS, LAG_ADJUSTED_MS);
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}

export { gsap, SplitText };

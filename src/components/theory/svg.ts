// Helpers for the theory diagrams: CSS keyframes for looping, step-by-step animations.

/** A diagram's loop is split into `n` equal states; these build keyframes over that grid. */
const pct = (x: number) => `${Math.min(100, Math.max(0, x)).toFixed(2)}%`;

/** Keyframes that show an element (opacity 1) only during the listed states, with short fades. */
export function shownIn(name: string, n: number, states: readonly number[], fade = 0.06): string {
  const w = 100 / n;
  const on = new Set(states);
  const stops: string[] = [];
  for (let i = 0; i < n; i++) {
    const v = on.has(i) ? 1 : 0;
    const prev = on.has(i - 1) ? 1 : 0;
    stops.push(`${pct(i * w)}{opacity:${i === 0 ? v : prev}}`, `${pct(i * w + w * fade)}{opacity:${v}}`);
  }
  stops.push(`100%{opacity:${on.has(n - 1) ? 1 : 0}}`);
  return `@keyframes ${name}{${stops.join('')}}`;
}

/** A stop of a path: "x y" offset in px, optionally with an opacity. */
export type PathStop = string | { readonly at: string; readonly o: number };

/**
 * Keyframes that move an element to `stops[i]` when state i starts (easing over the first `move` of it),
 * in step with shownIn. Give hidden stops opacity 0 to hide a jump, e.g. back to the start.
 */
export function movesThrough(name: string, stops: readonly PathStop[], move = 0.3): string {
  const n = stops.length;
  const w = 100 / n;
  const at = (i: number) => {
    const s = stops[(i + n) % n]!;
    const [x, y] = (typeof s === 'string' ? s : s.at).split(' ');
    const o = typeof s === 'string' ? 1 : s.o;
    return `{transform:translate(${x}px,${y}px);opacity:${o}}`;
  };
  const frames = stops.flatMap((_, i) => [`${pct(i * w)}${at(i - 1)}`, `${pct(i * w + w * move)}${at(i)}`]);
  frames.push(`100%${at(n - 1)}`);
  return `@keyframes ${name}{${frames.join('')}}`;
}

/** Keyframes that grow an element's scaleX from 0 to 1 between two moments (0–1 of the loop), then hold. */
export function growsX(name: string, from: number, to: number, hold = 0.95): string {
  return `@keyframes ${name}{0%,${pct(from * 100)}{transform:scaleX(0)}${pct(to * 100)},${pct(hold * 100)}{transform:scaleX(1)}100%{transform:scaleX(1)}}`;
}

/** Keyframes that slide an element along x from `x0` to `x1` px over the loop (a time cursor). */
export function sweepsX(name: string, x0: number, x1: number, hold = 0.95): string {
  return `@keyframes ${name}{0%{transform:translateX(${x0}px)}${pct(hold * 100)},100%{transform:translateX(${x1}px)}}`;
}

/** `animation` value for a looping keyframe set. */
export const loop = (name: string, seconds: number, timing = 'ease-in-out') =>
  `animation:${name} ${seconds}s ${timing} infinite`;

/** Monospace text width estimate (13px Geist Mono ≈ 7.8px per character). */
export const textWidth = (text: string, px = 13) => text.length * px * 0.6;

/** Keyframes that show an element from moment `a` to moment `b` (fractions 0–1 of the loop). */
export function visibleBetween(name: string, a: number, b = 0.97): string {
  const e = 0.01;
  return `@keyframes ${name}{0%,${pct(a * 100)}{opacity:0}${pct((a + e) * 100)},${pct(b * 100)}{opacity:1}${pct(Math.min(1, b + e) * 100)},100%{opacity:${b >= 0.99 ? 1 : 0}}}`;
}

/** Inline style for a diagram's <svg>: under reduced motion it freezes at `at` (0–1) of its `seconds` loop. */
export const still = (seconds: number, at: number) =>
  `--T:${seconds}s;--still:${(-at * seconds).toFixed(2)}s`;

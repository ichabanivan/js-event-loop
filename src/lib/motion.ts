// Motion tokens for GSAP. Mirrors the --duration-* and --ease-* tokens in src/styles/global.css.
export const duration = {
  fast: 0.16,
  base: 0.28,
  courier: 0.45,
  slow: 0.7,
} as const;

export const ease = {
  out: 'power3.out', // ≈ --ease-out
  inOut: 'power2.inOut', // ≈ --ease-in-out
  courier: 'expo.inOut', // ≈ --ease-courier
} as const;

// Courier arc lift as a share of the travel distance (curved flight path).
export const courierArc = 0.18;

export const prefersReducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Choreography constants shared by page animations (seconds unless noted). */
export const rhythm = {
  stagger: 0.12, // between items revealed together
  beat: 0.45, // pause between steps of the hero demo
  rest: 1.8, // pause before the hero demo loops
  heroFadeAt: 1.2, // when the hero lead and CTAs start, after the title lines
  rise: 8, // px a fading item travels up
  pulse: 1.04, // CTA attention pulse scale
} as const;

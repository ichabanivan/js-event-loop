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

// Shared motion vocabulary. Every animation in the site draws from here.
// Curves per emil-design-eng: strong custom ease-out for UI, never ease-in.

export const ease = {
  out: [0.23, 1, 0.32, 1],
  inOut: [0.77, 0, 0.175, 1],
  drawer: [0.32, 0.72, 0, 1],
};

export const dur = {
  press: 0.12,
  fast: 0.18,
  base: 0.26,
  page: 0.34,
  slow: 0.5,
};

export const spring = {
  snappy: { type: 'spring', duration: 0.35, bounce: 0.12 },
  soft: { type: 'spring', duration: 0.6, bounce: 0.08 },
  fling: { type: 'spring', stiffness: 120, damping: 22, mass: 1 },
};

export const press = { scale: 0.97, transition: { duration: dur.press, ease: ease.out } };

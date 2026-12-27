export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

// The CSS timing function "ease", cubic-bezier(0.25, 0.1, 0.25, 1).
export const ease = (time: number) => {
  let u = time;
  for (let i = 0; i < 6; i++) u -= (0.75 * u * (1 - u) + u ** 3 - time) / (0.75 - 1.5 * u + 3 * u * u);
  return 0.3 * u * (1 - u) ** 2 + 3 * u * u * (1 - u) + u ** 3;
};

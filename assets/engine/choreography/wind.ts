/**
 * One shared wind field so every tree, leaf and flag moves coherently.
 * Pure function of time and position, so renders are identical on every shard.
 */
const TAU = Math.PI * 2;

/** Gust strength 0..1: slow base breeze plus travelling gusts (they sweep across x/z over time). */
export const gust = (t: number, x = 0, z = 0): number => {
  const travel = t * 0.9 - (x * 0.12 + z * 0.08);
  const g1 = Math.sin(TAU * 0.07 * travel);
  const g2 = Math.sin(TAU * 0.19 * travel + 1.7);
  return Math.max(0, Math.min(1, 0.45 + 0.35 * g1 + 0.2 * g2));
};

/** Sway angle (radians) for something of the given stiffness at (x, z). Leaves ~1, branches ~0.5. */
export const sway = (t: number, x: number, z: number, phase = 0, amount = 1): number => {
  const g = gust(t, x, z);
  return amount * (0.012 + 0.05 * g) * Math.sin(TAU * (0.55 + 0.5 * g) * t + phase);
};

/** Fast flutter for individual leaves (high frequency, small amplitude, scaled by the gust). */
export const flutter = (t: number, x: number, z: number, phase = 0): number =>
  (0.05 + 0.16 * gust(t, x, z)) * Math.sin(TAU * 2.2 * t + phase * 3.1);

/** Horizontal wind push (metres per second) used to blow falling leaves downwind (toward +x). */
export const push = (t: number, x = 0, z = 0): number => 0.3 + 1.1 * gust(t, x, z);

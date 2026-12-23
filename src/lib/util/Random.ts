/**
 * Port for randomness. The domain never calls Math.random(): every random
 * decision goes through a Random, so a seeded implementation (see
 * Mulberry32.ts) makes every run exactly replayable.
 */
export interface Random {
  /** Uniform number in [0, 1). */
  next(): number;
}

/** Creates a fresh, seeded Random. Injected into the application layer. */
export type RandomFactory = (seed: number) => Random;

/** Pick one element uniformly. Consumes exactly one random number. */
export function pick<T>(random: Random, items: readonly T[]): T {
  if (items.length === 0) throw new Error("pick() from an empty list");
  return items[pickIndex(random, items.length)] as T;
}

/**
 * Index from 0 to length - 1, chosen uniformly: the index pick() would use on
 * a list of this length. Consumes exactly one random number.
 */
export function pickIndex(random: Random, length: number): number {
  return Math.floor(random.next() * length);
}

/** Fisher–Yates shuffle of a copy. Consumes items.length - 1 random numbers. */
export function shuffle<T>(random: Random, items: readonly T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random.next() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/**
 * true with the given probability. Certain outcomes (p <= 0 or p >= 1) do not
 * consume a random number.
 */
export function chance(random: Random, probability: number): boolean {
  if (probability <= 0) return false;
  if (probability >= 1) return true;
  return random.next() < probability;
}

/**
 * Whole number from min to max, both included. When min === max the result is
 * certain and no random number is consumed.
 */
export function integerBetween(random: Random, min: number, max: number): number {
  if (max <= min) return min;
  return min + Math.floor(random.next() * (max - min + 1));
}

/** A small seeded random generator (mulberry32): the same seed always gives the same numbers */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The numbers 0…count-1 in the random order used for one round */
function shuffled(round: number, count: number): number[] {
  const random = seeded(Math.imul(round + 1, 2654435761));
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Which of `count` pictures to show on a day. The order is random, but fixed for the day:
 * every picture comes up once in each round of `count` days, never two days running.
 */
export function pictureOfDay(date: Date, count: number): number {
  if (count < 3) return 0;
  // The day as the phone's own calendar has it, so the picture changes at local midnight
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const round = Math.floor(day / count);
  const order = shuffled(round, count);
  // The last picture of a round is never moved here, so the round before can be read as it is
  if (order[0] === shuffled(round - 1, count)[count - 1]) [order[0], order[1]] = [order[1], order[0]];
  return order[day - round * count];
}

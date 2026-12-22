/** Skor terbaik hanya berubah saat menang. */
export const nextBest = (best: number, score: number, won: boolean): number =>
  won ? Math.max(best, score) : best;

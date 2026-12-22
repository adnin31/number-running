/** Kekuatan lawan relatif terhadap bossNumber, dilawan berurutan dari yang terlemah. */
export const RIVAL_SHARES = [0.6, 0.8, 1] as const;
export const DUEL_DURATION = 1.6;

export interface Duel {
  strength: number;
  win: boolean;
}

/** Duel berhenti di lawan pertama yang angkanya lebih besar dari angka pemain. */
export function planDuels(number: number, bossNumber: number): Duel[] {
  const duels: Duel[] = [];
  for (const share of RIVAL_SHARES) {
    const strength = Math.round(bossNumber * share);
    duels.push({ strength, win: number >= strength });
    if (number < strength) break;
  }
  return duels;
}

export const finaleDuration = (number: number, bossNumber: number): number =>
  planDuels(number, bossNumber).length * DUEL_DURATION;

/** Skala bola mengikuti angka: logaritmik supaya 9999 pun tetap muat di lintasan. */
export const ballSize = (number: number): number =>
  Math.min(1.8, Math.max(0.6, 0.25 + 0.6 * Math.log10(Math.max(1, number))));

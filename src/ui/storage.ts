import { MAX_NUMBER } from '../core/numbers';

const KEY = 'gate-runner.best';

export function loadBest(): number {
  try {
    const value = Number(localStorage.getItem(KEY));
    return Number.isInteger(value) && value > 0 && value <= MAX_NUMBER ? value : 0;
  } catch {
    return 0;
  }
}

export function saveBest(best: number): void {
  try {
    localStorage.setItem(KEY, String(best));
  } catch {
    // Penyimpanan penuh atau diblokir: game tetap jalan tanpa skor tersimpan.
  }
}

const PLAYED_KEY = 'gate-runner.played';

/** Jumlah permainan yang sudah dimulai, untuk giliran bendera. */
export function loadPlayed(): number {
  try {
    const value = Number(localStorage.getItem(PLAYED_KEY));
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function savePlayed(played: number): void {
  try {
    localStorage.setItem(PLAYED_KEY, String(played));
  } catch {
    // Sama seperti skor: game tetap jalan tanpa penyimpanan.
  }
}

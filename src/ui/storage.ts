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

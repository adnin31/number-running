export const HOME = 'id';

/** 19 negara anggota G20 ditambah Spanyol (tamu tetap), selain Indonesia. */
export const OTHERS = [
  'ar', 'au', 'br', 'ca', 'cn', 'de', 'es', 'fr', 'gb', 'in',
  'it', 'jp', 'kr', 'mx', 'ru', 'sa', 'tr', 'us', 'za',
] as const;

export type FlagCode = typeof HOME | (typeof OTHERS)[number];

export const HOME_EVERY = 5;

export interface Lineup {
  player: FlagCode;
  rivals: [FlagCode, FlagCode, FlagCode];
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/**
 * Permainan ke-1, 6, 11, … memakai Indonesia. Di antaranya bendera diambil dari tumpukan acak,
 * jadi tidak berulang sebelum semua negara kebagian.
 */
export function createRotation(random: () => number = Math.random) {
  let bag: FlagCode[] = [];
  return (played: number): Lineup => {
    let player: FlagCode = HOME;
    if (played % HOME_EVERY !== 0) {
      if (bag.length === 0) bag = shuffle(OTHERS, random);
      player = bag.pop()!;
    }
    const [a, b, c] = shuffle(OTHERS.filter((code) => code !== player), random);
    return { player, rivals: [a!, b!, c!] };
  };
}

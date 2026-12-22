# Flag Number Run

Prototype runner 3D (TypeScript strict, Three.js, Vite, Vitest) untuk satu HP Android.

## Perintah
- `npm run dev` — server dev, terbuka di jaringan Wi-Fi
- `npm run typecheck` / `npm test` / `npm run build` / `npm run preview`
- `npm run build && npx cap sync android` — salin game ke proyek Android
- `node tools/make-icons.mjs` — gambar ulang ikon dan splash

## Struktur
- `src/core` aturan angka dan state game
- `src/level` level-1.json dan validasinya
- `src/scene` lintasan, karakter, gerbang, rintangan, kamera
- `src/input` geser jari
- `src/ui` menu, jeda, hasil
- `src/main.ts` game loop

## Aturan
- `src/core` tidak boleh mengimpor Three.js atau menyentuh DOM.
- Jangan ubah angka gerbang di `level-1.json` atau di test simulasi 64 kombinasi.
- Kena rintangan (tornado, volcano, hole, flood) mengulang ronde dari awal.
- Tanpa CDN: game harus jalan offline.

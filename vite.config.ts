import { defineConfig } from 'vite';

// Three.js membuat satu chunk di atas batas bawaan 500 kB; wajar untuk aplikasi offline.
export default defineConfig({ build: { chunkSizeWarningLimit: 700 } });

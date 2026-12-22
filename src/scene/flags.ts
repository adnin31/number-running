import * as THREE from 'three';
import { HOME, OTHERS, type FlagCode } from '../core/flags';

const files = import.meta.glob<string>(
  '../../node_modules/flag-icons/flags/1x1/{id,ar,au,br,ca,cn,de,es,fr,gb,in,it,jp,kr,mx,ru,sa,tr,us,za}.svg',
  { eager: true, query: '?url', import: 'default' },
);

function load(code: FlagCode): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const image = new Image();
  image.onload = () => {
    // Satu bendera di sisi depan bola (u 0..0,5) dan satu di belakang.
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0, 512, 512);
    context.drawImage(image, 512, 0, 512, 512);
    texture.needsUpdate = true;
  };
  image.src = files[`../../node_modules/flag-icons/flags/1x1/${code}.svg`]!;
  return texture;
}

/** Semua texture dibuat sekali saat mulai, lalu dipakai ulang. */
export function loadFlags(): Record<FlagCode, THREE.CanvasTexture> {
  return Object.fromEntries(([HOME, ...OTHERS] as FlagCode[]).map((code) => [code, load(code)])) as Record<
    FlagCode,
    THREE.CanvasTexture
  >;
}

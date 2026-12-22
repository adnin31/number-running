import * as THREE from 'three';

/** Teks di texture canvas; digambar ulang hanya saat teksnya berubah. */
export function createLabel(width: number, height: number, background?: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = Math.round((256 * height) / width);
  const context = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let current = '';

  return {
    texture,
    set(text: string) {
      if (text === current) return;
      current = text;
      const { width: w, height: h } = canvas;
      context.clearRect(0, 0, w, h);
      if (background) {
        context.fillStyle = background;
        context.fillRect(0, 0, w, h);
      }
      context.font = `900 ${Math.round(h * (background ? 0.55 : 0.72))}px system-ui, sans-serif`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.lineJoin = 'round';
      context.lineWidth = h * (background ? 0.1 : 0.14);
      context.strokeStyle = '#10233f';
      context.strokeText(text, w / 2, h * 0.54, w * 0.94);
      context.fillStyle = '#ffffff';
      context.fillText(text, w / 2, h * 0.54, w * 0.94);
      texture.needsUpdate = true;
    },
  };
}

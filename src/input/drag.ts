/** Geseran relatif: melaporkan selisih piksel horizontal, bukan posisi jari. */
export function createDrag(target: HTMLElement, onDrag: (dxPixels: number) => void): void {
  let pointer: number | null = null;
  let lastX = 0;

  target.style.touchAction = 'none';
  target.addEventListener('pointerdown', (e) => {
    if (pointer !== null) return;
    pointer = e.pointerId;
    lastX = e.clientX;
    target.setPointerCapture(e.pointerId);
  });
  target.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer) return;
    onDrag(e.clientX - lastX);
    lastX = e.clientX;
  });
  const release = (e: PointerEvent) => {
    if (e.pointerId === pointer) pointer = null;
  };
  target.addEventListener('pointerup', release);
  target.addEventListener('pointercancel', release);
  target.addEventListener('lostpointercapture', release);
}

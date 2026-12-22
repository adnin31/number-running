const COLORS = ['#e30613', '#ffffff', '#ffd21f', '#2ec4ff', '#4ade80', '#ff5fa2', '#a855f7'];
const COUNT = 180;
const DROPS = 90;

export type Mood = 'party' | 'rain';

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  angle: number;
  spin: number;
  color: string;
}

const random = (min: number, max: number) => min + Math.random() * (max - min);

/** Confetti di canvas sendiri di atas layar hasil; tidak menangkap sentuhan. */
export function createConfetti() {
  const canvas = document.createElement('canvas');
  canvas.id = 'confetti';
  canvas.hidden = true;
  document.body.append(canvas);
  const context = canvas.getContext('2d')!;
  let pieces: Piece[] = [];
  let frame = 0;
  let last = 0;
  let mood: Mood = 'party';

  const piece = (x: number, y: number, vx: number, vy: number): Piece => ({
    x,
    y,
    vx,
    vy,
    width: random(7, 13),
    height: random(10, 18),
    angle: random(0, Math.PI * 2),
    spin: random(-8, 8),
    color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
  });

  function draw(now: number) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    const ratio = Math.min(devicePixelRatio, 2);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of pieces) {
      if (mood === 'rain') {
        p.y += p.vy * dt;
        if (p.y > innerHeight) p.y = random(-80, 0);
        context.fillStyle = 'rgba(170, 215, 255, 0.75)';
        context.fillRect(p.x, p.y, 2.5, p.height * 1.6);
        continue;
      }
      // Ledakan awal melambat karena gesekan udara, lalu melayang turun.
      p.vx *= 1 - 1.6 * dt;
      p.vy += (170 - p.vy) * 1.6 * dt;
      p.x += (p.vx + Math.sin(p.angle) * 25) * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      if (p.y > innerHeight + 20) Object.assign(p, piece(random(0, innerWidth), -20, 0, random(60, 160)));
      context.save();
      context.translate(p.x, p.y);
      context.rotate(p.angle);
      context.scale(1, Math.cos(p.angle * 1.7));
      context.fillStyle = p.color;
      context.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
      context.restore();
    }
    frame = requestAnimationFrame(draw);
  }

  return {
    start(next: Mood) {
      mood = next;
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = innerWidth * ratio;
      canvas.height = innerHeight * ratio;
      canvas.hidden = false;
      // Pesta: dua semburan dari pojok bawah. Kalah: hujan.
      pieces = Array.from({ length: mood === 'rain' ? DROPS : COUNT }, (_, i) => {
        if (mood === 'rain') {
          return piece(random(0, innerWidth), random(-innerHeight, innerHeight), 0, random(420, 640));
        }
        const left = i % 2 === 0;
        return piece(
          left ? 0 : innerWidth,
          innerHeight * 0.85,
          (left ? 1 : -1) * random(40, 620),
          -random(300, 1400),
        );
      });
      last = 0;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    },
    stop() {
      cancelAnimationFrame(frame);
      canvas.hidden = true;
      pieces = [];
    },
  };
}

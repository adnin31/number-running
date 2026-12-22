// Menggambar ikon dan splash Android: bola Indonesia adu pedang dengan bola Jerman.
// Pakai: node tools/make-icons.mjs  (butuh Google Chrome di Mac ini)
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const res = join(root, 'android/app/src/main/res');
const flag = (code) =>
  'data:image/svg+xml;base64,' +
  readFileSync(join(root, `node_modules/flag-icons/flags/1x1/${code}.svg`)).toString('base64');

/** Dijalankan di halaman; `kind`: background, foreground, legacy, round, atau splash. */
async function draw(kind, width, height, flags) {
  const images = await Promise.all(
    flags.map((src) => new Promise((resolve) => Object.assign(new Image(), { onload() { resolve(this); }, src }))),
  );
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const c = canvas.getContext('2d');

  const sky = () => {
    const g = c.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, '#1f6fe0');
    g.addColorStop(1, '#a8ddff');
    c.fillStyle = g;
    c.fillRect(0, 0, width, height);
  };

  function ball(image, x, y, r) {
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.clip();
    c.drawImage(image, x - r, y - r, r * 2, r * 2);
    const shade = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.1);
    shade.addColorStop(0, 'rgba(255,255,255,0.65)');
    shade.addColorStop(0.3, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.45)');
    c.fillStyle = shade;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
    c.lineWidth = 9;
    c.strokeStyle = '#10233f';
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.stroke();
  }

  // Pedang dari gagang (hx, hy) ke ujung (tx, ty).
  function sword(hx, hy, tx, ty) {
    c.save();
    c.translate(hx, hy);
    c.rotate(Math.atan2(ty - hy, tx - hx));
    const length = Math.hypot(tx - hx, ty - hy);
    c.lineJoin = 'round';
    c.lineWidth = 9;
    c.strokeStyle = '#10233f';
    const part = (color, points) => {
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.stroke();
    };
    part('#eef4fb', [[40, -22], [length - 34, -22], [length, 0], [length - 34, 22], [40, 22]]);
    part('#ffc531', [[24, -58], [54, -58], [54, 58], [24, 58]]);
    part('#8a5a2b', [[-46, -17], [24, -17], [24, 17], [-46, 17]]);
    c.restore();
  }

  function star(x, y, outer, inner) {
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const r = i % 2 ? inner : outer;
      c.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    }
    c.closePath();
    c.fillStyle = '#ffe135';
    c.fill();
    c.lineWidth = 9;
    c.strokeStyle = '#e8590c';
    c.stroke();
  }

  /** Gambar utama di kanvas 1024x1024, muat dalam lingkaran aman ikon adaptif. */
  function art(scale) {
    c.save();
    c.translate(width / 2, height / 2);
    c.scale(scale, scale);
    c.translate(-512, -512);
    ball(images[0], 372, 600, 158);
    ball(images[1], 652, 600, 158);
    sword(330, 455, 640, 268);
    sword(694, 455, 384, 268);
    star(512, 345, 92, 40);
    c.restore();
  }

  const size = Math.min(width, height);
  if (kind === 'background') sky();
  if (kind === 'foreground') art(size / 1024);
  if (kind === 'legacy' || kind === 'round') {
    c.beginPath();
    if (kind === 'round') c.arc(width / 2, height / 2, size / 2, 0, Math.PI * 2);
    else c.roundRect(0, 0, width, height, size * 0.18);
    c.clip();
    sky();
    art((size / 1024) * 1.32);
  }
  if (kind === 'splash') {
    sky();
    art((size / 1024) * 0.9);
  }
  return canvas.toDataURL('image/png').split(',')[1];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'icons-'));
const chrome = spawn(
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--remote-debugging-port=0', '--no-first-run', `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: 'ignore' },
);
try {
  let page;
  for (let i = 0; i < 50 && !page; i++) {
    await sleep(200);
    try {
      const port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0];
      const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      page = tabs.find((t) => t.type === 'page' && t.url === 'about:blank');
    } catch {
      // Chrome belum siap.
    }
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    pending.get(m.id)?.(m.result);
  };
  const flags = [flag('id'), flag('de')];
  const render = async (file, kind, width, height = width) => {
    const expression = `(${draw})(${JSON.stringify(kind)}, ${width}, ${height}, ${JSON.stringify(flags)})`;
    const result = await new Promise((r) => {
      pending.set(++id, r);
      ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
    });
    writeFileSync(file, Buffer.from(result.result.value, 'base64'));
  };

  const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [name, factor] of Object.entries(densities)) {
    const dir = join(res, `mipmap-${name}`);
    await render(join(dir, 'ic_launcher.png'), 'legacy', 48 * factor);
    await render(join(dir, 'ic_launcher_round.png'), 'round', 48 * factor);
    await render(join(dir, 'ic_launcher_foreground.png'), 'foreground', 108 * factor);
    await render(join(dir, 'ic_launcher_background.png'), 'background', 108 * factor);
  }
  for (const dir of readdirSync(res).filter((d) => d.startsWith('drawable'))) {
    const file = join(res, dir, 'splash.png');
    let header;
    try {
      header = readFileSync(file);
    } catch {
      continue;
    }
    // Ukuran PNG ada di byte 16..23.
    await render(file, 'splash', header.readUInt32BE(16), header.readUInt32BE(20));
  }
  await render(join(root, 'tools/icon-preview.png'), 'legacy', 512);
  ws.close();
} finally {
  chrome.kill();
  await sleep(500);
  rmSync(profile, { recursive: true, force: true });
}

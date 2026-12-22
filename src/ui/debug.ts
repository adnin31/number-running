import type { Game } from '../core/game';

/** fps dihitung per jendela 0,5 detik selama ronde berjalan. */
export function createDebug(visible: boolean) {
  const panel = document.createElement('pre');
  panel.id = 'debug';
  panel.hidden = !visible;
  document.body.append(panel);

  let frames = 0;
  let time = 0;
  let totalFrames = 0;
  let totalTime = 0;
  let lowest = Infinity;
  const show = (n: number) => (Number.isFinite(n) ? n.toFixed(0) : '-');

  return {
    toggle: () => (panel.hidden = !panel.hidden),
    reset() {
      frames = time = totalFrames = totalTime = 0;
      lowest = Infinity;
    },
    frame(seconds: number, game: Game, drawCalls: number) {
      if (game.phase === 'running' || game.phase === 'bossFight') {
        frames++;
        time += seconds;
      }
      if (time < 0.5) return;
      lowest = Math.min(lowest, frames / time);
      totalFrames += frames;
      totalTime += time;
      frames = time = 0;
      panel.textContent = [
        `fps rata-rata ${show(totalFrames / totalTime)}`,
        `fps terendah  ${show(lowest)}`,
        `draw call     ${drawCalls}`,
        `z             ${game.z.toFixed(1)}`,
        `angka         ${game.number}`,
      ].join('\n');
    },
  };
}

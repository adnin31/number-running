import type { Game } from '../core/game';

interface Actions {
  play(): void;
  pause(): void;
  resume(): void;
  toggleDebug(): void;
}

export function createScreens(actions: Actions) {
  const root = document.createElement('div');
  root.id = 'ui';
  root.innerHTML = `
    <section data-screen="menu">
      <h1>Gate Runner</h1>
      <p>Geser untuk memilih gerbang. Kalahkan bos!</p>
      <p>Skor terbaik: <b data-best></b></p>
      <button data-action="play">Mulai</button>
    </section>
    <button data-screen="running" data-action="pause" aria-label="Jeda">II</button>
    <section data-screen="paused">
      <h2>Jeda</h2>
      <button data-action="resume">Lanjut</button>
    </section>
    <section data-screen="result">
      <h2 data-status></h2>
      <p data-reason></p>
      <p>Skor: <b data-score></b></p>
      <p>Skor terbaik: <b data-best></b></p>
      <button data-action="play">Main lagi</button>
    </section>`;
  document.body.append(root);

  root.querySelectorAll<HTMLElement>('[data-action]').forEach((button) => {
    button.addEventListener('click', () => actions[button.dataset.action as 'play' | 'pause' | 'resume']());
  });
  let taps = 0;
  root.querySelector('h1')!.addEventListener('click', () => {
    if (++taps % 5 === 0) actions.toggleDebug();
  });

  const text = (selector: string, value: string) =>
    root.querySelectorAll(selector).forEach((el) => (el.textContent = value));
  let shown = '';

  return {
    sync(game: Game, best: number) {
      const screen = game.phase === 'won' || game.phase === 'lost' ? 'result' : game.phase;
      if (screen === shown) return;
      shown = screen;
      root.querySelectorAll<HTMLElement>('[data-screen]').forEach((el) => {
        el.hidden = el.dataset.screen !== screen;
      });
      text('[data-best]', String(best));
      if (screen === 'result') {
        text('[data-status]', game.phase === 'won' ? 'Menang!' : 'Kalah');
        text('[data-reason]', game.reason ?? 'Bos tumbang!');
        text('[data-score]', String(game.score));
      }
    },
  };
}

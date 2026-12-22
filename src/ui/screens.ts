import type { Game } from '../core/game';
import type { ObstacleType } from '../core/types';
import { createConfetti } from './confetti';

const DEATHS: Record<ObstacleType, string> = {
  tornado: 'Tersedot tornado!',
  volcano: 'Kena letusan gunung!',
  hole: 'Jatuh ke lubang!',
  flood: 'Kamu tenggelam!',
};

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
      <h1>Flag Number Run</h1>
      <p>Kumpulkan angka terbanyak!<br />Kena rintangan, ulang dari awal.</p>
      <p>Skor terbaik: <b data-best></b></p>
      <button data-action="play">Mulai</button>
    </section>
    <button data-screen="running" data-action="pause" aria-label="Jeda">II</button>
    <div data-screen="dying" role="status">
      <div class="face" aria-hidden="true">😵</div>
      <strong data-death></strong>
      <span>Mulai dari awal…</span>
    </div>
    <section data-screen="paused">
      <h2>Jeda</h2>
      <button data-action="resume">Lanjut</button>
    </section>
    <section data-screen="result">
      <div class="emote" aria-hidden="true"></div>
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
  const confetti = createConfetti();
  const result = root.querySelector<HTMLElement>('[data-screen=result]')!;
  const status = root.querySelector<HTMLElement>('[data-status]')!;

  /** Tiap huruf jadi elemen sendiri supaya bisa melompat bergantian. */
  function setStatus(value: string): void {
    status.setAttribute('aria-label', value);
    status.replaceChildren(
      ...[...value].map((letter, i) => {
        const span = document.createElement('span');
        span.textContent = letter;
        span.style.setProperty('--i', String(i));
        return span;
      }),
    );
  }

  return {
    sync(game: Game, best: number) {
      const screen = game.phase === 'won' || game.phase === 'lost' ? 'result' : game.phase;
      if (screen === shown) return;
      shown = screen;
      root.querySelectorAll<HTMLElement>('[data-screen]').forEach((el) => {
        el.hidden = el.dataset.screen !== screen;
      });
      text('[data-best]', String(best));
      if (screen !== 'result') confetti.stop();
      if (screen === 'dying') text('[data-death]', DEATHS[game.level.obstacles[game.hitBy!]!.type]);
      if (screen === 'result') {
        const won = game.phase === 'won';
        result.classList.toggle('win', won);
        result.classList.toggle('lose', !won);
        text('.emote', won ? '🏆' : '😭');
        setStatus(won ? 'MENANG!' : 'KALAH!');
        confetti.start(won ? 'party' : 'rain');
        text('[data-reason]', game.reason ? `${game.reason} 💔` : 'Angka lu paling banyak! 🎉');
        text('[data-score]', String(game.score));
      }
    },
  };
}

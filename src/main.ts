import './style.css';
import { clampDt } from './core/move';
import { createGame, moveBy, pause, resume, start, update } from './core/game';
import { nextBest } from './core/score';
import type { Level } from './core/types';
import data from './level/level-1.json';
import { validateLevel } from './level/validate';
import { createDrag } from './input/drag';
import { createArena } from './scene/arena';
import { createObjects } from './scene/objects';
import { createWorld } from './scene/world';
import { createDebug } from './ui/debug';
import { createScreens } from './ui/screens';
import { loadBest, saveBest } from './ui/storage';

function run(level: Level): void {
  const game = createGame(level);
  const world = createWorld(level.bossZ);
  const objects = createObjects(world.scene, world.player, level);
  const arena = createArena(world.scene, world.player, level);
  const debug = createDebug(new URLSearchParams(location.search).get('debug') === '1');
  let best = loadBest();
  let last = 0;

  const screens = createScreens({
    play() {
      start(game);
      debug.reset();
    },
    pause: () => pause(game),
    resume: () => resume(game),
    toggleDebug: () => debug.toggle(),
  });

  createDrag(world.renderer.domElement, (dx) => moveBy(game, dx * world.unitsPerPixel()));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(game);
  });
  addEventListener('pagehide', () => pause(game));
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  world.renderer.setAnimationLoop((now) => {
    const seconds = last ? (now - last) / 1000 : 0;
    last = now;

    const before = game.phase;
    update(game, seconds);
    if (before !== 'won' && game.phase === 'won') {
      best = nextBest(best, game.score, true);
      saveBest(best);
    }

    objects.sync(game, clampDt(seconds));
    world.place(game.x, game.z);
    arena.sync(game, clampDt(seconds));
    screens.sync(game, best);
    world.render();
    debug.frame(seconds, game, world.renderer.info.render.calls);
  });
}

try {
  run(validateLevel(data));
} catch (error) {
  const message = document.createElement('pre');
  message.id = 'error';
  message.textContent = error instanceof Error ? error.message : String(error);
  document.body.replaceChildren(message);
}

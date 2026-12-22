import '@fontsource/luckiest-guy/400.css';
import './style.css';
import { createSfx } from './audio/sfx';
import { clampDt } from './core/move';
import { createGame, moveBy, pause, resume, start, update } from './core/game';
import { nextBest } from './core/score';
import type { Level } from './core/types';
import data from './level/level-1.json';
import { validateLevel } from './level/validate';
import { createDrag } from './input/drag';
import { createRotation } from './core/flags';
import { createArena } from './scene/arena';
import { loadFlags } from './scene/flags';
import { createHazards } from './scene/hazards';
import { createObjects } from './scene/objects';
import { createWorld } from './scene/world';
import { createDebug } from './ui/debug';
import { createScreens } from './ui/screens';
import { loadBest, loadPlayed, saveBest, savePlayed } from './ui/storage';

function run(level: Level): void {
  const game = createGame(level);
  const flags = loadFlags();
  const nextLineup = createRotation();
  let played = loadPlayed();
  const world = createWorld(level.bossZ, flags.id);
  const sfx = createSfx();
  const objects = createObjects(world.scene, world.ball, level, sfx.shatter);
  const arena = createArena(world.scene, world.ball, level, sfx, [flags.it, flags.fr, flags.de]);
  const hazards = createHazards(world.scene, world.ball.group, level);
  const debug = createDebug(new URLSearchParams(location.search).get('debug') === '1');
  let best = loadBest();
  let last = 0;

  /** Tiap mulai dari garis start (tombol atau habis celaka) dihitung satu permainan. */
  function changeFlags(): void {
    const lineup = nextLineup(played);
    world.ball.setFlag(flags[lineup.player]);
    arena.setFlags(lineup.rivals.map((code) => flags[code]));
    savePlayed(++played);
  }

  const screens = createScreens({
    play() {
      sfx.unlock();
      start(game);
      changeFlags();
      debug.reset();
    },
    pause: () => pause(game),
    resume: () => {
      sfx.unlock();
      resume(game);
    },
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
    if (before === 'dying' && game.phase === 'running') changeFlags();
    if (before !== 'dying' && game.phase === 'dying') sfx.death(level.obstacles[game.hitBy!]!.type);
    if (before !== 'won' && game.phase === 'won') {
      best = nextBest(best, game.score, true);
      saveBest(best);
      sfx.fanfare();
    } else if (before !== 'lost' && game.phase === 'lost') {
      sfx.sad();
    }

    objects.sync(game, clampDt(seconds));
    world.place(game.x, game.z);
    const view = arena.sync(game, clampDt(seconds));
    world.camera.position.x = view.shake;
    world.camera.position.z -= view.advance;
    hazards.sync(game, clampDt(seconds));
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

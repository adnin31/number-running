import './style.css';
import { createGame, moveBy, start, update } from './core/game';
import data from './level/level-1.json';
import { validateLevel } from './level/validate';
import { createDrag } from './input/drag';
import { createObjects } from './scene/objects';
import { createWorld } from './scene/world';

const level = validateLevel(data);
const game = createGame(level);
const world = createWorld(level.bossZ);
const objects = createObjects(world.scene, world.player, level);
let last = 0;

createDrag(world.renderer.domElement, (dx) => moveBy(game, dx * world.unitsPerPixel()));
start(game);

world.renderer.setAnimationLoop((now) => {
  update(game, last ? (now - last) / 1000 : 0);
  last = now;
  objects.sync(game);
  world.place(game.x, game.z);
  world.render();
});

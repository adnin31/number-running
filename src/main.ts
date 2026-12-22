import './style.css';
import { clampDt, clampX } from './core/move';
import { createDrag } from './input/drag';
import { createWorld } from './scene/world';

const SPEED = 8;
const LENGTH = 330;
const world = createWorld(LENGTH);
let x = 0;
let z = 0;
let last = 0;

createDrag(world.renderer.domElement, (dx) => {
  x = clampX(x + dx * world.unitsPerPixel());
});

world.renderer.setAnimationLoop((now) => {
  const dt = clampDt(last ? (now - last) / 1000 : 0);
  last = now;
  z = Math.min(LENGTH, z + SPEED * dt);
  world.place(x, z);
  world.render();
});

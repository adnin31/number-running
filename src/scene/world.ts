import * as THREE from 'three';
import { TRACK_WIDTH } from '../core/move';
import { createBall } from './ball';
import { createSky, skyTexture } from './sky';

const CAMERA_BACK = 9;
const CAMERA_HEIGHT = 6.5;
/** Setengah lebar (unit) yang harus terlihat di posisi karakter. */
const HALF_VIEW = 3.75;
const CAMERA_DISTANCE = Math.hypot(CAMERA_BACK, CAMERA_HEIGHT - 1);

export function createWorld(length: number, flag: THREE.Texture) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xbfe6ff, 55, 100);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 120);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(4, 10, 6);
  scene.add(new THREE.AmbientLight(0xffffff, 1.4), sun);

  // Di scene, jarak z dari core dipetakan ke -Z.
  const trackLength = length + 60;
  const track = new THREE.Mesh(
    new THREE.BoxGeometry(TRACK_WIDTH, 0.4, trackLength),
    new THREE.MeshLambertMaterial({ color: 0xf4f1ff }),
  );
  track.position.set(0, -0.2, -trackLength / 2 + 15);
  scene.add(track);

  const stripes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.12, 0.02, 2),
    new THREE.MeshLambertMaterial({ color: 0xb9b3a3 }),
    Math.ceil(trackLength / 5),
  );
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < stripes.count; i++) {
    stripes.setMatrixAt(i, matrix.makeTranslation(0, 0.01, 10 - i * 5));
  }
  scene.add(stripes);

  const ball = createBall(flag);
  const player = ball.group;
  createSky(scene, length);
  scene.add(player);

  let unitsPerPixel = 0.017;
  const resize = () => {
    const aspect = innerWidth / innerHeight;
    const tanHalf = HALF_VIEW / CAMERA_DISTANCE / aspect;
    camera.fov = Math.min(80, Math.max(45, THREE.MathUtils.radToDeg(2 * Math.atan(tanHalf))));
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * CAMERA_DISTANCE;
    unitsPerPixel = (2 * halfHeight) / innerHeight;
  };
  addEventListener('resize', resize);
  resize();

  return {
    scene,
    renderer,
    camera,
    ball,
    player,
    unitsPerPixel: () => unitsPerPixel,
    place(x: number, z: number) {
      player.position.x = x;
      player.position.z = -z;
      ball.bounce(z);
      camera.position.set(0, CAMERA_HEIGHT, -z + CAMERA_BACK);
      camera.lookAt(0, 1, -z - 7);
    },
    render: () => renderer.render(scene, camera),
  };
}

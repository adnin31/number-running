export type Side = 'left' | 'right';

export interface Gate {
  z: number;
  left: string;
  right: string;
}

export interface Obstacle {
  z: number;
  lane: Side;
  damage: number;
}

export interface Level {
  id: number;
  startNumber: number;
  speed: number;
  bossNumber: number;
  bossZ: number;
  gates: Gate[];
  obstacles: Obstacle[];
}

export type Phase = 'menu' | 'running' | 'paused' | 'bossFight' | 'won' | 'lost';
export type LoseReason = 'Angka habis' | 'Lawan terlalu kuat';

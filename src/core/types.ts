export type Side = 'left' | 'right';

export interface Gate {
  z: number;
  left: string;
  right: string;
}

export const OBSTACLE_TYPES = ['tornado', 'volcano', 'hole', 'flood'] as const;
export type ObstacleType = (typeof OBSTACLE_TYPES)[number];

export interface Obstacle {
  z: number;
  lane: Side;
  type: ObstacleType;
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

export type Phase = 'menu' | 'running' | 'paused' | 'dying' | 'bossFight' | 'won' | 'lost';
export type LoseReason = 'Angka habis' | 'Lawan terlalu kuat';

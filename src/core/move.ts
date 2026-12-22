export const TRACK_WIDTH = 6;
export const MAX_X = 2.5;
export const MAX_DT = 0.05;

export const clampX = (x: number): number => Math.min(MAX_X, Math.max(-MAX_X, x));

export const clampDt = (dt: number): number => Math.min(MAX_DT, Math.max(0, dt));

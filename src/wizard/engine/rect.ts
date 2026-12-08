import { clamp, vec, type Vec2 } from './vector';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const intersects = (a: Rect, b: Rect) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

/** Shortest distance from a point to a rectangle, 0 when inside. */
export function distanceToRect(point: Vec2, rect: Rect): number {
  const nearest = vec(
    clamp(point.x, rect.x, rect.x + rect.width),
    clamp(point.y, rect.y, rect.y + rect.height),
  );
  return Math.hypot(point.x - nearest.x, point.y - nearest.y);
}

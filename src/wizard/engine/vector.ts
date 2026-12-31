export interface Vec2 {
  x: number;
  y: number;
}

export function vec(x: number, y: number): Vec2 {
  return { x, y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return vec(a.x - b.x, a.y - b.y);
}

export function length(v: Vec2): number {
  return Math.hypot(v.x, v.y);
}

export function lerp(a: Vec2, b: Vec2, t: number): Vec2 {
  return vec(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
}

/** Moves `from` toward `to` by at most `maxDistance` without overshooting. */
export function moveToward(from: Vec2, to: Vec2, maxDistance: number): Vec2 {
  const delta = sub(to, from);
  const distance = length(delta);
  if (distance <= maxDistance || distance === 0) return vec(to.x, to.y);
  const scale = maxDistance / distance;
  return vec(from.x + delta.x * scale, from.y + delta.y * scale);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

import type { Direction } from './assets/clips';
import type { WizardSnapshot } from './entities/wizard';

const KEY = 'wizard:v1';
const DIRECTIONS: readonly string[] = [
  'front',
  'back',
  'left',
  'right',
] satisfies Direction[];

function isSnapshot(value: unknown): value is WizardSnapshot {
  if (typeof value !== 'object' || value === null) return false;
  const { x, y, facing } = value as Record<string, unknown>;
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    typeof facing === 'string' &&
    DIRECTIONS.includes(facing)
  );
}

/** Session scoped so he starts fresh in a new tab but survives reloads. */
export function loadSnapshot(storage: Storage): WizardSnapshot | null {
  try {
    const raw = storage.getItem(KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSnapshot(parsed) ? parsed : null;
  } catch {
    // Storage can be unavailable (privacy modes) or hold stale data.
    return null;
  }
}

export function saveSnapshot(storage: Storage, snapshot: WizardSnapshot) {
  try {
    storage.setItem(KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    // Quota or privacy mode. Losing his position is harmless.
    return false;
  }
}

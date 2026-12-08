/** Where `wizard.tune()` keeps its values, in this browser only. */
const KEY = 'wizard:tuning';

/** Saved panel values; the game ignores anything it doesn't recognize. */
export function loadSavedTuning(): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    // Bad JSON from an older experiment. Start from the defaults.
    return {};
  }
}

export function saveTuning(tuning: object) {
  localStorage.setItem(KEY, JSON.stringify(tuning));
}

export function clearTuning() {
  localStorage.removeItem(KEY);
}

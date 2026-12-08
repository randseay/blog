'use client';

import { useEffect, useState } from 'react';

import { strideRate, type WizardTuning } from '@wizard/entities/wizard';
import type { Game } from '@wizard/game';

const STORAGE_KEY = 'wizard:tuning';

const SLIDERS: {
  key: keyof WizardTuning;
  label: string;
  min: number;
  max: number;
}[] = [
  { key: 'controlSpeed', label: 'Steering speed', min: 40, max: 500 },
  { key: 'runSpeed', label: 'Run speed (Shift)', min: 40, max: 800 },
  { key: 'walkSpeed', label: 'Stroll speed', min: 20, max: 300 },
  { key: 'strideSpeed', label: 'Stride speed', min: 20, max: 300 },
];

function loadSaved(): Partial<WizardTuning> {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '{}',
    );
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    // Bad JSON from an older experiment. Start from the defaults.
    return {};
  }
}

/**
 * Sliders for how the wizard moves, opened with `wizard.tune()` in the
 * console. Values stick across reloads in this browser only; copy them into
 * `DEFAULT_TUNING` to keep them for everyone.
 */
export default function TuningPanel({
  game,
  onClose,
}: {
  game: Game;
  onClose(): void;
}) {
  const [tuning, setTuning] = useState<WizardTuning>(() => ({
    ...game.getTuning(),
    ...loadSaved(),
  }));

  useEffect(() => {
    game.setTuning(tuning);
  }, [game, tuning]);
  const [copied, setCopied] = useState(false);

  const update = (key: keyof WizardTuning, value: number) => {
    const next = { ...tuning, [key]: value };
    setTuning(next);
    setCopied(false);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const copy = async () => {
    await navigator.clipboard.writeText(JSON.stringify(tuning, null, 2));
    setCopied(true);
  };

  const reset = () => {
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  };

  const rate = (speed: number) =>
    `${strideRate(speed, tuning.strideSpeed).toFixed(2)}x`;

  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      className="pointer-events-auto absolute bottom-20 left-4 w-72 space-y-3 rounded-lg bg-gray-900/90 p-4 text-sm text-white shadow-lg"
    >
      <div className="flex items-center justify-between">
        <p className="font-semibold">Wizard tuning</p>
        <button
          type="button"
          onClick={onClose}
          className="rounded px-1 text-gray-300 hover:bg-white/15 hover:text-white"
          aria-label="Close tuning panel"
        >
          ×
        </button>
      </div>
      {SLIDERS.map(({ key, label, min, max }) => (
        <label key={key} className="block">
          <span className="flex justify-between">
            {label} <span className="font-mono">{tuning[key]} px/s</span>
          </span>
          <input
            type="range"
            min={min}
            max={max}
            step={5}
            value={tuning[key]}
            onChange={(event) => update(key, Number(event.target.value))}
            // Hand the arrow keys back to the wizard after a drag.
            onPointerUp={(event) => event.currentTarget.blur()}
            className="w-full"
          />
        </label>
      ))}
      <p className="text-gray-300">
        Walk cycle vs drawn speed: steer {rate(tuning.controlSpeed)}, run{' '}
        {rate(tuning.runSpeed)}, stroll {rate(tuning.walkSpeed)}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={copy}
          className="rounded bg-white/15 px-2 py-1 hover:bg-white/25"
        >
          {copied ? 'Copied' : 'Copy values'}
        </button>
        <button
          type="button"
          onClick={reset}
          className="rounded bg-white/15 px-2 py-1 hover:bg-white/25"
        >
          Reset
        </button>
      </div>
    </form>
  );
}

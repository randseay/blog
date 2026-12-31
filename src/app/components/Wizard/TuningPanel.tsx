'use client';

import { useEffect, useState } from 'react';

import { strideRate, type WizardTuning } from '@wizard/entities/wizard';
import type { Game } from '@wizard/game';

import { clearTuning, saveTuning } from './tuningStorage';

function speed(value: number): string {
  return `${value} px/s`;
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

const SLIDERS: {
  key: keyof WizardTuning;
  label: string;
  min: number;
  max: number;
  step: number;
  format(value: number): string;
}[] = [
  {
    key: 'controlSpeed',
    label: 'Steering speed',
    min: 40,
    max: 500,
    step: 5,
    format: speed,
  },
  {
    key: 'runFactor',
    label: 'Run (Shift)',
    min: 1.1,
    max: 3,
    step: 0.1,
    format: (value) => `${value.toFixed(1)}x steering`,
  },
  {
    key: 'walkSpeed',
    label: 'Stroll speed',
    min: 20,
    max: 300,
    step: 5,
    format: speed,
  },
  {
    key: 'strideSpeed',
    label: 'Stride speed',
    min: 20,
    max: 300,
    step: 5,
    format: speed,
  },
  {
    key: 'scrollEdge',
    label: 'Scroll edge',
    min: 0.05,
    max: 0.45,
    step: 0.05,
    format: percent,
  },
  {
    key: 'reach',
    label: 'Reach',
    min: 10,
    max: 120,
    step: 5,
    format: (value) => `${value} px`,
  },
  {
    key: 'lightRadius',
    label: 'Light radius',
    min: 6,
    max: 48,
    step: 1,
    format: (value) => `${value} art px`,
  },
  {
    key: 'entranceDelay',
    label: 'Entrance delay',
    min: 0,
    max: 3,
    step: 0.25,
    format: (value) => `${value}s`,
  },
];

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
  // The game already applied any saved values when it loaded.
  const [tuning, setTuning] = useState<WizardTuning>(() => game.getTuning());

  useEffect(() => {
    game.setTuning(tuning);
  }, [game, tuning]);
  const [copied, setCopied] = useState(false);

  function update(key: keyof WizardTuning, value: number) {
    const next = { ...tuning, [key]: value };
    setTuning(next);
    setCopied(false);
    saveTuning(next);
  }

  async function copy() {
    await navigator.clipboard.writeText(JSON.stringify(tuning, null, 2));
    setCopied(true);
  }

  function reset() {
    clearTuning();
    location.reload();
  }

  function rate(speed: number): string {
    return `${strideRate(speed, tuning.strideSpeed).toFixed(2)}x`;
  }

  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      className="pointer-events-auto absolute top-22 left-4 w-72 space-y-3 rounded-lg bg-gray-900/90 p-4 text-sm text-white shadow-lg"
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
      {SLIDERS.map(({ key, label, min, max, step, format }) => (
        <label key={key} className="block">
          <span className="flex justify-between">
            {label} <span className="font-mono">{format(tuning[key])}</span>
          </span>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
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
        {rate(tuning.controlSpeed * tuning.runFactor)}, stroll{' '}
        {rate(tuning.walkSpeed)}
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

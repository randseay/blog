'use client';

import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

import Kbd from '@components/Kbd';
import type { Game, GameEvents } from '@wizard/game';

import { loadSavedTuning } from './tuningStorage';
import WizardModeDialog from './WizardModeDialog';
import { useWizard } from './WizardProvider';

/** Only downloaded once someone runs `wizard.tune()` in the console. */
const TuningPanel = dynamic(() => import('./TuningPanel'));
const TUNING_OPEN_KEY = 'wizard:tuning-open';
/** How long his note stays up after a tap on a touch screen, in ms. */
const POKE_NOTE_DURATION = 4000;

declare global {
  interface Window {
    /** Console easter egg. */
    wizard?: { tune(open?: boolean): string; enter(): string };
  }
}

/** Starts the game once the browser is idle so it never competes with page load. */
function whenIdle(callback: () => void) {
  if ('requestIdleCallback' in window) {
    const handle = requestIdleCallback(callback);
    return () => cancelIdleCallback(handle);
  }
  const handle = setTimeout(callback, 200);
  return () => clearTimeout(handle);
}

export default function Wizard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [target, setTarget] = useState<GameEvents['target']>(null);
  // Remembered so a tuning session survives reloads. Only read on the client;
  // the panel can't render before the game loads, so hydration still matches.
  const [tuningOpen, setTuningOpen] = useState(
    () =>
      typeof window !== 'undefined' &&
      localStorage.getItem(TUNING_OPEN_KEY) === 'true',
  );

  /** When he was last tapped on a touch screen; shows his note for a bit. */
  const [pokedAt, setPokedAt] = useState<number | null>(null);
  const darkRef = useRef(false);
  const controllingRef = useRef(false);
  const { controlling, setControlling, setReady, game, setGame } = useWizard();
  const { resolvedTheme } = useTheme();
  const router = useRouter();
  const dark = resolvedTheme === 'dark';

  useEffect(() => {
    window.wizard = {
      tune(open = true) {
        setTuningOpen(open);
        localStorage.setItem(TUNING_OPEN_KEY, String(open));
        return open
          ? 'Tuning panel open. wizard.tune(false) hides it.'
          : 'Tuning panel hidden.';
      },
      enter() {
        const game = gameRef.current;
        if (!game) return 'The wizard is still loading.';
        // Leave wizard mode first, or the entrance would end in your hands.
        setControlling(false);
        game.enter();
        return 'Here he comes.';
      },
    };
    return () => {
      delete window.wizard;
    };
  }, [setControlling]);

  useEffect(() => {
    darkRef.current = dark;
    gameRef.current?.setDarkMode(dark);
  }, [dark]);

  useEffect(() => {
    controllingRef.current = controlling;
    gameRef.current?.setControlled(controlling);
  }, [controlling]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;

    const cancelIdle = whenIdle(async () => {
      const { createGame } = await import('@wizard/game');
      const game = await createGame({
        canvas,
        darkMode: darkRef.current,
      }).catch(
        // He's decorative. If the sprite sheet fails to load, the page carries on without him.
        () => null,
      );
      if (!game) return;
      if (disposed) {
        game.destroy();
        return;
      }
      game.events.on('activate', () => setControlling(true));
      game.events.on('poke', () => setPokedAt(Date.now()));
      game.events.on('target', setTarget);
      game.events.on('navigate', ({ href }) => {
        const url = new URL(href, location.href);
        // Same-site links stay client-side so he keeps walking without a reload.
        if (url.origin === location.origin) {
          router.push(`${url.pathname}${url.search}${url.hash}`);
        } else {
          location.assign(url);
        }
      });
      // Panel values apply whether or not the panel is open.
      game.setTuning({ ...game.getTuning(), ...loadSavedTuning() });
      game.setControlled(controllingRef.current);
      gameRef.current = game;
      setGame(game);
      setReady(true);
    });

    return () => {
      disposed = true;
      cancelIdle();
      gameRef.current?.destroy();
      gameRef.current = null;
      setGame(null);
      setReady(false);
    };
  }, [router, setReady, setControlling, setGame]);

  useEffect(() => {
    if (pokedAt === null) return;
    const timeout = setTimeout(() => setPokedAt(null), POKE_NOTE_DURATION);
    return () => clearTimeout(timeout);
  }, [pokedAt]);

  const tuningPanel =
    tuningOpen && game ? (
      <TuningPanel game={game} onClose={() => window.wizard?.tune(false)} />
    ) : null;

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-40 h-full w-full print:hidden"
      />
      {pokedAt !== null && game && (
        // Above his hat, until wizard mode works on touch screens.
        <div
          key={pokedAt}
          ref={(element) =>
            element ? game.follow(element, 'head') : undefined
          }
          className="pointer-events-none fixed top-0 left-0 z-50 print:hidden"
        >
          <output className="wizard-mode-surface block w-max max-w-56 -translate-x-1/2 -translate-y-full rounded-lg px-3 py-2 text-center text-sm">
            Mobile magic coming soon!
          </output>
        </div>
      )}
      {controlling ? (
        <WizardModeDialog onClose={() => setControlling(false)}>
          {target && game && (
            // Positioned by the game every frame, beside his feet.
            <div
              ref={(element) => (element ? game.follow(element) : undefined)}
              className="pointer-events-none fixed top-0 left-0"
            >
              {/* `output` is a live region, so screen readers hear the label. */}
              <output className="wizard-mode-surface block -translate-x-1/2 -translate-y-1/2 rounded-md p-0.5">
                <Kbd size="sm">E</Kbd>
                <span className="sr-only">
                  to {target.action} {target.label}
                </span>
              </output>
            </div>
          )}
          {tuningPanel}
        </WizardModeDialog>
      ) : (
        // Outside wizard mode the page isn't inert, so the panel can float on it.
        tuningPanel && (
          <div className="pointer-events-none fixed inset-0 z-50 print:hidden">
            {tuningPanel}
          </div>
        )
      )}
    </>
  );
}

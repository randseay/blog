'use client';

import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useEffect, useRef } from 'react';

import type { Game } from '@wizard/game';

import WizardModeDialog from './WizardModeDialog';
import { useWizard } from './WizardProvider';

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
  const darkRef = useRef(false);
  const controllingRef = useRef(false);
  const { controlling, setControlling, setReady } = useWizard();
  const { resolvedTheme } = useTheme();
  const router = useRouter();
  const dark = resolvedTheme === 'dark';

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
      game.events.on('navigate', ({ href }) => {
        const url = new URL(href, location.href);
        // Same-site links stay client-side so he keeps walking without a reload.
        if (url.origin === location.origin) {
          router.push(`${url.pathname}${url.search}${url.hash}`);
        } else {
          location.assign(url);
        }
      });
      game.setControlled(controllingRef.current);
      gameRef.current = game;
      setReady(true);
    });

    return () => {
      disposed = true;
      cancelIdle();
      gameRef.current?.destroy();
      gameRef.current = null;
      setReady(false);
    };
  }, [router, setReady, setControlling]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-40 h-full w-full print:hidden"
      />
      {controlling && (
        <WizardModeDialog onClose={() => setControlling(false)} />
      )}
    </>
  );
}

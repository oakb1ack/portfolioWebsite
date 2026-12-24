import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { normalizedPath } from '../data/routes';
import { Smoke } from '../smoke';

function currentPath() {
  return normalizedPath(window.location.pathname);
}

export type ChapterPhase = 'idle' | 'covering' | 'revealing';

// The smoke spreads from whatever was just activated, or from the middle.
function smokeOrigin() {
  const active = document.activeElement;
  if (!active || active === document.body) return { x: innerWidth / 2, y: innerHeight / 2 };
  const box = active.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(innerWidth, box.left + box.width / 2)),
    y: Math.max(0, Math.min(innerHeight, box.top + box.height / 2)),
  };
}

// Keep the shared artwork and audio mounted while smoke covers route changes.
export function useChapterNavigation() {
  const [path, setPath] = useState(currentPath);
  const [phase, setPhase] = useState<ChapterPhase>('idle');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const smoke = useRef<Smoke | null>(null);
  const target = useRef(path);
  const generation = useRef(0);
  const running = useRef(false);

  const changePage = useCallback(async (next: string) => {
    const run = ++generation.current;
    target.current = next;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const commit = () => {
      flushSync(() => setPath(next));
      window.scrollTo(0, 0);
    };

    if (!canvasRef.current || reduced || document.hidden) {
      smoke.current?.clear();
      running.current = false;
      setPhase('idle');
      commit();
      return;
    }

    setPhase('covering');
    running.current = true;

    try {
      smoke.current ??= new Smoke(canvasRef.current);
      await smoke.current.cover(smokeOrigin());
      if (run !== generation.current) return;

      // Commit while the page is hidden, before the reveal starts.
      flushSync(() => {
        setPhase('revealing');
        setPath(next);
      });
      window.scrollTo(0, 0);
      await smoke.current.reveal();
    } catch {
      if (run === generation.current) commit();
    } finally {
      if (run === generation.current) {
        // Even an unavailable canvas must leave navigation usable.
        smoke.current?.clear();
        running.current = false;
        setPhase('idle');
      }
    }
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      const next = currentPath();
      // Anchor history stays within the article and keeps native scrolling.
      if (next !== target.current) void changePage(next);
    };
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finishTransition = () => {
      if (!running.current) return false;
      ++generation.current;
      running.current = false;
      smoke.current?.clear();
      setPath(target.current);
      setPhase('idle');
      window.scrollTo(0, 0);
      return true;
    };
    const skipAnimation = () => {
      if (document.hidden || preference.matches) finishTransition();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && finishTransition()) event.preventDefault();
    };
    window.addEventListener('popstate', syncRoute);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', skipAnimation);
    preference.addEventListener('change', skipAnimation);
    return () => {
      ++generation.current;
      smoke.current?.stop();
      window.removeEventListener('popstate', syncRoute);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', skipAnimation);
      preference.removeEventListener('change', skipAnimation);
    };
  }, [changePage]);

  const goTo = (href: string) => {
    const next = normalizedPath(href);
    if (next === target.current) return;
    window.history.pushState(null, '', href);
    void changePage(next);
  };

  return { path, phase, canvasRef, goTo };
}

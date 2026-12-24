import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { chapterCrests } from '../data/chapterCrests';
import { chapterTitles } from '../data/chapterTitles';
import { normalizedPath, pageFor } from '../data/routes';
import { DecodeWall, preloadCrests } from '../decodeWall';

preloadCrests(Object.values(chapterCrests));

function currentPath() {
  return normalizedPath(window.location.pathname);
}

export type ChapterPhase = 'idle' | 'covering' | 'covered' | 'revealing';

// The wall spreads from whatever was just activated, or from the middle.
function wallOrigin() {
  const active = document.activeElement;
  if (!active || active === document.body) return { x: innerWidth / 2, y: innerHeight / 2 };
  const box = active.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(innerWidth, box.left + box.width / 2)),
    y: Math.max(0, Math.min(innerHeight, box.top + box.height / 2)),
  };
}

// Keep the shared artwork and audio mounted while the wall covers route changes.
export function useChapterNavigation(articleTitle: (path: string) => string | undefined) {
  const [path, setPath] = useState(currentPath);
  const [phase, setPhase] = useState<ChapterPhase>('idle');
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const wallRef = useRef<HTMLCanvasElement>(null);
  const wall = useRef<DecodeWall | null>(null);
  const target = useRef(path);
  const generation = useRef(0);
  const running = useRef(false);

  const changePage = useCallback(async (next: string) => {
    const run = ++generation.current;
    const source = target.current;
    target.current = next;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const commit = () => {
      flushSync(() => setPath(next));
      window.scrollTo(0, 0);
    };

    if (!wallRef.current || reduced || document.hidden) {
      wall.current?.clear();
      running.current = false;
      setPhase('idle');
      commit();
      return;
    }

    const backwards = next === '/' || (next === '/blog' && source.startsWith('/blog/'));
    setDirection(backwards ? 'backward' : 'forward');
    setPhase('covering');
    running.current = true;

    try {
      wall.current ??= new DecodeWall(wallRef.current);
      await wall.current.cover(wallOrigin());
      if (run !== generation.current) return;

      // Commit beneath the opaque wall, before the reveal starts.
      flushSync(() => {
        setPhase('covered');
        setPath(next);
      });
      window.scrollTo(0, 0);
      const page = pageFor(next);
      await wall.current.decode({
        title: articleTitle(next) ?? chapterTitles[page],
        crest: chapterCrests[page],
        text: document.querySelector('main')?.innerText.slice(0, 6000) ?? '',
      });
      if (run !== generation.current) return;
      setPhase('revealing');
      await wall.current.reveal();
    } catch {
      if (run === generation.current) commit();
    } finally {
      if (run === generation.current) {
        // Even an unavailable canvas must leave navigation usable.
        wall.current?.clear();
        running.current = false;
        setPhase('idle');
      }
    }
  }, [articleTitle]);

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
      wall.current?.clear();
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
      wall.current?.stop();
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

  return { path, phase, direction, wallRef, goTo };
}

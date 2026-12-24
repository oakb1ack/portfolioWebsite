import type { RefObject } from 'react';
import type { ChapterPhase } from '../hooks/useChapterNavigation';

/** The canvas for the decoding wall, which useChapterNavigation draws on. */
export function ChapterTransition({ wallRef, phase, direction }: {
  wallRef: RefObject<HTMLCanvasElement | null>;
  phase: ChapterPhase;
  direction: 'forward' | 'backward';
}) {
  return <canvas ref={wallRef} className="chapter-wall" aria-hidden="true" data-phase={phase} data-direction={direction} />;
}

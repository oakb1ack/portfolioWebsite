import type { RefObject } from 'react';
import type { ChapterPhase } from '../hooks/useChapterNavigation';

/** The canvas for the smoke between pages, which useChapterNavigation draws on. */
export function ChapterTransition({ canvasRef, phase }: {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  phase: ChapterPhase;
}) {
  return <canvas ref={canvasRef} className="chapter-smoke" aria-hidden="true" data-phase={phase} />;
}

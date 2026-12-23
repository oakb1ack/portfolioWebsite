import { useEffect, useRef } from 'react';
import { artwork } from '../data/artwork';
import { createSpearScene } from '../spear/scene';
import type { SpearScene } from '../spear/scene';

/** The ASCII cavern. The spear appears only while a stage element is given. */
export function ArtworkBackground({ stage, moonlit }: { stage: HTMLElement | null; moonlit: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SpearScene | null>(null);
  const initialMoonlit = useRef(moonlit);

  useEffect(() => {
    if (!canvas.current) return;
    scene.current = createSpearScene(canvas.current, initialMoonlit.current);
    return () => {
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);
  useEffect(() => { scene.current?.setStage(stage); }, [stage]);
  useEffect(() => { scene.current?.setMoonlit(moonlit); }, [moonlit]);

  return <div className="artwork-background" aria-hidden="true"><canvas ref={canvas} className="artwork-canvas" /></div>;
}

export function ArtworkCaption() {
  return <aside className="artwork-controls" aria-label="Background artwork">
    <p className="artwork-location">{artwork.title}</p>
    <p className="artwork-epithet">{artwork.epithet}</p>
    <p className="artwork-hint">{artwork.hint}</p>
    <a className="artwork-credit" href={artwork.source} target="_blank" rel="noreferrer">{artwork.credit}</a>
  </aside>;
}

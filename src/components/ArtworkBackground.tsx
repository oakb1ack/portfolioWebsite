import { useEffect, useRef } from 'react';
import { artwork } from '../data/artwork';
import { chooseWeapon } from '../weapons';
import { createWeaponScene } from '../weapons/scene';
import type { WeaponScene } from '../weapons/scene';
import type { Weapon } from '../weapons/mesh';

// Chosen once per page load, so it stays the same while moving between pages.
const weapon = chooseWeapon();
export const weaponLabel = `${weapon.name}, ${weapon.epithet.replace('The', 'the')}`;

/** The ASCII cavern. The weapon, or what is shown in its place, appears only while a stage element is given. */
export function ArtworkBackground({ stage, shown = weapon }: { stage: HTMLElement | null; shown?: Weapon }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<WeaponScene | null>(null);

  useEffect(() => {
    if (!canvas.current) return;
    scene.current = createWeaponScene(canvas.current, weapon);
    return () => {
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);
  useEffect(() => { scene.current?.setStage(stage, shown); }, [stage, shown]);

  return <div className="artwork-background" aria-hidden="true"><canvas ref={canvas} className="artwork-canvas" /></div>;
}

export function ArtworkCaption() {
  return <aside className="artwork-controls" aria-label="Background artwork">
    <p className="artwork-location">{weapon.name}</p>
    <p className="artwork-epithet">{weapon.epithet}</p>
    <p className="artwork-hint">{artwork.hint}</p>
    <a className="artwork-credit" href={artwork.source} target="_blank" rel="noreferrer">{artwork.credit}</a>
  </aside>;
}

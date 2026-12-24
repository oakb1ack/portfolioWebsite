import { useEffect, useRef } from 'react';
import { createPendulum } from '../pendulum';

/** A small working example of a model and the system it describes. */
export function Pendulum() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvas.current || !stage.current) return;
    return createPendulum(canvas.current, stage.current) ?? undefined;
  }, []);

  return (
    <figure className="about-model">
      <div ref={stage} className="pendulum-stage" role="button" tabIndex={0} aria-label="A swinging pendulum. Use the left and right arrow keys to push it.">
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <figcaption>
        <span className="about-equation" role="img" aria-label="Theta double prime equals minus g over l, times sine theta">θ″ = −(g/ℓ) sin θ</span>
        <span className="about-model-hint">Drag to swing it</span>
      </figcaption>
    </figure>
  );
}

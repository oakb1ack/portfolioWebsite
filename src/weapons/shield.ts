// Aegis, the Shield of Chaos (Aspect of Zeus): a gilded face ringed by six wings. It faces +z.
import { Mesh, placed } from './mesh';

const mesh = new Mesh();

// Dark bowl with a bright rim, turned from y to z, so that the face stands out against it.
mesh.within(([x, y, z]) => [x, -z, y], () => mesh.lathe([
  [-.7, 0, 'deep'], [-.6, 2.6, 'deep'], [-.2, 4.15, 'azure'], [.15, 4.3, 'cap'], [.3, 3.85, 'dark'], [.05, 3.5, 'dark'], [.3, 0, 'dark'],
], 28));

// Wings: feathers fan out from each root, longest first.
for (let wing = 0; wing < 6; wing++) mesh.within(placed(wing / 6 * 2 * Math.PI, 0, 0), () => {
  for (const [x, length, angle, lift] of [[-.4, 4.9, .1, .5], [.05, 4.2, -.04, .36], [.45, 3.2, -.2, .22], [.8, 2.2, -.4, .08]])
    mesh.within(placed(angle, x, 3.1, lift), () => mesh.tube([
      [[0, 0, 0], .16, 'azure'], [[0, length * .3, 0], .3, 'glow'], [[0, length * .72, 0], .34, 'edge'], [[0, length * .93, 0], .24, 'edge'], [[0, length, 0], 0, 'edge'],
    ], .45, 6));
});

// The head, drawn larger than life so that its features survive as characters.
mesh.within(([x, y, z]) => [x * 1.6, y * 1.6 + .1, z * 1.2], () => {
  // Spiked crown behind the hair.
  for (let i = 0; i < 7; i++) mesh.within(placed((i - 3) * .36, 0, .1, .5), () =>
    mesh.plate([[-.42, 1.6], [.42, 1.6], [0, 2.5]], .12, 'iris', 'iris'));
  // Cheeks taper into the chin.
  mesh.within(([x, y, z]) => [x * (y < 0 ? 1 + y * .22 : 1), y, z], () => mesh.ellipsoid([0, -.3, .8], [1.45, 1.95, 1.2], 'face', 10));
  // A band of curls frames the forehead.
  for (let i = 0; i < 9; i++) mesh.within(placed((4 - i) * .4, 0, -.2, 1), () => {
    mesh.ellipsoid([0, 1.72, 0], [.34, .34, .5], i % 2 ? 'deep' : 'azure', 6);
  });
  for (const side of [1, -1]) {
    // Socket, eye and brow.
    mesh.ellipsoid([side * .62, -.02, 1.78], [.46, .3, .24], 'dark', 6);
    mesh.ellipsoid([side * .62, -.06, 1.96], [.22, .15, .16], 'glow', 6);
    mesh.tube([[[side * .16, .38, 2], .1, 'deep'], [[side * .62, .62, 1.86], .14, 'deep'], [[side * 1.15, .42, 1.5], .06, 'deep']], 1, 6);
  }
  // Nose, lit on one side and shaded on the other.
  mesh.tri([-.12, .1, 2], [-.3, -.8, 1.95], [.04, -.78, 2.5], 'edge');
  mesh.tri([-.12, .1, 2], [.16, .1, 2], [.04, -.78, 2.5], 'edge');
  mesh.tri([.16, .1, 2], [.34, -.8, 1.95], [.04, -.78, 2.5], 'deep');
  mesh.tri([-.3, -.8, 1.95], [.34, -.8, 1.95], [.04, -.78, 2.5], 'dark');
  mesh.ellipsoid([0, -1.32, 1.8], [.46, .13, .18], 'dark', 6);
});

export const shield = mesh.finish({
  id: 'shield',
  name: 'Aegis',
  epithet: 'The Shield of Chaos',
  lean: 0,
  pitch: -.04,
  tips: [0, 1, 2, 3, 4, 5].map(i => placed(i / 6 * 2 * Math.PI, 0, 0)([0, 7, .5])),
  strike: { kind: 'push', by: [0, 0, 11] },
});

import { SurfaceHost } from './surfaces/surface_host.js';
import { SsvgSurface } from './surfaces/ssvg2d.js';
import { Cw3dSurface } from './surfaces/cw3d.js';

SurfaceHost.register(SsvgSurface);
SurfaceHost.register(Cw3dSurface);

window.addEventListener('load', async () => {
  await SurfaceHost.activate('ssvg');
}, { once: true });

export { SurfaceHost };

// Structure surface bootstrap: CW is canonical, WebSVG is 2D presentation.
import { SurfaceHost } from './surfaces/surface_host.js';
import { Cw2dSurface } from './surfaces/cw2d.js';
import { Cw3dSurface } from './surfaces/cw3d.js';

SurfaceHost.register(Cw2dSurface);
SurfaceHost.register(Cw3dSurface);

window.addEventListener('load', async () => {
  try {
    await SurfaceHost.activate('cw2d');
  } catch (error) {
    document.body.textContent = `Structure startup failed: ${error?.message ?? error}`;
    throw error;
  }
}, { once: true });

export { SurfaceHost };

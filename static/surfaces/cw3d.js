// Frozen legacy 3D Structure surface.
// Isolation in an iframe keeps the existing S3D editor graph unchanged while
// SurfaceHost can preserve it across activate/deactivate cycles.
let frame = null;

async function mount() {
  frame = document.createElement('iframe');
  frame.id = 'surface-cw3d';
  frame.src = '/3d';
  frame.title = 'Structure 3D';
  frame.hidden = true;
  Object.assign(frame.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    border: '0',
    background: '#090b10',
  });
  document.body.append(frame);
}

async function activate() {
  frame.hidden = false;
}

async function deactivate() {
  if (frame) frame.hidden = true;
}

async function unmount() {
  frame?.remove();
  frame = null;
}

export const Cw3dSurface = Object.freeze({
  id: 'cw3d',
  label: 'CW 3D',
  hidden: true,
  mount,
  activate,
  deactivate,
  unmount,
});

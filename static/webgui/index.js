// Host-neutral WEB-GUI library surface.
// Applications consume SDOM and S3D through imports; this module registers no globals.
export { SDOM } from '../sdom.js';
export {
  S3D,
  Scene,
  Selection,
  Playback,
  normalizePlaybackBoundaries,
  Vec3,
  Mat4,
  Renderer,
  SceneObject,
  Group,
  Primitive,
  Box,
  Point,
  Anchor,
  Link,
  PropsItem,
  Props,
  EventItem,
  Events,
  Pulse,
  Highlight,
} from '../3d/index.js';

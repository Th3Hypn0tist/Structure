import { SsvgModel } from '../core/model.js';

export const ImageReferenceProjection = Object.freeze({
  id: 'image_reference',
  label: 'Image',
  layout_class: 'float',

  // Geometry inside this Parent is local to projection.origin.
  spatial_local: true,
  image_parent: true,

  item_types: {
    image_surface: {
      bindable: false,
      locked_geometry: true,
      anchors: [],
      defaults: {
        label: 'Image',
        w: 480,
        h: 300,
        data: {
          image: null,
        },
      },
    },
    image_anchor: {
      bindable: true,
      bind_sides: ['top', 'right', 'bottom', 'left'],
      anchors: ['top', 'right', 'bottom', 'left'],
      defaults: {
        w: 18,
        h: 18,
      },
    },
  },

  seed(document, projection) {
    return SsvgModel.addItem(document, {
      projection_ref: projection.id,
      parent_ref: projection.group_ref,
      item_type: 'image_surface',
      ...this.item_types.image_surface.defaults,
      anchors: [],
      x: 0,
      y: 0,
    }).id;
  },
});

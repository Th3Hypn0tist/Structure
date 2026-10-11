import { SsvgModel } from '../core/model.js';

export const MatrixProjection = Object.freeze({
  id: 'matrix',
  label: 'Matrix',
  item_types: {
    matrix: { anchors: ['top', 'right', 'bottom', 'left'], allowed_children: ['row'] },
    row: { anchors: ['left', 'right'], allowed_children: ['cell'] },
    cell: { anchors: ['top', 'right', 'bottom', 'left'], allowed_children: [] },
  },
  seed(document, projection) {
    const matrix = SsvgModel.addItem(document, {
      projection_ref: projection.id, parent_ref: projection.group_ref,
      item_type: 'matrix', label: 'Matrix', x: projection.origin[0], y: projection.origin[1], w: 520, h: 230,
    });
    for (let r = 0; r < 3; r += 1) {
      const row = SsvgModel.addItem(document, {
        projection_ref: projection.id, parent_ref: matrix.id,
        item_type: 'row', label: `Row ${r + 1}`, anchors: ['left', 'right'],
        x: projection.origin[0], y: projection.origin[1] - 62 + r * 62, w: 480, h: 50,
      });
      for (let c = 0; c < 3; c += 1) {
        SsvgModel.addItem(document, {
          projection_ref: projection.id, parent_ref: row.id,
          item_type: 'cell', label: `R${r + 1}C${c + 1}`,
          x: projection.origin[0] - 140 + c * 140, y: projection.origin[1] - 62 + r * 62, w: 120, h: 38,
        });
      }
    }
    return matrix.id;
  },
  defaultChildType(parentType) {
    if (parentType === 'matrix') return 'row';
    if (parentType === 'row') return 'cell';
    return null;
  },
});

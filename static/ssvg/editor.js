import { SsvgModel } from './core/model.js';
import { SsvgAnchors } from './core/anchors.js';
import { ProjectionRegistry } from './projections/index.js';
import { DensityAdaptiveTargeting } from '../webgui/density_adaptive_targeting.js';
import { downloadSsvgPackage } from './core/export.js';
import '../structure_brand.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

function button(text, onClick, attrs = {}) {
  const node = document.createElement('button');
  node.textContent = text;
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  node.addEventListener('click', onClick);
  return node;
}

function projectionBounds(document, projectionId) {
  const items = document.items.filter(item => item.projection_ref === projectionId);
  if (!items.length) return { x: 0, y: 0, w: 0, h: 0 };
  const left = Math.min(...items.map(item => item.x - item.w / 2)) - 36;
  const right = Math.max(...items.map(item => item.x + item.w / 2)) + 36;
  const top = Math.min(...items.map(item => item.y - item.h / 2)) - 36;
  const bottom = Math.max(...items.map(item => item.y + item.h / 2)) + 36;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

function sideOffset(item, side) {
  const horizontal = Math.max(180, item.w / 2 + 110);
  const vertical = Math.max(110, item.h / 2 + 80);
  if (side === 'left') return [-horizontal, 0];
  if (side === 'right') return [horizontal, 0];
  if (side === 'top') return [0, -vertical];
  return [0, vertical];
}

export class SsvgEditor {
  constructor(root) {
    this.root = root;
    this.document = SsvgModel.createDocument();
    this.selected = new Set();
    this.drag = null;
    this.reorderDrag = null;
    this.panDrag = null;
    this.anchorDrag = null;
    this.hoverAnchorId = null;
    this.view = { x: 0, y: 0, zoom: 1 };
    this.projectionSequence = 0;
    this.palette = null;
    this.buildUi();
    this.render();
  }

  buildUi() {
    this.root.className = 'ssvg-surface';

    this.toolbar = document.createElement('div');
    this.toolbar.className = 'ssvg-toolbar';
    this.toolbar.append(document.createElement('structure-brand'));

    const spacer = document.createElement('span');
    spacer.className = 'spacer';
    this.toolbar.append(spacer);
    this.toolbar.append(
      button('Export', () => this.exportSsvg()),
      button('Duplicate', () => this.duplicateSelected()),
      button('Delete', () => this.deleteSelected()),
      button('Clear', () => this.reset()),
    );

    const hint = document.createElement('span');
    hint.className = 'muted';
    hint.textContent = 'dblclick canvas: new projection · dblclick item: edit · dblclick anchor: extend · drag anchor: link';
    this.toolbar.append(hint);

    this.canvas = svg('svg', { class: 'ssvg-canvas', tabindex: '0' });
    this.world = svg('g');
    this.canvas.append(this.world);
    this.status = document.createElement('div');
    this.status.className = 'ssvg-status';

    this.root.replaceChildren(this.canvas, this.toolbar, this.status);
    this.bindCanvas();
    this.setStatus('Double-click empty canvas to create a projection');
  }

  setStatus(text) {
    this.status.textContent = text;
  }

  refreshSelectionVisual() {
    for (const group of this.world.querySelectorAll('.ssvg-item')) {
      const ref = group.getAttribute('data-item-ref');
      group.classList.toggle('selected', this.selected.has(ref));
    }
  }

  closePalette() {
    this.palette?.remove();
    this.palette = null;
  }

  showPalette(clientX, clientY, title, choices, choose) {
    this.closePalette();
    const palette = document.createElement('div');
    palette.className = 'ssvg-palette';
    palette.style.left = `${clientX}px`;
    palette.style.top = `${clientY}px`;

    const heading = document.createElement('div');
    heading.className = 'ssvg-palette-title';
    heading.textContent = title;
    palette.append(heading);

    for (const choice of choices) {
      const entry = button(choice.label, () => {
        this.closePalette();
        choose(choice);
      });
      entry.className = 'ssvg-palette-entry';
      palette.append(entry);
    }

    this.root.append(palette);
    this.palette = palette;
  }

  addProjection(type, origin) {
    const descriptor = ProjectionRegistry.get(type);
    const id = `projection_${String(++this.projectionSequence).padStart(3, '0')}`;
    const frame = SsvgModel.addFrame(this.document, { id: `${id}_frame`, split: null, gap: 12, padding: 20 });
    const group = SsvgModel.addGroup(this.document, { id: `${id}_group`, parent_ref: frame.id, label: descriptor.label });
    const projection = { id, type, frame_ref: frame.id, group_ref: group.id, origin: [origin.x, origin.y] };
    this.document.projections.push(projection);
    const rootRef = descriptor.seed(this.document, projection);
    this.selected = new Set(rootRef ? [rootRef] : []);
    this.hoverAnchorId = null;
    this.render();
    this.setStatus(`added ${descriptor.label}`);
    return projection;
  }

  exportSsvg() {
    this.layoutAllOrderedChildren();
    this.render();
    downloadSsvgPackage({
      world: this.world,
      semantic: this.snapshot(),
      filename: 'structure.ssvg',
      dualId: 'main',
    });
    this.setStatus('exported structure.ssvg');
  }

  reset() {
    this.document = SsvgModel.createDocument();
    this.selected.clear();
    this.drag = null;
    this.reorderDrag = null;
    this.anchorDrag = null;
    this.hoverAnchorId = null;
    this.projectionSequence = 0;
    this.view = { x: 0, y: 0, zoom: 1 };
    this.closePalette();
    this.render();
    this.setStatus('Double-click empty canvas to create a projection');
  }

  selectedItem() {
    if (this.selected.size !== 1) return null;
    const ref = [...this.selected][0];
    const found = SsvgModel.index(this.document).get(ref);
    return found?.kind === 'item' ? found.record : null;
  }

  projectionForItem(item) {
    return this.document.projections.find(projection => projection.id === item.projection_ref) ?? null;
  }

  grammarForItem(item) {
    const projection = this.projectionForItem(item);
    if (!projection) return null;
    return ProjectionRegistry.get(projection.type);
  }

  anchorRule(item, side) {
    const grammar = this.grammarForItem(item);
    return grammar?.item_types?.[item.item_type]?.anchor_rules?.[side] ?? null;
  }

  itemDefinition(item) {
    const grammar = this.grammarForItem(item);
    return grammar?.item_types?.[item.item_type] ?? null;
  }

  addControl(item) {
    return this.itemDefinition(item)?.add_control ?? null;
  }

  itemOperations(item) {
    return this.itemDefinition(item)?.operations ?? {};
  }

  createTypedChild(parent, childType) {
    const projection = this.projectionForItem(parent);
    const grammar = this.grammarForItem(parent);
    const definition = grammar?.item_types?.[childType];
    if (!projection || !definition) return null;

    return SsvgModel.addItem(this.document, {
      ...(definition.defaults ?? {}),
      projection_ref: projection.id,
      parent_ref: parent.id,
      item_type: childType,
      label: definition.defaults?.label ?? childType,
      anchors: definition.anchors,
      x: parent.x,
      y: parent.y,
    });
  }

  executeItemOperation(item, operationId) {
    const operation = this.itemOperations(item)?.[operationId];
    if (!operation) return;

    if (operationId === 'add_row') {
      const row = this.createTypedChild(item, operation.row_type);
      if (!row) return;

      const columnCount = Number(item.data?.columns ?? 0);
      if (operation.fill_from_columns && operation.cell_type) {
        for (let index = 0; index < columnCount; index += 1) {
          this.createTypedChild(row, operation.cell_type);
        }
      }

      this.layoutAllOrderedChildren();
      this.selected = new Set([row.id]);
      this.render();
      this.setStatus('row added');
      return;
    }

    if (operationId === 'add_col') {
      if (operation.row_type) {
        item.data = item.data && typeof item.data === 'object' ? item.data : {};
        item.data.columns = Number(item.data.columns ?? 0) + 1;

        const map = SsvgModel.index(this.document);
        const rows = SsvgModel.childrenOf(this.document, item.id)
          .map(ref => map.get(ref))
          .filter(found => found?.kind === 'item' && found.record.item_type === operation.row_type)
          .map(found => found.record);

        for (const row of rows) this.createTypedChild(row, operation.cell_type);
      } else {
        this.createTypedChild(item, operation.cell_type);
      }

      this.layoutAllOrderedChildren();
      this.render();
      this.setStatus('column added');
      return;
    }

    throw new Error(`unsupported SSVG item operation: ${operationId}`);
  }


  createChildFromControl(parent, control, clientX, clientY) {
    const types = Array.isArray(control?.add) ? control.add : [];
    if (!types.length) return;

    const create = childType => {
      const projection = this.projectionForItem(parent);
      const grammar = this.grammarForItem(parent);
      const definition = grammar?.item_types?.[childType];
      if (!projection || !definition) return;

      const child = SsvgModel.addItem(this.document, {
        ...(definition.defaults ?? {}),
        projection_ref: projection.id,
        parent_ref: parent.id,
        item_type: childType,
        label: definition.defaults?.label ?? childType,
        anchors: definition.anchors,
        x: parent.x,
        y: parent.y,
      });
      this.layoutOrderedChildren(parent);
      this.selected = new Set([child.id]);
      this.render();
      this.setStatus(`added ${childType}`);
    };

    if (types.length === 1) {
      create(types[0]);
      return;
    }

    this.showPalette(
      clientX,
      clientY,
      control.title ?? 'Add',
      types.map(type => ({ id: type, label: type })),
      choice => create(choice.id),
    );
  }

  childLayout(parent) {
    const grammar = this.grammarForItem(parent);
    return grammar?.item_types?.[parent.item_type]?.child_layout ?? null;
  }

  reorderOnlyParent(item) {
    if (!item.parent_ref) return null;
    const found = SsvgModel.index(this.document).get(item.parent_ref);
    if (found?.kind !== 'item') return null;
    const layout = this.childLayout(found.record);
    return layout?.movement === 'reorder_only' ? found.record : null;
  }

  layoutOrderedChildren(parent) {
    const layout = this.childLayout(parent);
    if (layout?.mode !== 'ordered') return;
    const map = SsvgModel.index(this.document);
    const children = SsvgModel.childrenOf(this.document, parent.id)
      .map(ref => map.get(ref))
      .filter(found => found?.kind === 'item')
      .map(found => found.record);
    if (!children.length) return;

    const gap = Number(layout.gap ?? 10);
    const padding = Number(layout.padding ?? 16);
    const axis = layout.axis === 'x' ? 'x' : 'y';

    if (layout.auto_size) {
      if (axis === 'y') {
        const contentH = children.reduce((sum, child) => sum + child.h, 0)
          + gap * Math.max(0, children.length - 1);
        parent.h = Math.max(parent.h, contentH + padding * 2);
      } else {
        const contentW = children.reduce((sum, child) => sum + child.w, 0)
          + gap * Math.max(0, children.length - 1);
        parent.w = Math.max(parent.w, contentW + padding * 2);
      }
    }

    if (layout.cross_auto_size) {
      if (axis === 'y') {
        parent.w = Math.max(parent.w, Math.max(...children.map(child => child.w)) + padding * 2);
      } else {
        parent.h = Math.max(parent.h, Math.max(...children.map(child => child.h)) + padding * 2);
      }
    }

    if (axis === 'y') {
      const total = children.reduce((sum, child) => sum + child.h, 0)
        + gap * Math.max(0, children.length - 1);
      let cursor = parent.y - total / 2;
      for (const child of children) {
        child.x = parent.x;
        child.y = cursor + child.h / 2;
        cursor += child.h + gap;
      }
    } else {
      const total = children.reduce((sum, child) => sum + child.w, 0)
        + gap * Math.max(0, children.length - 1);
      let cursor = parent.x - total / 2;
      for (const child of children) {
        child.x = cursor + child.w / 2;
        child.y = parent.y;
        cursor += child.w + gap;
      }
    }
  }

  layoutAllOrderedChildren() {
    // Re-run to a small fixed point so nested ordered containers settle parent-first.
    for (let pass = 0; pass < 3; pass += 1) {
      for (const item of this.document.items) this.layoutOrderedChildren(item);
    }
  }

  beginReorderDrag(item, event) {
    const parent = this.reorderOnlyParent(item);
    if (!parent) return;
    event.preventDefault();
    event.stopPropagation();
    this.closePalette();
    this.selected = new Set([item.id]);
    this.reorderDrag = { ref: item.id, parent_ref: parent.id };
    this.canvas.setPointerCapture(event.pointerId);
    this.render();
  }

  updateReorderDrag(event) {
    const drag = this.reorderDrag;
    if (!drag) return;
    const map = SsvgModel.index(this.document);
    const parent = map.get(drag.parent_ref)?.record;
    const item = map.get(drag.ref)?.record;
    if (!parent || !item) return;

    const layout = this.childLayout(parent);
    const axis = layout?.axis === 'x' ? 'x' : 'y';
    const point = this.clientToWorld(event.clientX, event.clientY);
    const siblings = SsvgModel.childrenOf(this.document, parent.id)
      .map(ref => map.get(ref))
      .filter(found => found?.kind === 'item' && found.record.id !== item.id)
      .map(found => found.record);

    let targetIndex = siblings.length;
    for (let i = 0; i < siblings.length; i += 1) {
      const midpoint = axis === 'x' ? siblings[i].x : siblings[i].y;
      const value = axis === 'x' ? point.x : point.y;
      if (value < midpoint) {
        targetIndex = i;
        break;
      }
    }

    SsvgModel.reorderItem(this.document, item.id, targetIndex);
    this.layoutOrderedChildren(parent);
    this.render();
  }

  anchorCandidates({ forLink = false, sourceRef = null } = {}) {
    const result = [];
    for (const item of this.document.items) {
      if (forLink && item.id === sourceRef) continue;
      for (const side of item.anchors ?? []) {
        const rule = this.anchorRule(item, side);
        if (!rule) continue;
        if (forLink && rule.link !== true) continue;
        if (!forLink && !(rule.link === true || (Array.isArray(rule.add) && rule.add.length))) continue;

        const [x, y] = SsvgAnchors.anchorPoint(item, side);
        const client = this.worldToClient(x, y);
        result.push({
          id: `${item.id}:${side}`,
          item_ref: item.id,
          side,
          world_x: x,
          world_y: y,
          x: client.x,
          y: client.y,
        });
      }
    }
    return result;
  }

  acquireAnchor(clientX, clientY, options = {}) {
    const { targeting = null, ...candidateOptions } = options;
    return DensityAdaptiveTargeting.acquire(
      { x: clientX, y: clientY },
      this.anchorCandidates(candidateOptions),
      {
        minRadius: Number(targeting?.minRadius ?? 6),
        maxRadius: Number(targeting?.maxRadius ?? 30),
        competitionScale: Number(targeting?.competitionScale ?? 0.5),
      },
    );
  }

  createChild(parent, side, childType) {
    const projection = this.projectionForItem(parent);
    const grammar = this.grammarForItem(parent);
    const rule = grammar?.item_types?.[parent.item_type]?.anchor_rules?.[side];
    const definition = grammar?.item_types?.[childType];
    if (!projection || !rule || !definition) return;

    const layout = this.childLayout(parent);
    const [dx, dy] = layout?.mode === 'ordered' ? [0, 0] : sideOffset(parent, side);
    const child = SsvgModel.addItem(this.document, {
      ...(definition.defaults ?? {}),
      projection_ref: projection.id,
      parent_ref: parent.id,
      item_type: childType,
      label: definition.defaults?.label ?? childType,
      anchors: definition.anchors,
      x: parent.x + dx,
      y: parent.y + dy,
    });
    if (layout?.mode === 'ordered') this.layoutOrderedChildren(parent);

    if (rule.link === true) {
      SsvgModel.addLink(this.document, {
        projection_ref: projection.id,
        source_ref: parent.id,
        target_ref: child.id,
        link_type: rule.link_type ?? 'relation',
      });
    }

    this.selected = new Set([child.id]);
    this.hoverAnchorId = null;
    this.render();
    this.setStatus(`added ${childType}`);
  }

  createChildAt(parent, childType, x, y, linkType = 'relation') {
    const projection = this.projectionForItem(parent);
    const grammar = this.grammarForItem(parent);
    const definition = grammar?.item_types?.[childType];
    if (!projection || !definition) return null;

    const child = SsvgModel.addItem(this.document, {
      ...(definition.defaults ?? {}),
      projection_ref: projection.id,
      parent_ref: parent.id,
      item_type: childType,
      label: definition.defaults?.label ?? childType,
      anchors: definition.anchors,
      x,
      y,
    });

    SsvgModel.addLink(this.document, {
      projection_ref: projection.id,
      source_ref: parent.id,
      target_ref: child.id,
      link_type: linkType,
    });

    this.selected = new Set([child.id]);
    this.hoverAnchorId = null;
    this.setStatus(`added ${childType}`);
    return child;
  }

  addFromAnchor(item, side, clientX, clientY) {
    const rule = this.anchorRule(item, side);
    const types = Array.isArray(rule?.add) ? rule.add : [];
    if (!types.length) return;

    if (types.length === 1) {
      this.createChild(item, side, types[0]);
      return;
    }

    this.showPalette(
      clientX,
      clientY,
      'Add',
      types.map(type => ({ id: type, label: type })),
      choice => this.createChild(item, side, choice.id),
    );
  }

  editSelected() {
    const item = this.selectedItem();
    if (!item) return this.setStatus('select one ITEM first');
    const value = window.prompt('ITEM label', item.label);
    if (value == null) return;
    item.label = value;
    this.render();
  }

  duplicateSelected() {
    const item = this.selectedItem();
    if (!item) return this.setStatus('select one ITEM first');
    const result = SsvgModel.duplicateItemTree(this.document, item.id);
    if (result.root) this.selected = new Set([result.root.id]);
    this.render();
  }

  deleteSelected() {
    for (const ref of [...this.selected]) SsvgModel.remove(this.document, ref);
    this.selected.clear();
    this.hoverAnchorId = null;
    this.render();
  }

  beginAnchorDrag(item, side, event) {
    const rule = this.anchorRule(item, side);
    if (rule?.link !== true) return;
    event.stopPropagation();

    // Pointer-down alone is still a click candidate. Do not mutate/render here:
    // replacing the anchor DOM between the two clicks would turn an anchor
    // double-click into a canvas double-click.
    this.anchorDrag = {
      source_ref: item.id,
      source_side: side,
      start_client_x: event.clientX,
      start_client_y: event.clientY,
      client_x: event.clientX,
      client_y: event.clientY,
      started: false,
      pointer: this.clientToWorld(event.clientX, event.clientY),
      target: null,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  updateAnchorDrag(event) {
    const drag = this.anchorDrag;
    if (!drag) return;

    if (!drag.started) {
      const dx = event.clientX - drag.start_client_x;
      const dy = event.clientY - drag.start_client_y;
      if (Math.hypot(dx, dy) < 4) return;

      drag.started = true;
      this.closePalette();
      this.selected = new Set([drag.source_ref]);
    }

    drag.client_x = event.clientX;
    drag.client_y = event.clientY;
    drag.pointer = this.clientToWorld(event.clientX, event.clientY);
    const source = SsvgModel.index(this.document).get(drag.source_ref)?.record;
    const rule = source ? this.anchorRule(source, drag.source_side) : null;
    const acquired = this.acquireAnchor(event.clientX, event.clientY, {
      forLink: true,
      sourceRef: drag.source_ref,
      targeting: rule?.targeting,
    });
    drag.target = acquired?.candidate ?? null;
    this.hoverAnchorId = drag.target?.id ?? null;
    this.render();
  }

  finishAnchorDrag() {
    const drag = this.anchorDrag;
    if (!drag) return;

    // A click (or either half of a double-click) is not a drag.
    if (!drag.started) {
      this.anchorDrag = null;
      return;
    }

    const source = SsvgModel.index(this.document).get(drag.source_ref)?.record;
    const rule = source ? this.anchorRule(source, drag.source_side) : null;

    if (drag.target) {
      const target = SsvgModel.index(this.document).get(drag.target.item_ref)?.record;
      if (source && target && rule?.link === true) {
        SsvgModel.addLink(this.document, {
          projection_ref: source.projection_ref,
          source_ref: source.id,
          target_ref: target.id,
          link_type: rule.link_type ?? 'relation',
        });
        this.setStatus('link created');
      }
    } else if (source && rule?.drag_empty_create) {
      const types = Array.isArray(rule.drag_empty_create)
        ? rule.drag_empty_create
        : [rule.drag_empty_create];
      const drop = { x: drag.pointer.x, y: drag.pointer.y };
      const create = childType => {
        this.createChildAt(
          source,
          childType,
          drop.x,
          drop.y,
          rule.link_type ?? 'relation',
        );
        this.render();
      };

      if (types.length === 1) {
        create(types[0]);
      } else {
        this.showPalette(
          drag.client_x,
          drag.client_y,
          rule.drag_empty_title ?? 'Add',
          types.map(type => ({ id: type, label: type })),
          choice => create(choice.id),
        );
      }
    }
    this.anchorDrag = null;
    this.hoverAnchorId = null;
    this.render();
  }

  updatePassiveAnchorHover(event) {
    if (this.drag || this.reorderDrag || this.panDrag || this.anchorDrag) return;
    const acquired = this.acquireAnchor(event.clientX, event.clientY);
    const next = acquired?.candidate?.id ?? null;
    if (next === this.hoverAnchorId) return;
    this.hoverAnchorId = next;
    this.render();
  }

  bindCanvas() {
    this.canvas.addEventListener('dblclick', event => {
      // Projection creation belongs only to empty canvas. ITEM and anchor
      // double-clicks own their own context and must never fall through here.
      if (event.target !== this.canvas) return;
      event.preventDefault();
      const origin = this.clientToWorld(event.clientX, event.clientY);
      this.showPalette(
        event.clientX,
        event.clientY,
        'Projection',
        ProjectionRegistry.list().map(projection => ({ id: projection.id, label: projection.label })),
        choice => this.addProjection(choice.id, origin),
      );
    });

    this.canvas.addEventListener('wheel', event => {
      event.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      const before = this.clientToWorld(event.clientX, event.clientY);
      const factor = Math.exp(-event.deltaY * 0.0012);
      this.view.zoom = Math.max(0.2, Math.min(4, this.view.zoom * factor));
      const afterScreenX = before.x * this.view.zoom + this.view.x;
      const afterScreenY = before.y * this.view.zoom + this.view.y;
      this.view.x += event.clientX - rect.left - afterScreenX;
      this.view.y += event.clientY - rect.top - afterScreenY;
      this.render();
    }, { passive: false });

    this.canvas.addEventListener('pointerdown', event => {
      if (event.target.closest?.('.ssvg-item') || event.target.closest?.('.ssvg-anchor')) return;
      this.closePalette();
      this.panDrag = { x: event.clientX, y: event.clientY, startX: this.view.x, startY: this.view.y };
      this.canvas.setPointerCapture(event.pointerId);
      if (!event.ctrlKey && !event.shiftKey) this.selected.clear();
      this.hoverAnchorId = null;
      this.render();
    });

    this.canvas.addEventListener('pointermove', event => {
      if (this.anchorDrag) {
        this.updateAnchorDrag(event);
      } else if (this.reorderDrag) {
        this.updateReorderDrag(event);
      } else if (this.drag) {
        if (!this.drag.started) {
          const dx = event.clientX - this.drag.start_client_x;
          const dy = event.clientY - this.drag.start_client_y;
          if (Math.hypot(dx, dy) < 4) return;
          this.drag.started = true;
          this.closePalette();
          this.selected = new Set([this.drag.ref]);
        }
        const point = this.clientToWorld(event.clientX, event.clientY);
        SsvgModel.moveItem(this.document, this.drag.ref, point.x - this.drag.dx, point.y - this.drag.dy);
        this.render();
      } else if (this.panDrag) {
        this.view.x = this.panDrag.startX + event.clientX - this.panDrag.x;
        this.view.y = this.panDrag.startY + event.clientY - this.panDrag.y;
        this.render();
      } else {
        this.updatePassiveAnchorHover(event);
      }
    });

    const end = () => {
      if (this.anchorDrag) this.finishAnchorDrag();
      this.drag = null;
      this.reorderDrag = null;
      this.panDrag = null;
    };
    this.canvas.addEventListener('pointerup', end);
    this.canvas.addEventListener('pointercancel', end);
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.anchorDrag) {
        this.hoverAnchorId = null;
        this.render();
      }
    });

    this.canvas.addEventListener('keydown', event => {
      if (event.key === 'Delete' || event.key === 'Backspace') this.deleteSelected();
      if ((event.key === 'd' || event.key === 'D') && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        this.duplicateSelected();
      }
    });
  }

  clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.view.x) / this.view.zoom,
      y: (clientY - rect.top - this.view.y) / this.view.zoom,
    };
  }

  worldToClient(x, y) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + this.view.x + x * this.view.zoom,
      y: rect.top + this.view.y + y * this.view.zoom,
    };
  }

  renderLink(link, itemMap) {
    const source = itemMap.get(link.source_ref);
    const target = itemMap.get(link.target_ref);
    if (!source || !target) return null;
    const pair = SsvgAnchors.closestAnchorPair(source, target);
    return svg('path', {
      class: 'ssvg-link',
      d: this.linkPath(pair.source, pair.target),
      'data-link-ref': link.id,
    });
  }

  linkPath(source, target) {
    const [sx, sy] = source;
    const [tx, ty] = target;
    const bend = Math.max(40, Math.abs(tx - sx) * 0.45);
    const sign = Math.sign(tx - sx || 1);
    return `M ${sx} ${sy} C ${sx + sign * bend} ${sy}, ${tx - sign * bend} ${ty}, ${tx} ${ty}`;
  }

  renderAnchor(group, item, side) {
    const id = `${item.id}:${side}`;
    const hovered = this.hoverAnchorId === id;

    const [x, y] = SsvgAnchors.anchorPoint({ ...item, x: 0, y: 0 }, side);
    const anchor = svg('g', {
      class: `ssvg-anchor${hovered ? ' hovered' : ''}`,
      'data-anchor-id': id,
      'data-item-ref': item.id,
      'data-side': side,
    });

    // Keep the visual node small, but give it a larger stable interaction target.
    // This makes double-click ADD reliable without changing drag snap sensitivity.
    anchor.append(
      svg('circle', { class: 'ssvg-anchor-hit', cx: x, cy: y, r: 10 }),
      svg('circle', { class: 'ssvg-anchor-dot', cx: x, cy: y, r: 4 }),
    );

    anchor.addEventListener('dblclick', event => {
      event.preventDefault();
      event.stopPropagation();
      this.addFromAnchor(item, side, event.clientX, event.clientY);
    });
    anchor.addEventListener('pointerdown', event => this.beginAnchorDrag(item, side, event));
    group.append(anchor);
  }

  renderOperationControls(group, item) {
    const operations = this.itemOperations(item);
    for (const [operationId, operation] of Object.entries(operations)) {
      const control = operation?.control;
      if (!control) continue;

      let cx = item.w / 2 - 15;
      let cy = item.h / 2 - 12;
      if (control.position === 'top-right') cy = -item.h / 2 + 12;
      if (control.position === 'bottom-left') cx = -item.w / 2 + 15;
      if (control.position === 'top-left') {
        cx = -item.w / 2 + 15;
        cy = -item.h / 2 + 12;
      }

      const op = svg('g', {
        class: 'ssvg-operation-control',
        'data-operation': operationId,
        'data-item-ref': item.id,
        transform: `translate(${cx} ${cy})`,
      });
      op.append(
        svg('rect', { class: 'ssvg-operation-control-bg', x: -12, y: -9, width: 24, height: 18, rx: 7, ry: 7 }),
      );
      const label = svg('text', { class: 'ssvg-operation-control-label', x: 0, y: 1 });
      label.textContent = control.label ?? operationId;
      op.append(label);
      op.addEventListener('pointerdown', event => {
        event.preventDefault();
        event.stopPropagation();
      });
      op.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        this.executeItemOperation(item, operationId);
      });
      group.append(op);
    }
  }

  renderItem(item) {
    const group = svg('g', {
      class: `ssvg-item${this.selected.has(item.id) ? ' selected' : ''}`,
      'data-item-ref': item.id,
      'data-type': item.item_type,
      transform: `translate(${item.x} ${item.y})`,
    });

    let shape;
    if (item.item_type === 'decision' || item.item_type === 'milestone') {
      shape = svg('polygon', { points: `0,${-item.h/2} ${item.w/2},0 0,${item.h/2} ${-item.w/2},0` });
    } else if (item.item_type === 'terminal') {
      shape = svg('rect', { x: -item.w/2, y: -item.h/2, width: item.w, height: item.h, rx: item.h/2, ry: item.h/2 });
    } else {
      shape = svg('rect', { x: -item.w/2, y: -item.h/2, width: item.w, height: item.h, rx: 7, ry: 7 });
    }
    group.append(shape);

    const definition = this.itemDefinition(item);
    const labelY = definition?.label_position === 'header'
      ? -item.h / 2 + 18
      : 3;
    const label = svg('text', {
      class: `ssvg-label${definition?.label_position === 'header' ? ' ssvg-label-header' : ''}`,
      x: 0,
      y: labelY,
      'data-label-ref': item.id,
    });
    label.textContent = item.label;
    group.append(label);

    const addControl = this.addControl(item);
    if (addControl?.position === 'bottom-right') {
      const cx = item.w / 2 - 10;
      const cy = item.h / 2 - 10;
      const plus = svg('g', {
        class: 'ssvg-add-control',
        'data-item-ref': item.id,
        transform: `translate(${cx} ${cy})`,
      });
      plus.append(
        svg('circle', { class: 'ssvg-add-control-bg', cx: 0, cy: 0, r: 9 }),
        svg('path', { class: 'ssvg-add-control-mark', d: 'M -4 0 H 4 M 0 -4 V 4' }),
      );
      plus.addEventListener('pointerdown', event => {
        event.preventDefault();
        event.stopPropagation();
      });
      plus.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        this.createChildFromControl(item, addControl, event.clientX, event.clientY);
      });
      group.append(plus);
    }

    this.renderOperationControls(group, item);

    for (const side of item.anchors ?? []) this.renderAnchor(group, item, side);

    if (this.reorderOnlyParent(item)) {
      const handle = svg('g', { class: 'ssvg-reorder-handle', 'data-item-ref': item.id });
      const handleWidth = 14;
      handle.append(svg('rect', {
        x: -item.w / 2,
        y: -item.h / 2,
        width: handleWidth,
        height: item.h,
        rx: 4,
        ry: 4,
      }));
      for (const offset of [-3, 0, 3]) {
        handle.append(svg('circle', {
          cx: -item.w / 2 + handleWidth / 2,
          cy: offset,
          r: 1,
        }));
      }
      handle.addEventListener('pointerdown', event => this.beginReorderDrag(item, event));
      group.append(handle);
    }

    group.addEventListener('click', event => {
      event.stopPropagation();
      if (event.ctrlKey || event.shiftKey) {
        if (this.selected.has(item.id)) this.selected.delete(item.id);
        else this.selected.add(item.id);
      } else {
        this.selected = new Set([item.id]);
      }
      // Do not rebuild SVG between click #1 and click #2: the same ITEM DOM
      // node must survive so the browser can deliver dblclick to ITEM edit.
      this.refreshSelectionVisual();
    });

    group.addEventListener('dblclick', event => {
      if (event.target.closest?.('.ssvg-anchor') || event.target.closest?.('.ssvg-add-control') || event.target.closest?.('.ssvg-operation-control')) return;
      event.preventDefault();
      event.stopPropagation();

      // Container-like items bind edit intent to their visible header label.
      // Ordinary nodes keep whole-body double-click edit.
      const definition = this.itemDefinition(item);
      if (definition?.label_position === 'header' && !event.target.closest?.('.ssvg-label')) return;

      this.selected = new Set([item.id]);
      this.refreshSelectionVisual();
      this.editSelected();
    });

    group.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest?.('.ssvg-anchor') || event.target.closest?.('.ssvg-reorder-handle') || event.target.closest?.('.ssvg-add-control') || event.target.closest?.('.ssvg-operation-control')) return;
      event.stopPropagation();

      if (this.reorderOnlyParent(item)) {
        // Table/list-contained children with movement=reorder_only may only REORDER within their parent.
        return;
      }

      const point = this.clientToWorld(event.clientX, event.clientY);
      this.drag = {
        ref: item.id,
        dx: point.x - item.x,
        dy: point.y - item.y,
        start_client_x: event.clientX,
        start_client_y: event.clientY,
        started: false,
      };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    });

    return group;
  }

  renderAnchorPreview(itemMap) {
    if (!this.anchorDrag) return null;
    const sourceItem = itemMap.get(this.anchorDrag.source_ref);
    if (!sourceItem) return null;
    const source = SsvgAnchors.anchorPoint(sourceItem, this.anchorDrag.source_side);
    const target = this.anchorDrag.target
      ? [this.anchorDrag.target.world_x, this.anchorDrag.target.world_y]
      : [this.anchorDrag.pointer.x, this.anchorDrag.pointer.y];
    return svg('path', { class: 'ssvg-link ssvg-link-preview', d: this.linkPath(source, target) });
  }

  render() {
    this.layoutAllOrderedChildren();
    this.world.setAttribute('transform', `translate(${this.view.x} ${this.view.y}) scale(${this.view.zoom})`);
    this.world.replaceChildren();

    for (const projection of this.document.projections) {
      const bounds = projectionBounds(this.document, projection.id);
      if (bounds.w) this.world.append(svg('rect', { class: 'ssvg-frame', ...bounds, rx: 12, ry: 12 }));
    }

    const itemMap = new Map(this.document.items.map(item => [item.id, item]));
    const containers = new Set(['matrix', 'table', 'lane', 'row']);
    for (const item of this.document.items.filter(item => containers.has(item.item_type))) this.world.append(this.renderItem(item));
    for (const item of this.document.items.filter(item => !containers.has(item.item_type))) this.world.append(this.renderItem(item));

    // Links are the top render layer so no ITEM can occlude relation geometry.
    for (const link of this.document.links) {
      const rendered = this.renderLink(link, itemMap);
      if (rendered) this.world.append(rendered);
    }

    const preview = this.renderAnchorPreview(itemMap);
    if (preview) this.world.append(preview);
  }

  snapshot() {
    return structuredClone(this.document);
  }
}

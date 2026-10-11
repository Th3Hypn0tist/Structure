import { SsvgModel } from './core/model.js';
import { SsvgAnchors } from './core/anchors.js';
import { ProjectionRegistry } from './projections/index.js';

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

function projectionOffset(index) {
  const column = index % 2;
  const row = Math.floor(index / 2);
  return [300 + column * 720, 260 + row * 460];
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

export class SsvgEditor {
  constructor(root) {
    this.root = root;
    this.document = SsvgModel.createDocument();
    this.selected = new Set();
    this.linkSource = null;
    this.linkMode = false;
    this.drag = null;
    this.panDrag = null;
    this.view = { x: 0, y: 0, zoom: 1 };
    this.projectionSequence = 0;
    this.buildUi();
    this.addProjection('mindmap');
  }

  buildUi() {
    this.root.className = 'ssvg-surface';

    this.toolbar = document.createElement('div');
    this.toolbar.className = 'ssvg-toolbar';
    this.toolbar.append(Object.assign(document.createElement('strong'), { textContent: 'Structure · SSVG' }));

    this.projectionSelect = document.createElement('select');
    for (const projection of ProjectionRegistry.list()) {
      const option = document.createElement('option');
      option.value = projection.id;
      option.textContent = projection.label;
      this.projectionSelect.append(option);
    }
    this.toolbar.append(this.projectionSelect);
    this.toolbar.append(
      button('+ Projection', () => this.addProjection(this.projectionSelect.value)),
      button('+ Child', () => this.addChild()),
      button('Edit', () => this.editSelected()),
      button('Duplicate', () => this.duplicateSelected()),
      button('Delete', () => this.deleteSelected()),
    );
    this.linkButton = button('Link', () => this.toggleLinkMode());
    this.toolbar.append(this.linkButton);
    const spacer = document.createElement('span');
    spacer.className = 'spacer';
    this.toolbar.append(spacer);
    this.toolbar.append(button('Clear', () => this.reset()));
    const hint = document.createElement('span');
    hint.className = 'muted';
    hint.textContent = 'drag item · dblclick edit · drag background pan · wheel zoom';
    this.toolbar.append(hint);

    this.canvas = svg('svg', { class: 'ssvg-canvas', tabindex: '0' });
    this.world = svg('g');
    this.canvas.append(this.world);
    this.status = document.createElement('div');
    this.status.className = 'ssvg-status';

    this.root.replaceChildren(this.canvas, this.toolbar, this.status);
    this.bindCanvas();
    this.setStatus('2D SSVG surface');
  }

  setStatus(text) {
    this.status.textContent = text;
  }

  addProjection(type) {
    const descriptor = ProjectionRegistry.get(type);
    const id = `projection_${String(++this.projectionSequence).padStart(3, '0')}`;
    const origin = projectionOffset(this.document.projections.length);
    const frame = SsvgModel.addFrame(this.document, { id: `${id}_frame`, split: null, gap: 12, padding: 20 });
    const group = SsvgModel.addGroup(this.document, { id: `${id}_group`, parent_ref: frame.id, label: descriptor.label });
    frame.children.push(group.id);
    const projection = { id, type, frame_ref: frame.id, group_ref: group.id, origin };
    this.document.projections.push(projection);
    const rootRef = descriptor.seed(this.document, projection);
    this.selected = new Set(rootRef ? [rootRef] : []);
    this.render();
    this.setStatus(`added ${descriptor.label}`);
    return projection;
  }

  reset() {
    this.document = SsvgModel.createDocument();
    this.selected.clear();
    this.linkSource = null;
    this.linkMode = false;
    this.projectionSequence = 0;
    this.view = { x: 0, y: 0, zoom: 1 };
    this.addProjection('mindmap');
  }

  selectedItem() {
    if (this.selected.size !== 1) return null;
    const ref = [...this.selected][0];
    const found = SsvgModel.index(this.document).get(ref);
    return found?.kind === 'item' ? found.record : null;
  }

  addChild() {
    const parent = this.selectedItem();
    if (!parent) return this.setStatus('select one ITEM first');
    const projection = this.document.projections.find(item => item.id === parent.projection_ref);
    if (!projection) return this.setStatus('projection not found');
    const grammar = ProjectionRegistry.get(projection.type);
    const childType = grammar.defaultChildType?.(parent.item_type) ?? null;
    if (!childType) return this.setStatus(`${parent.item_type} does not accept child ITEMs`);
    const def = grammar.item_types[childType];
    const child = SsvgModel.addItem(this.document, {
      projection_ref: projection.id,
      parent_ref: parent.id,
      item_type: childType,
      label: childType,
      anchors: def?.anchors,
      x: parent.x + 190,
      y: parent.y + Math.max(90, parent.h + 32),
    });
    SsvgModel.addLink(this.document, {
      projection_ref: projection.id,
      source_ref: parent.id,
      target_ref: child.id,
      link_type: projection.type === 'mindmap' ? 'branch' : 'relation',
    });
    this.selected = new Set([child.id]);
    this.render();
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
    this.render();
  }

  toggleLinkMode() {
    this.linkMode = !this.linkMode;
    this.linkSource = null;
    this.linkButton.classList.toggle('active', this.linkMode);
    this.setStatus(this.linkMode ? 'LINK: select source ITEM, then target ITEM' : 'link mode off');
  }

  handleItemClick(ref, event) {
    event.stopPropagation();
    if (this.linkMode) {
      if (!this.linkSource) {
        this.linkSource = ref;
        this.selected = new Set([ref]);
        this.setStatus('LINK: select target ITEM');
      } else if (this.linkSource !== ref) {
        const source = SsvgModel.index(this.document).get(this.linkSource)?.record;
        const target = SsvgModel.index(this.document).get(ref)?.record;
        SsvgModel.addLink(this.document, {
          projection_ref: source?.projection_ref ?? null,
          source_ref: this.linkSource,
          target_ref: ref,
          link_type: 'relation',
        });
        this.linkSource = null;
        this.linkMode = false;
        this.linkButton.classList.remove('active');
        this.selected = new Set([ref]);
        this.setStatus('link created');
      }
      this.render();
      return;
    }
    if (event.ctrlKey || event.shiftKey) {
      if (this.selected.has(ref)) this.selected.delete(ref);
      else this.selected.add(ref);
    } else this.selected = new Set([ref]);
    this.render();
  }

  bindCanvas() {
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
      if (event.target.closest?.('.ssvg-item')) return;
      this.panDrag = { x: event.clientX, y: event.clientY, startX: this.view.x, startY: this.view.y };
      this.canvas.setPointerCapture(event.pointerId);
      if (!event.ctrlKey && !event.shiftKey) this.selected.clear();
      this.render();
    });
    this.canvas.addEventListener('pointermove', event => {
      if (this.drag) {
        const point = this.clientToWorld(event.clientX, event.clientY);
        SsvgModel.moveItem(this.document, this.drag.ref, point.x - this.drag.dx, point.y - this.drag.dy);
        this.render();
      } else if (this.panDrag) {
        this.view.x = this.panDrag.startX + event.clientX - this.panDrag.x;
        this.view.y = this.panDrag.startY + event.clientY - this.panDrag.y;
        this.render();
      }
    });
    const end = () => { this.drag = null; this.panDrag = null; };
    this.canvas.addEventListener('pointerup', end);
    this.canvas.addEventListener('pointercancel', end);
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

  renderLink(link, itemMap) {
    const source = itemMap.get(link.source_ref);
    const target = itemMap.get(link.target_ref);
    if (!source || !target) return null;
    const pair = SsvgAnchors.closestAnchorPair(source, target);
    const [sx, sy] = pair.source;
    const [tx, ty] = pair.target;
    const bend = Math.max(40, Math.abs(tx - sx) * 0.45);
    const path = svg('path', {
      class: 'ssvg-link',
      d: `M ${sx} ${sy} C ${sx + Math.sign(tx - sx || 1) * bend} ${sy}, ${tx - Math.sign(tx - sx || 1) * bend} ${ty}, ${tx} ${ty}`,
      'data-link-ref': link.id,
    });
    const group = svg('g');
    group.append(path);
    if (link.label) {
      const text = svg('text', { class: 'ssvg-link-label', x: (sx + tx) / 2, y: (sy + ty) / 2 - 6 });
      text.textContent = link.label;
      group.append(text);
    }
    return group;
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

    const type = svg('text', { class: 'ssvg-type', x: 0, y: -Math.max(10, item.h/2 - 12) });
    type.textContent = item.item_type;
    const label = svg('text', { class: 'ssvg-label', x: 0, y: 3 });
    label.textContent = item.label;
    group.append(type, label);

    if (this.selected.has(item.id)) {
      for (const side of item.anchors ?? []) {
        const [x, y] = SsvgAnchors.anchorPoint({ ...item, x: 0, y: 0 }, side);
        group.append(svg('circle', { class: 'ssvg-anchor', cx: x, cy: y, r: 4 }));
      }
    }

    group.addEventListener('click', event => this.handleItemClick(item.id, event));
    group.addEventListener('dblclick', event => {
      event.stopPropagation();
      this.selected = new Set([item.id]);
      this.editSelected();
    });
    group.addEventListener('pointerdown', event => {
      if (event.button !== 0 || this.linkMode) return;
      event.stopPropagation();
      const point = this.clientToWorld(event.clientX, event.clientY);
      this.drag = { ref: item.id, dx: point.x - item.x, dy: point.y - item.y };
      this.canvas.setPointerCapture(event.pointerId);
      if (!this.selected.has(item.id)) this.selected = new Set([item.id]);
      this.render();
    });
    return group;
  }

  render() {
    this.world.setAttribute('transform', `translate(${this.view.x} ${this.view.y}) scale(${this.view.zoom})`);
    this.world.replaceChildren();

    for (const projection of this.document.projections) {
      const bounds = projectionBounds(this.document, projection.id);
      if (bounds.w) this.world.append(svg('rect', { class: 'ssvg-frame', ...bounds, rx: 12, ry: 12 }));
    }

    const itemMap = new Map(this.document.items.map(item => [item.id, item]));
    for (const link of this.document.links) {
      const rendered = this.renderLink(link, itemMap);
      if (rendered) this.world.append(rendered);
    }

    const containers = new Set(['matrix', 'table', 'lane', 'row']);
    for (const item of this.document.items.filter(item => containers.has(item.item_type))) this.world.append(this.renderItem(item));
    for (const item of this.document.items.filter(item => !containers.has(item.item_type))) this.world.append(this.renderItem(item));
  }

  snapshot() {
    return structuredClone(this.document);
  }
}

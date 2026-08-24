// Minimal DOM primitives. Structure/domain semantics and visual styling live elsewhere.
(() => {
  function h(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value == null) continue;
      if (key === 'className') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key === 'dataset') Object.assign(node.dataset, value);
      else if (key in node) node[key] = value;
      else node.setAttribute(key, value);
    }
    node.append(...[].concat(children).filter(child => child != null));
    return node;
  }

  const button = (text, props = {}) => h('button', { type: 'button', ...props, text, dataset: { ui: 'button', ...(props.dataset ?? {}) } });
  const input = (props = {}) => h('input', { ...props, dataset: { ui: 'input', ...(props.dataset ?? {}) } });
  const select = (props = {}) => h('select', { ...props, dataset: { ui: 'select', ...(props.dataset ?? {}) } });
  const textarea = (props = {}) => h('textarea', { ...props, dataset: { ui: 'textarea', ...(props.dataset ?? {}) } });
  const field = (text, control, props = {}) => h('label', { ...props, dataset: { ui: 'field', ...(props.dataset ?? {}) } }, [document.createTextNode(text), control]);
  const row = (children, props = {}) => h('div', { ...props, dataset: { ui: 'row', ...(props.dataset ?? {}) } }, children);
  const stack = (children, props = {}) => h('div', { ...props, dataset: { ui: 'stack', ...(props.dataset ?? {}) } }, children);
  function dialog({ id, title, children = [], dataset = {} }) {
    const card = h('div', { dataset: { ui: 'dialog-card' } }, [h('h3', { text: title }), ...children]);
    return h('div', { id, hidden: true, dataset: { ui: 'dialog', ...dataset } }, [card]);
  }
  const mount = (parent, node) => (parent.appendChild(node), node);

  window.StructureDOM = Object.freeze({ h, button, input, select, textarea, field, row, stack, dialog, mount });
})();

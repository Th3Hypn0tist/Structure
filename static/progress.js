// Reusable Structure task/progress overlay. Runtime chrome only.
(() => {
  let root = null, title = null, detail = null, bar = null, percent = null;
  let active = false, hideTimer = 0;

  function ensureUi() {
    if (root) return root;
    const ui = window.SDOM;
    title = ui.h('div', { className: 'structure-progress-title' });
    detail = ui.h('div', { className: 'structure-progress-detail' });
    bar = ui.h('progress', { max: 1 });
    percent = ui.h('span', { className: 'structure-progress-percent' });
    root = ui.h('div', { id: 'structureProgress', hidden: true, attrs: { role: 'status', 'aria-live': 'polite' } }, [title, detail, ui.h('div', { className: 'structure-progress-row' }, [bar, percent])]);
    ui.mount(document.body, root);
    return root;
  }
  function clamp(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : null;
  }
  function begin(label = 'Working…', options = {}) {
    ensureUi(); clearTimeout(hideTimer); hideTimer = 0; active = true; root.hidden = false;
    title.textContent = String(label); detail.textContent = String(options.detail ?? '');
    if (options.indeterminate || options.value === undefined) { bar.removeAttribute('value'); percent.textContent = ''; }
    else { const value = clamp(options.value) ?? 0; bar.value = value; percent.textContent = `${Math.round(value * 100)}%`; }
    return snapshot();
  }
  function update(value, message = null) {
    ensureUi(); if (!active) begin('Working…', { value: 0 });
    const normalized = clamp(value);
    if (normalized === null) { bar.removeAttribute('value'); percent.textContent = ''; }
    else { bar.value = normalized; percent.textContent = `${Math.round(normalized * 100)}%`; }
    if (message !== null) detail.textContent = String(message);
    return snapshot();
  }
  function indeterminate(message = null) {
    ensureUi(); if (!active) begin('Working…', { indeterminate: true });
    bar.removeAttribute('value'); percent.textContent = '';
    if (message !== null) detail.textContent = String(message);
    return snapshot();
  }
  function finish(message = 'Ready', delayMs = 260) {
    ensureUi(); active = false; bar.value = 1; percent.textContent = '100%';
    if (message) detail.textContent = String(message);
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { root.hidden = true; hideTimer = 0; }, Math.max(0, Number(delayMs) || 0));
  }
  function fail(error) {
    ensureUi(); active = false; bar.removeAttribute('value'); percent.textContent = '';
    title.textContent = 'Operation failed'; detail.textContent = error instanceof Error ? error.message : String(error);
    clearTimeout(hideTimer); hideTimer = setTimeout(() => { root.hidden = true; hideTimer = 0; }, 2200);
  }
  const paint = () => new Promise(resolve => requestAnimationFrame(resolve));
  const snapshot = () => Object.freeze({ active, title: title?.textContent ?? '', detail: detail?.textContent ?? '', value: bar?.hasAttribute('value') ? Number(bar.value) : null });
  window.StructureProgress = Object.freeze({ begin, update, indeterminate, finish, fail, paint, snapshot });
})();

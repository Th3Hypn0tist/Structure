// Host-neutral contextual menu/editor element.
//
// One element, many contexts. The host provides only a declarative context:
// title + choices OR title + fields + submit callback. The element owns DOM,
// focus, cancel/apply actions and visual presentation.
//
// No Structure/CW/Projection semantics belong here.

const TAG = 'webgui-context-menu';

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeField(field = {}) {
  return {
    id: String(field.id ?? ''),
    label: String(field.label ?? field.id ?? ''),
    type: field.type ?? 'text',
    value: field.value ?? '',
    options: asArray(field.options),
    min: field.min,
    max: field.max,
    step: field.step,
    rows: field.rows,
    disabled: field.disabled === true,
    enabledWhen: typeof field.enabledWhen === 'function' ? field.enabledWhen : null,
  };
}

class WebGuiContextMenuElement extends HTMLElement {
  constructor() {
    super();
    this.context = null;
    this.controls = new Map();

    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host{position:fixed;inset:0;z-index:100;display:none;pointer-events:none;font:13px/1.35 system-ui,sans-serif;color:#eaf0f7}
        :host([open]){display:block}
        .overlay{position:absolute;inset:0;background:#0008;pointer-events:auto}
        .panel{position:fixed;box-sizing:border-box;min-width:320px;max-width:min(460px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;padding:16px;background:#0d1420;border:1px solid #33425c;border-radius:8px;box-shadow:0 18px 60px #000b;pointer-events:auto}
        .panel.center{left:50%;top:50%;transform:translate(-50%,-50%)}
        h3{margin:0 0 12px;font-size:14px;color:#eaf0f7}
        .fields{display:grid;gap:10px}
        label{display:grid;grid-template-columns:120px minmax(0,1fr);gap:10px;align-items:center}
        label>span{color:#93a4ba}
        input,select,textarea{box-sizing:border-box;width:100%;font:inherit;color:#eef2f7;background:#111a27;border:1px solid #33425c;border-radius:5px;padding:6px 8px}
        textarea{min-height:72px;resize:vertical}
        input:disabled,select:disabled,textarea:disabled{opacity:.4}
        .actions{display:flex;justify-content:flex-end;gap:7px;margin-top:14px}
        button{font:inherit;color:#eef2f7;background:#1b2638;border:1px solid #33425c;border-radius:5px;padding:6px 10px;cursor:pointer}
        button:hover{background:#26354d}
        .choices{display:grid;gap:4px;min-width:170px}
        .choice{text-align:left;width:100%}
        .choice-detail{display:block;margin-top:2px;color:#8190a4;font-size:11px}
        .choice-panel{min-width:180px;padding:7px}
        .choice-panel h3{padding:3px 5px;margin:0 0 4px;color:#71839b;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.08em}
      </style>
      <div class="overlay" part="overlay"></div>
      <section class="panel center" part="panel" role="dialog" aria-modal="true">
        <h3></h3>
        <div class="body"></div>
      </section>
    `;

    this.overlay = root.querySelector('.overlay');
    this.panel = root.querySelector('.panel');
    this.heading = root.querySelector('h3');
    this.body = root.querySelector('.body');

    this.overlay.addEventListener('pointerdown', event => {
      event.preventDefault();
      this.close('cancel');
    });

    this.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.close('cancel');
      }
    });
  }

  connectedCallback() {
    if (!this.hasAttribute('tabindex')) this.tabIndex = -1;
  }

  values() {
    const result = {};
    for (const [id, control] of this.controls) {
      if (control.type === 'number') {
        result[id] = control.value === '' ? null : Number(control.value);
      } else if (control.type === 'checkbox') {
        result[id] = control.checked;
      } else {
        result[id] = control.value;
      }
    }
    return result;
  }

  syncEnabled() {
    const values = this.values();
    for (const field of this.context?.fields ?? []) {
      const control = this.controls.get(field.id);
      if (!control) continue;
      control.disabled = field.enabledWhen
        ? !field.enabledWhen(values, this.context)
        : field.disabled === true;
    }
  }

  makeControl(field) {
    let control;
    if (field.type === 'select') {
      control = document.createElement('select');
      for (const option of field.options) {
        const node = document.createElement('option');
        const value = typeof option === 'object' ? option.value : option;
        const label = typeof option === 'object' ? option.label : option;
        node.value = String(value);
        node.textContent = String(label);
        node.selected = String(value) === String(field.value);
        control.append(node);
      }
    } else if (field.type === 'textarea') {
      control = document.createElement('textarea');
      if (field.rows != null) control.rows = Number(field.rows);
      control.value = String(field.value ?? '');
    } else {
      control = document.createElement('input');
      control.type = field.type;
      if (field.min != null) control.min = String(field.min);
      if (field.max != null) control.max = String(field.max);
      if (field.step != null) control.step = String(field.step);
      if (field.type === 'checkbox') control.checked = field.value === true;
      else control.value = String(field.value ?? '');
    }
    control.name = field.id;
    control.dataset.contextField = field.id;
    control.addEventListener('input', () => this.syncEnabled());
    control.addEventListener('change', () => this.syncEnabled());
    this.controls.set(field.id, control);
    return control;
  }

  renderChoices(context) {
    this.panel.className = 'panel choice-panel';
    if (context.position) {
      this.panel.style.left = `${Number(context.position.x ?? 0) + 8}px`;
      this.panel.style.top = `${Number(context.position.y ?? 0) + 8}px`;
      this.panel.style.transform = 'none';
    } else {
      this.panel.classList.add('center');
      this.panel.style.left = '';
      this.panel.style.top = '';
      this.panel.style.transform = '';
    }

    const choices = document.createElement('div');
    choices.className = 'choices';
    for (const choice of asArray(context.choices)) {
      const entry = document.createElement('button');
      entry.type = 'button';
      entry.className = 'choice';
      entry.dataset.choiceId = String(choice.id ?? '');
      entry.textContent = String(choice.label ?? choice.id ?? '');
      if (choice.detail) {
        const detail = document.createElement('span');
        detail.className = 'choice-detail';
        detail.textContent = String(choice.detail);
        entry.append(detail);
      }
      entry.addEventListener('click', () => {
        context.onChoose?.(choice, context);
        this.close('choose');
      });
      choices.append(entry);
    }
    this.body.replaceChildren(choices);
  }

  renderForm(context) {
    this.panel.className = 'panel center';
    this.panel.style.left = '';
    this.panel.style.top = '';
    this.panel.style.transform = '';
    this.controls.clear();

    const form = document.createElement('form');
    const fields = document.createElement('div');
    fields.className = 'fields';

    for (const field of context.fields) {
      const label = document.createElement('label');
      const caption = document.createElement('span');
      caption.textContent = field.label;
      label.append(caption, this.makeControl(field));
      fields.append(label);
    }

    const actions = document.createElement('div');
    actions.className = 'actions';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = context.cancelLabel ?? 'Cancel';
    cancel.addEventListener('click', () => this.close('cancel'));

    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.textContent = context.submitLabel ?? 'Apply';
    actions.append(cancel, submit);

    form.append(fields, actions);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = this.values();
      const result = context.onSubmit?.(values, context);
      if (result === false) return;
      this.close('submit');
    });

    this.body.replaceChildren(form);
    this.syncEnabled();
  }

  open(rawContext = {}) {
    const context = {
      id: rawContext.id ?? null,
      kind: rawContext.kind ?? 'form',
      title: rawContext.title ?? '',
      position: rawContext.position ?? null,
      choices: asArray(rawContext.choices),
      fields: asArray(rawContext.fields).map(normalizeField),
      submitLabel: rawContext.submitLabel,
      cancelLabel: rawContext.cancelLabel,
      onChoose: rawContext.onChoose,
      onSubmit: rawContext.onSubmit,
      onClose: rawContext.onClose,
      data: rawContext.data ?? null,
    };
    this.context = context;
    this.heading.textContent = context.title;

    if (context.kind === 'choices') this.renderChoices(context);
    else this.renderForm(context);

    this.setAttribute('open', '');
    queueMicrotask(() => {
      const first = this.shadowRoot.querySelector('input:not(:disabled),select:not(:disabled),textarea:not(:disabled),button');
      first?.focus();
    });
    return this;
  }

  close(reason = 'cancel') {
    if (!this.hasAttribute('open')) return;
    const context = this.context;
    this.removeAttribute('open');
    this.body.replaceChildren();
    this.controls.clear();
    this.context = null;
    context?.onClose?.(reason, context);
    this.dispatchEvent(new CustomEvent('contextclose', { detail: { reason } }));
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, WebGuiContextMenuElement);

export { WebGuiContextMenuElement };

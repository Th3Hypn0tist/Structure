// Shared editor forms/context-menu service.
//
// Owns generic form opening, choice menus and field-path/codec mechanics.
// Projection editors provide field definitions and submit semantics, but they
// do not implement their own form transport or codecs.

export class EditorForms {
  constructor(editor) {
    this.editor = editor;
  }

  open(context) {
    const editor = this.editor;
    if (!editor.contextMenu) throw new Error('editor context menu is not mounted');
    editor.palette = editor.contextMenu;
    editor.contextMenu.open({
      ...context,
      onClose: (reason, resolvedContext) => {
        editor.palette = null;
        context.onClose?.(reason, resolvedContext);
      },
    });
    return editor.contextMenu;
  }

  choices(clientX, clientY, title, choices, choose) {
    return this.open({
      id: 'choices',
      kind: 'choices',
      title,
      position: { x: clientX, y: clientY },
      choices,
      onChoose: choice => choose(choice),
    });
  }

  valueAt(record, path) {
    let value = record?.data ?? {};
    for (const part of String(path).split('.')) {
      if (value == null || typeof value !== 'object') return undefined;
      value = value[part];
    }
    return value;
  }

  setValueAt(record, path, value) {
    if (!record.data || typeof record.data !== 'object') record.data = {};
    const parts = String(path).split('.');
    let target = record.data;
    for (const part of parts.slice(0, -1)) {
      if (!target[part] || typeof target[part] !== 'object' || Array.isArray(target[part])) {
        target[part] = {};
      }
      target = target[part];
    }
    target[parts.at(-1)] = value;
  }

  fieldValue(record, field) {
    const value = this.valueAt(record, field.id);
    if (field.codec === 'number_list') {
      return Array.isArray(value) ? value.join(', ') : '';
    }
    return value ?? '';
  }

  decodeField(field, rawValue) {
    if (field.codec === 'number_list') {
      const values = String(rawValue ?? '')
        .split(',')
        .map(value => value.trim())
        .filter(Boolean)
        .map(Number);
      if (values.some(value => !Number.isFinite(value))) {
        throw new Error(`${field.label} requires comma-separated numbers`);
      }
      return values;
    }

    if (field.type === 'number') {
      const value = Number(rawValue);
      if (!Number.isFinite(value)) throw new Error(`${field.label} must be numeric`);
      if (field.min != null && value < Number(field.min)) {
        throw new Error(`${field.label} must be >= ${field.min}`);
      }
      if (field.max != null && value > Number(field.max)) {
        throw new Error(`${field.label} must be <= ${field.max}`);
      }
      return value;
    }

    if (field.type === 'checkbox') return rawValue === true;
    return rawValue;
  }
}

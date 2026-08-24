// Add Entity UI only. Data semantics and creation logic remain in app.js.
(() => {
  const ui = window.StructureDOM;
  if (!ui) throw new Error('StructureDOM must load before entity create dialog');

  const name = ui.input({ id: 'newEntityName', type: 'text', autocomplete: 'off' });
  const type = ui.select({ id: 'newEntityType' });
  const cancel = ui.button('Cancel', { id: 'cancelEntityCreate', dataset: { variant: 'secondary' } });
  const add = ui.button('Add', { id: 'createEntity', dataset: { variant: 'primary' } });
  const description = ui.textarea({ id: 'newEntityDescription', rows: 4 });

  const dialog = ui.dialog({
    id: 'entityCreatePopup',
    title: 'Add Entity',
    dataset: { dialog: 'entity-create' },
    children: [
      ui.field('Name', name),
      ui.field('Type', type),
      ui.row([cancel, add], { dataset: { role: 'actions' } }),
      ui.field('Description', description, { dataset: { role: 'description' } }),
    ],
  });

  ui.mount(document.body, dialog);
})();

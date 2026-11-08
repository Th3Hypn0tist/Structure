// A heading-list view over canonical #ABS MEMBERS; never writes model semantics.
// The host editor is an injected integration boundary, not a semantic store.
export class CwNavigationPanel {
  constructor(editor) {
    this.editor = editor;
    this.host = document.createElement('aside');
    this.host.className = 'ssvg-cw-navigation';
    this.host.hidden = true;
    this.navigation = null;
    this.active = null;
    this.host.addEventListener('click', event => this.onClick(event));
  }

  onClick(event) {
    if (event.target.closest('[data-cw-create-general]')) {
      this.editor.openCwGeneralForm();
      return;
    }
    const heading = event.target.closest('[data-cw-heading]');
    if (heading) {
      const ref = heading.dataset.cwHeading;
      if (ref && ref !== this.active?.ref) this.editor.showCwFocus(ref, 0);
      return;
    }
    const pageButton = event.target.closest('[data-cw-page]');
    if (pageButton && this.active) {
      const page = Number(pageButton.dataset.cwPage);
      if (Number.isSafeInteger(page)) this.editor.showCwFocus(this.active.ref, page);
    }
  }

  render(navigation, active) {
    this.navigation = navigation;
    this.active = active;
    this.host.hidden = !navigation || !navigation.absRefs.length;
    this.editor.root.classList.toggle('ssvg-has-cw-navigation', !this.host.hidden);
    if (this.host.hidden) {
      this.host.replaceChildren();
      return;
    }
    const title = document.createElement('h2');
    title.textContent = '#ABS';
    const create = document.createElement('button');
    create.type = 'button';
    create.dataset.cwCreateGeneral = '';
    create.className = 'ssvg-cw-create-general';
    create.textContent = '+ General';
    create.title = 'Create a canonical #ABS General node under the selected abstraction';
    const subtitle = document.createElement('p');
    subtitle.className = 'ssvg-cw-navigation-subtitle';
    subtitle.textContent = 'Canonical MEMBERS hierarchy';
    const tree = document.createElement('nav');
    tree.setAttribute('aria-label', 'CW abstraction hierarchy');
    const activeAncestors = new Set();
    const findActive = (ref, visited = new Set()) => {
      if (ref === active.ref) return true;
      if (visited.has(ref)) return false;
      visited.add(ref);
      return navigation.children(ref).some(child => findActive(child, new Set(visited)));
    };
    for (const ref of navigation.roots) if (findActive(ref)) activeAncestors.add(ref);

    const node = (ref, branch = new Set()) => {
      const entity = navigation.byRef.get(ref);
      const children = navigation.children(ref);
      const entry = document.createElement('details');
      entry.className = 'ssvg-cw-heading';
      if (ref === active.ref) entry.classList.add('selected');
      const summary = document.createElement('summary');
      summary.dataset.cwHeading = ref;
      summary.textContent = entity?.name || ref;
      summary.title = ref;
      summary.setAttribute('aria-current', ref === active.ref ? 'location' : 'false');
      entry.append(summary);
      if (!branch.has(ref) && children.length) {
        entry.open = ref === active.ref || activeAncestors.has(ref)
          || children.some(child => findActive(child));
        const next = new Set(branch);
        next.add(ref);
        const group = document.createElement('div');
        group.className = 'ssvg-cw-heading-children';
        for (const child of children) group.append(node(child, next));
        entry.append(group);
      }
      return entry;
    };
    for (const ref of navigation.roots) tree.append(node(ref));

    const footer = document.createElement('div');
    footer.className = 'ssvg-cw-navigation-footer';
    const entity = navigation.byRef.get(active.ref);
    const count = document.createElement('div');
    count.textContent = `${entity?.name || active.ref} · ${active.total_members} members`;
    footer.append(count);
    if (active.pages > 1) {
      const pager = document.createElement('div');
      pager.className = 'ssvg-cw-navigation-pager';
      const button = (label, page, disabled) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.textContent = label;
        el.dataset.cwPage = String(page);
        el.disabled = disabled;
        return el;
      };
      pager.append(
        button('‹', active.page - 1, active.page === 0),
        document.createTextNode(`${active.page + 1} / ${active.pages}`),
        button('›', active.page + 1, active.page + 1 === active.pages),
      );
      footer.append(pager);
    }
    this.host.replaceChildren(title, subtitle, create, tree, footer);
  }
}

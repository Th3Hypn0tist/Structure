// Shared editor keyboard/command dispatcher.
//
// Owns generic key bindings. Projection-specific behavior may register commands
// later, but it must not add parallel keyboard listeners.

export class EditorCommands {
  constructor(editor) {
    this.editor = editor;
  }

  handleKeydown(event) {
    const editor = this.editor;
    const directionByKey = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'top',
      ArrowDown: 'bottom',
    };

    const direction = directionByKey[event.key];
    if (direction && editor.navigateSelected(direction)) {
      event.preventDefault();
      return true;
    }

    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      editor.deleteSelected();
      return true;
    }

    if ((event.key === 'd' || event.key === 'D') && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      editor.duplicateSelected();
      return true;
    }

    return false;
  }

  handleKeyup(event) {
    if (event.key === 'Shift') {
      this.editor.finishAllParentSelection();
      return true;
    }
    return false;
  }
}

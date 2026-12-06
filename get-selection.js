// Run in the page by the background script; its value is the selected text.
// A selection inside a text field is not part of the page's selection.
(() => {
  try {
    const field = document.activeElement;
    if (field && 'value' in field && field.selectionEnd > field.selectionStart) {
      return field.value.slice(field.selectionStart, field.selectionEnd);
    }
  } catch {
    // Some input types have no selection.
  }
  return String(window.getSelection() ?? '');
})();

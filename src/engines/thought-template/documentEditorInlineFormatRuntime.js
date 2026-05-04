export function buildDocumentEditorInlineFormatRuntime() {
  return `
      function placeCaretAfterInlineNode(node) {
        if (!node || !node.parentNode) return false;
        var boundary = document.createTextNode("\\u200B");
        node.parentNode.insertBefore(boundary, node.nextSibling);
        var range = document.createRange();
        range.setStart(boundary, 1);
        range.collapse(true);
        return placeSelectionRange(range);
      }

      function wrapSelectionWithInlineTag(tagName) {
        restoreSelection();
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return false;
        var range = selection.getRangeAt(0);
        if (range.collapsed) return false;
        var wrapper = document.createElement(tagName);
        wrapper.appendChild(range.extractContents());
        range.insertNode(wrapper);
        return placeCaretAfterInlineNode(wrapper);
      }

      function applyInlineFormat(tagName, command) {
        if (wrapSelectionWithInlineTag(tagName)) return;
        restoreSelection();
        document.execCommand(command, false, null);
      }

      function applyInlineCodeFormat() {
        if (wrapSelectionWithInlineTag("code")) return;
        restoreSelection();
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        var range = selection.getRangeAt(0);
        var code = document.createElement("code");
        code.textContent = "code";
        range.deleteContents();
        range.insertNode(code);
        placeCaretAfterInlineNode(code);
      }
`;
}

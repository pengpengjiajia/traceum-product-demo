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

      function inlineTagMatches(node, tagName) {
        if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
        var tag = node.tagName;
        if (tagName === "strong") return tag === "STRONG" || tag === "B";
        if (tagName === "em") return tag === "EM" || tag === "I";
        if (tagName === "s") return tag === "S" || tag === "STRIKE";
        if (tagName === "code") return tag === "CODE";
        if (tagName === "mark") return tag === "MARK";
        return tag === String(tagName || "").toUpperCase();
      }

      function inlineMarkerForTag(tagName) {
        if (tagName === "strong") return "**";
        if (tagName === "em") return "*";
        if (tagName === "s") return "~~";
        if (tagName === "code") return "\`";
        if (tagName === "mark") return "==";
        return "";
      }

      function tagNameForInlineNode(node) {
        if (!node || node.nodeType !== Node.ELEMENT_NODE) return "";
        var tag = node.tagName;
        if (tag === "STRONG" || tag === "B") return "strong";
        if (tag === "EM" || tag === "I") return "em";
        if (tag === "S" || tag === "STRIKE") return "s";
        if (tag === "CODE") return "code";
        if (tag === "MARK") return "mark";
        return "";
      }

      function inlineNodeContentText(node) {
        if (!node) return "";
        if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || "";
        var text = "";
        Array.prototype.forEach.call(node.childNodes || [], function (child) {
          text += inlineNodeContentText(child);
        });
        return text;
      }

      function closestInlineTag(node, tagName) {
        var el = node && node.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
        while (el && el !== editor) {
          if (inlineTagMatches(el, tagName)) return el;
          if (/^(P|DIV|H[1-6]|LI|BLOCKQUOTE|PRE|FIGURE)$/.test(el.tagName)) return null;
          el = el.parentElement;
        }
        return null;
      }

      function outermostInlineTag(node, tagName) {
        var inline = closestInlineTag(node, tagName);
        while (inline?.parentElement && inlineTagMatches(inline.parentElement, tagName)) {
          inline = inline.parentElement;
        }
        return inline;
      }

      function cleanInlineText(value) {
        return String(value || "").replace(/\\u200B/g, "");
      }

      function selectionInsideSameInlineTag(range, tagName) {
        var startInline = outermostInlineTag(range.startContainer, tagName);
        var endInline = outermostInlineTag(range.endContainer, tagName);
        return startInline && startInline === endInline ? startInline : null;
      }

      function selectionCoversInlineNode(range, inlineNode) {
        var selectedText = cleanInlineText(range.toString());
        return selectedText === cleanInlineText(inlineNodeContentText(inlineNode));
      }

      function rangeIntersectsNode(range, node) {
        if (!range || !node || !node.parentNode) return false;
        var nodeRange = document.createRange();
        nodeRange.selectNode(node);
        return range.compareBoundaryPoints(Range.END_TO_START, nodeRange) > 0 &&
          range.compareBoundaryPoints(Range.START_TO_END, nodeRange) < 0;
      }

      function selectedInlineNodeForRange(range, tagName) {
        var inlineNode = selectionInsideSameInlineTag(range, tagName);
        if (inlineNode && selectionCoversInlineNode(range, inlineNode)) return inlineNode;

        var block = currentBlock() || editor;
        var selector = tagName === "strong"
          ? "strong,b"
          : tagName === "em"
            ? "em,i"
            : tagName === "s"
              ? "s,strike"
              : tagName === "mark"
                ? "mark"
                : "code";
        var selectedText = cleanInlineText(range.toString());
        var nodes = Array.prototype.slice.call(block.querySelectorAll(selector));

        for (var i = 0; i < nodes.length; i += 1) {
          var node = nodes[i];
          var contentText = cleanInlineText(inlineNodeContentText(node));
          if (selectedText === contentText && rangeIntersectsNode(range, node)) return node;
        }

        return null;
      }

      function rangeIntersectsTextNode(range, node) {
        if (!range || !node || !node.nodeValue) return false;
        var nodeRange = document.createRange();
        nodeRange.selectNodeContents(node);
        return range.compareBoundaryPoints(Range.END_TO_START, nodeRange) > 0 &&
          range.compareBoundaryPoints(Range.START_TO_END, nodeRange) < 0;
      }

      function selectionTextIsFullyFormatted(range, tagName) {
        if (!cleanInlineText(range.toString())) return false;
        var walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
        var hasFormattedText = false;
        var node;
        while ((node = walker.nextNode())) {
          if (!cleanInlineText(node.nodeValue) || !rangeIntersectsTextNode(range, node)) continue;
          if (!closestInlineTag(node, tagName)) return false;
          hasFormattedText = true;
        }
        return hasFormattedText;
      }

      function unwrapInlineNode(node) {
        if (!node || !node.parentNode) return false;
        var parent = node.parentNode;
        var lastMoved = null;
        while (node.firstChild) {
          lastMoved = node.firstChild;
          parent.insertBefore(lastMoved, node);
        }
        parent.removeChild(node);
        return lastMoved ? placeCaretAfterInlineNode(lastMoved) : false;
      }

      function toggleFormattedSelectionOff(command) {
        document.execCommand(command, false, null);
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return false;
        var range = selection.getRangeAt(0).cloneRange();
        range.collapse(false);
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

      function sourceSelectionOffsets(block, range) {
        var startRange = document.createRange();
        startRange.selectNodeContents(block);
        startRange.setEnd(range.startContainer, range.startOffset);
        var endRange = document.createRange();
        endRange.selectNodeContents(block);
        endRange.setEnd(range.endContainer, range.endOffset);
        var start = startRange.toString().length;
        var end = endRange.toString().length;
        return { start: Math.min(start, end), end: Math.max(start, end) };
      }

      function setSourceBlockTextAndCaret(block, text, offset) {
        block.textContent = text;
        updateSourceBlockClassFromText(block);
        var textNode = block.firstChild || block.appendChild(document.createTextNode(""));
        var range = document.createRange();
        range.setStart(textNode, Math.max(0, Math.min(offset, textNode.nodeValue.length)));
        range.collapse(true);
        placeSelectionRange(range);
      }

      function insertSourceTextMarker(marker, range, selection) {
        var block = currentBlock();
        if (!block || !isSourceBlock(block) || !marker) return false;
        var text = block.textContent || "";
        var offsets = sourceSelectionOffsets(block, range);
        var selectedText = text.slice(offsets.start, offsets.end);

        if (offsets.start !== offsets.end) {
          var beforeHasMarker = text.slice(offsets.start - marker.length, offsets.start) === marker;
          var afterHasMarker = text.slice(offsets.end, offsets.end + marker.length) === marker;
          if (beforeHasMarker && afterHasMarker) {
            var unwrapped =
              text.slice(0, offsets.start - marker.length) +
              selectedText +
              text.slice(offsets.end + marker.length);
            setSourceBlockTextAndCaret(block, unwrapped, offsets.start - marker.length + selectedText.length);
            return true;
          }

          var wrapped = text.slice(0, offsets.start) + marker + selectedText + marker + text.slice(offsets.end);
          setSourceBlockTextAndCaret(block, wrapped, offsets.end + marker.length * 2);
          return true;
        }

        var pair = marker + marker;
        var nextText = text.slice(0, offsets.start) + pair + text.slice(offsets.start);
        setSourceBlockTextAndCaret(block, nextText, offsets.start + marker.length);
        return true;
      }

      function applyInlineFormat(tagName, command) {
        restoreSelection();
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        var range = selection.getRangeAt(0);
        var block = currentBlock();
        if (block && isSourceBlock(block)) {
          if (insertSourceTextMarker(inlineMarkerForTag(tagName), range, selection)) {
            emitContentChanged(true);
          }
          return;
        }

        if (!range.collapsed) {
          var inlineNode = selectedInlineNodeForRange(range, tagName);
          if (inlineNode && unwrapInlineNode(inlineNode)) return;
          if (selectionTextIsFullyFormatted(range, tagName) && toggleFormattedSelectionOff(command)) return;
          if (wrapSelectionWithInlineTag(tagName)) return;
        }
        document.execCommand(command, false, null);
      }

      function applyInlineCodeFormat() {
        restoreSelection();
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        var range = selection.getRangeAt(0);
        var block = currentBlock();
        if (block && isSourceBlock(block)) {
          if (insertSourceTextMarker(inlineMarkerForTag("code"), range, selection)) {
            emitContentChanged(true);
          }
          return;
        }

        if (!range.collapsed) {
          var inlineNode = selectedInlineNodeForRange(range, "code");
          if (inlineNode && unwrapInlineNode(inlineNode)) return;
          if (wrapSelectionWithInlineTag("code")) return;
        }
        var code = document.createElement("code");
        code.textContent = "code";
        range.deleteContents();
        range.insertNode(code);
        placeCaretAfterInlineNode(code);
      }
`;
}

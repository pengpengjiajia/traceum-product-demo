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
        return tag === String(tagName || "").toUpperCase();
      }

      function inlineMarkerForTag(tagName) {
        if (tagName === "strong") return "**";
        if (tagName === "em") return "*";
        if (tagName === "s") return "~~";
        if (tagName === "code") return "\`";
        return "";
      }

      function tagNameForInlineNode(node) {
        if (!node || node.nodeType !== Node.ELEMENT_NODE) return "";
        var tag = node.tagName;
        if (tag === "STRONG" || tag === "B") return "strong";
        if (tag === "EM" || tag === "I") return "em";
        if (tag === "S" || tag === "STRIKE") return "s";
        if (tag === "CODE") return "code";
        return "";
      }

      function isInlineSourceMarkerNode(node) {
        return Boolean(
          node &&
          node.nodeType === Node.ELEMENT_NODE &&
          node.classList &&
          node.classList.contains("md-source-marker")
        );
      }

      function inlineNodeHasSourceMarkers(node) {
        var markers = inlineSourceMarkersForNode(node);
        return Boolean(markers.before && markers.after);
      }

      function createInlineSourceMarker(marker) {
        var span = document.createElement("span");
        span.className = "md-source-marker";
        span.setAttribute("data-md-marker", marker);
        span.textContent = marker;
        return span;
      }

      function markerNodeMatches(node, marker) {
        return isInlineSourceMarkerNode(node) && node.textContent === marker;
      }

      function inlineSourceMarkersForNode(node) {
        var marker = inlineMarkerForTag(tagNameForInlineNode(node));
        if (!marker || !node || node.nodeType !== Node.ELEMENT_NODE) return { marker: marker, before: null, after: null };
        var before = markerNodeMatches(node.previousSibling, marker) ? node.previousSibling : null;
        var after = markerNodeMatches(node.nextSibling, marker) ? node.nextSibling : null;
        return { marker: marker, before: before, after: after };
      }

      function inlineSourceTextForNode(node) {
        var markers = inlineSourceMarkersForNode(node);
        return (markers.before ? markers.before.textContent : "") +
          inlineNodeContentText(node) +
          (markers.after ? markers.after.textContent : "");
      }

      function inlineNodeContentText(node) {
        if (!node) return "";
        if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || "";
        if (isInlineSourceMarkerNode(node)) return "";
        var text = "";
        Array.prototype.forEach.call(node.childNodes || [], function (child) {
          text += inlineNodeContentText(child);
        });
        return text;
      }

      function ensureInlineSourceMarkersForNode(node) {
        var tagName = tagNameForInlineNode(node);
        var marker = inlineMarkerForTag(tagName);
        if (!marker) return;
        if (inlineNodeHasSourceMarkers(node)) {
          node.setAttribute("data-md-source-decorated", "true");
          return;
        }
        node.setAttribute("data-md-source-decorated", "true");
        node.parentNode.insertBefore(createInlineSourceMarker(marker), node);
        node.parentNode.insertBefore(createInlineSourceMarker(marker), node.nextSibling);
      }

      function decorateInlineSourceMarkers(block) {
        if (!block || block.nodeType !== Node.ELEMENT_NODE) return;
        Array.prototype.forEach.call(block.querySelectorAll("strong,b,em,i,s,strike,code"), function (node) {
          if (node.closest && node.closest("pre")) return;
          ensureInlineSourceMarkersForNode(node);
        });
      }

      function clearInlineSourceMarkers(block) {
        if (!block || block.nodeType !== Node.ELEMENT_NODE) return;
        Array.prototype.forEach.call(block.querySelectorAll(".md-source-marker"), function (node) {
          if (node.parentNode) node.parentNode.removeChild(node);
        });
        Array.prototype.forEach.call(block.querySelectorAll("[data-md-source-decorated]"), function (node) {
          node.removeAttribute("data-md-source-decorated");
        });
      }

      function normalizeActiveInlineSourceMarkers(block) {
        if (!block || block.nodeType !== Node.ELEMENT_NODE) return;
        Array.prototype.forEach.call(block.querySelectorAll("strong,b,em,i,s,strike,code"), function (node) {
          var tagName = tagNameForInlineNode(node);
          var marker = inlineMarkerForTag(tagName);
          if (!marker) return;
          var markers = inlineSourceMarkersForNode(node);
          var wasDecorated = node.getAttribute("data-md-source-decorated") === "true";
          var touchesMarker = isInlineSourceMarkerNode(node.previousSibling) || isInlineSourceMarkerNode(node.nextSibling);
          if (!wasDecorated && !touchesMarker) return;
          if (!markers.before || !markers.after) {
            unwrapInlineNode(node);
          }
        });
      }

      function closestInlineTag(node, tagName) {
        var el = node && node.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
        while (el && el !== editor) {
          if (inlineTagMatches(el, tagName)) return el;
          if (/^(P|DIV|H1|H2|H3|LI|BLOCKQUOTE|PRE|FIGURE)$/.test(el.tagName)) return null;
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
        return selectedText === cleanInlineText(inlineNodeContentText(inlineNode)) ||
          selectedText === cleanInlineText(inlineSourceTextForNode(inlineNode));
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
              : "code";
        var selectedText = cleanInlineText(range.toString());
        var nodes = Array.prototype.slice.call(block.querySelectorAll(selector));

        for (var i = 0; i < nodes.length; i += 1) {
          var node = nodes[i];
          var markers = inlineSourceMarkersForNode(node);
          var sourceText = cleanInlineText(inlineSourceTextForNode(node));
          var contentText = cleanInlineText(inlineNodeContentText(node));
          var intersectsContent = rangeIntersectsNode(range, node);
          var intersectsSource = intersectsContent ||
            (markers.before && rangeIntersectsNode(range, markers.before)) ||
            (markers.after && rangeIntersectsNode(range, markers.after));

          if (selectedText === contentText && intersectsContent) return node;
          if (selectedText === sourceText && intersectsSource) return node;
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
        var markers = inlineSourceMarkersForNode(node);
        if (markers.before && markers.before.parentNode) markers.before.parentNode.removeChild(markers.before);
        if (markers.after && markers.after.parentNode) markers.after.parentNode.removeChild(markers.after);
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

      function applyInlineFormat(tagName, command) {
        restoreSelection();
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        var range = selection.getRangeAt(0);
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

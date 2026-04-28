import { buildDocumentEditorStyles } from "./documentEditorStyles";
import { safeJson } from "./documentEditorSafeJson";
export function buildThoughtDocumentEditorHtml({
  initialMarkdown = "",
  placeholder = "",
  colors = {},
  reading = {},
} = {}) {
  const config = {
    initialMarkdown,
    placeholder,
    colors: {
      text: colors.text || "#2C2C2E",
      muted: colors.muted || "#8E8E93",
      syntax: colors.syntax || "#B8BDC7",
      link: colors.link || "#416A9B",
      surface: colors.surface || "#FFFFFF",
      softSurface: colors.softSurface || "#F4F5F9",
      border: colors.border || "rgba(60,60,67,0.10)",
    },
    reading: {
      titleSize: reading.titleSize || 26,
      titleLineHeight: reading.titleLineHeight || 33,
      leadSize: reading.leadSize || 22,
      leadLineHeight: reading.leadLineHeight || 30,
      bodySize: reading.bodySize || 20,
      bodyLineHeight: reading.bodyLineHeight || 28,
      editorBodyLineHeight:
        reading.editorBodyLineHeight ||
        Math.max(24, Math.min(reading.bodyLineHeight || 28, (reading.bodySize || 20) + 6)),
      bodyWeight: reading.bodyWeight || "500",
    },
  };
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />
  <style>${buildDocumentEditorStyles(config)}</style>
</head>
<body>
  <main id="editor" contenteditable="true" spellcheck="false" autocorrect="off" autocapitalize="off" data-placeholder=""></main>
  <script>
    window.__THOUGHT_EDITOR_CONFIG__ = ${safeJson(config)};
  </script>
  <script>
    (function () {
      var config = window.__THOUGHT_EDITOR_CONFIG__ || {};
      var editor = document.getElementById("editor");
      var savedRange = null;
      var lastMarkdown = null;
      var lastMentionKey = "";
      var activeMention = null;
      var applyingExternalContent = false;
      var imageSourceMap = config.imageSourceMap || {};

      editor.setAttribute("data-placeholder", config.placeholder || "");
      function post(type, payload) {
        if (!window.ReactNativeWebView) return;
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, payload: payload || {} }));
      }
      function escapeHtml(value) {
        return String(value || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      }
      function escapeAttr(value) {
        return escapeHtml(value).replace(/'/g, "&#39;");
      }
      function decodeText(value) {
        return String(value || "").replace(/\\u00a0/g, " ");
      }
      function isMentionBoundaryChar(char) {
        return !char || /\\s/.test(char) || ",.;:!?，。；：！？、()[]{}（）【】《》<>\\\"'“”‘’".indexOf(char) >= 0;
      }
      function mentionSpanHtml(displayText, title) {
        var safeTitle = escapeAttr(title);
        var safeDisplayText = escapeHtml(displayText || ("@" + title));
        return "<span class=\\"mention\\" contenteditable=\\"false\\" data-title=\\"" + safeTitle + "\\" data-raw=\\"" + escapeAttr(displayText || ("@" + title)) + "\\">" + safeDisplayText + "</span>";
      }
      function linkifyMentions(html) {
        var source = String(html || "");
        var result = "";
        var index = 0;
        while (index < source.length) {
          if (source[index] !== "@") { result += source[index]; index += 1; continue; }
          if (source.slice(index, index + 3) === "@[[") {
            var bracketEnd = source.indexOf("]]", index + 3);
            if (bracketEnd > index + 3) {
              var bracketTitle = source.slice(index + 3, bracketEnd);
              result += mentionSpanHtml("@[[" + bracketTitle + "]]", bracketTitle);
              index = bracketEnd + 2;
              continue;
            }
          }
          if (source.slice(index, index + 2) === "@[") {
            var singleBracketEnd = source.indexOf("]", index + 2);
            if (singleBracketEnd > index + 2) {
              var singleBracketTitle = source.slice(index + 2, singleBracketEnd);
              result += mentionSpanHtml("@[" + singleBracketTitle + "]", singleBracketTitle);
              index = singleBracketEnd + 1;
              continue;
            }
          }
          var end = index + 1;
          while (end < source.length && source[end] !== "@" && source[end] !== "<" && source[end] !== "&" && !isMentionBoundaryChar(source[end])) end += 1;
          var title = source.slice(index + 1, end);
          if (!title) { result += "@"; index += 1; continue; }
          result += mentionSpanHtml("@" + title, title);
          index = end;
        }
        return result;
      }
      function inlineMarkdownToHtml(text) {
        var html = escapeHtml(text || "");
        html = html.replace(/\`([^\`]+)\`/g, "<code>$1</code>");
        html = html.replace(/\\*\\*([^*]+)\\*\\*/g, "<strong>$1</strong>");
        html = html.replace(/~~([^~]+)~~/g, "<s>$1</s>");
        html = html.replace(/(^|[^*])\\*([^*\\n]+)\\*/g, "$1<em>$2</em>");
        return linkifyMentions(html);
      }
      function imageDisplaySrc(src) {
        return imageSourceMap[src] || src;
      }
      function imageFigureHtml(src, displaySrc) {
        var safeSrc = escapeAttr(src);
        var safeDisplaySrc = escapeAttr(displaySrc || imageDisplaySrc(src));
        return "<figure class=\\"image-block\\" contenteditable=\\"false\\" data-src=\\"" + safeSrc + "\\"><img src=\\"" + safeDisplaySrc + "\\" /></figure>";
      }
      function updateImageSources() {
        Array.prototype.forEach.call(editor.querySelectorAll(".image-block"), function (figure) {
          var originalSrc = figure.getAttribute("data-src") || "";
          var image = figure.querySelector("img");
          if (image && originalSrc) image.setAttribute("src", imageDisplaySrc(originalSrc));
        });
      }
      function collectList(lines, start, kind) {
        var html = kind === "ordered" ? "<ol>" : "<ul>";
        var index = start;
        while (index < lines.length) {
          var line = lines[index];
          var match = null;
          if (kind === "ordered") {
            match = line.match(/^\\d+\\.\\s+(.*)$/);
          } else {
            match = line.match(/^[-*]\\s+(.*)$/);
          }
          if (!match) break;
          html += "<li>" + inlineMarkdownToHtml(match[1]) + "</li>";
          index += 1;
        }
        html += kind === "ordered" ? "</ol>" : "</ul>";
        return { html: html, next: index };
      }
      function markdownToHtml(markdown) {
        var source = String(markdown || "").replace(/\\r\\n?/g, "\\n");
        if (!source.trim()) return "<p><br></p>";
        var lines = source.split("\\n");
        var html = "";
        for (var i = 0; i < lines.length;) {
          var line = lines[i];
          var match;
          if (line.trim() === "") {
            html += "<p><br></p>";
            i += 1;
            continue;
          }
          if (line.indexOf("\`\`\`") === 0) {
            var codeLines = [];
            i += 1;
            while (i < lines.length && lines[i].indexOf("\`\`\`") !== 0) {
              codeLines.push(lines[i]);
              i += 1;
            }
            if (i < lines.length) i += 1;
            html += "<pre><code>" + escapeHtml(codeLines.join("\\n")) + "</code></pre>";
            continue;
          }
          match = line.match(/^!\\[[^\\]]*\\]\\(([^)]+)\\)$/);
          if (match) {
            html += imageFigureHtml(match[1]);
            i += 1;
            continue;
          }
          if (/^---+$/.test(line.trim())) {
            html += "<hr>";
            i += 1;
            continue;
          }
          match = line.match(/^(#{1,3})\\s+(.*)$/);
          if (match) {
            html += "<h" + match[1].length + ">" + inlineMarkdownToHtml(match[2]) + "</h" + match[1].length + ">";
            i += 1;
            continue;
        }
        if (/^[-*]\\s+/.test(line)) {
            var bulletList = collectList(lines, i, "bullet");
            html += bulletList.html;
            i = bulletList.next;
            continue;
          }
          if (/^\\d+\\.\\s+/.test(line)) {
            var orderedList = collectList(lines, i, "ordered");
            html += orderedList.html;
            i = orderedList.next;
            continue;
          }
          match = line.match(/^>\\s?(.*)$/);
          if (match) {
            html += "<blockquote>" + inlineMarkdownToHtml(match[1]) + "</blockquote>";
            i += 1;
            continue;
          }

          html += "<p>" + inlineMarkdownToHtml(line) + "</p>";
          i += 1;
        }

        return html || "<p><br></p>";
      }
      function inlineNodeToMarkdown(node) {
        if (!node) return "";
        if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || "";
        if (node.nodeType !== Node.ELEMENT_NODE) return "";

        var tag = node.tagName;
        if (tag === "BR") return "";
        if (tag === "IMG") return "![](" + (node.getAttribute("src") || "") + ")";
        if (node.classList && node.classList.contains("mention")) {
          return decodeText(node.getAttribute("data-raw") || node.textContent || "");
        }

        var text = "";
        Array.prototype.forEach.call(node.childNodes, function (child) {
          text += inlineNodeToMarkdown(child);
        });

        if (tag === "STRONG" || tag === "B") return "**" + text + "**";
        if (tag === "EM" || tag === "I") return "*" + text + "*";
        if (tag === "S" || tag === "STRIKE") return "~~" + text + "~~";
        if (tag === "CODE") return "\`" + text + "\`";
        return text;
      }
      function blockToMarkdown(node) {
        if (!node || node.nodeType !== Node.ELEMENT_NODE) return "";
        var tag = node.tagName;

        if (tag === "H1" || tag === "H2" || tag === "H3") {
          return "#".repeat(Number(tag.slice(1))) + " " + inlineNodeToMarkdown(node).trim();
        }

        if (tag === "P" || tag === "DIV") {
          return inlineNodeToMarkdown(node).trim();
        }

        if (tag === "BLOCKQUOTE") {
          return "> " + inlineNodeToMarkdown(node).trim();
        }

        if (tag === "PRE") {
          return "\`\`\`\\n" + (node.innerText || node.textContent || "").replace(/\\n$/, "") + "\\n\`\`\`";
        }

        if (tag === "HR") {
          return "---";
        }

        if (tag === "FIGURE" && node.classList.contains("image-block")) {
          return "![](" + (node.getAttribute("data-src") || node.querySelector("img")?.getAttribute("src") || "") + ")";
        }

        if (tag === "UL") {
          return Array.prototype.map.call(node.children, function (li) {
            return "- " + inlineNodeToMarkdown(li).trim();
          }).join("\\n");
        }

        if (tag === "OL") {
          return Array.prototype.map.call(node.children, function (li, index) {
            return String(index + 1) + ". " + inlineNodeToMarkdown(li).trim();
          }).join("\\n");
        }

        return inlineNodeToMarkdown(node).trim();
      }
      function serializeMarkdown() {
        var blocks = Array.prototype.filter.call(editor.childNodes, function (node) {
          return node.nodeType === Node.ELEMENT_NODE;
        });
        var markdown = blocks.map(blockToMarkdown).join("\\n").replace(/\\n{3,}/g, "\\n\\n").replace(/[ \\t]+\\n/g, "\\n").trimEnd();
        if (!markdown.trim()) return "";
        return markdown;
      }
      function getMarkdownRangeForBlock(targetBlock) {
        var blocks = Array.prototype.filter.call(editor.childNodes, function (node) {
          return node.nodeType === Node.ELEMENT_NODE;
        });
        var offset = 0;

        for (var i = 0; i < blocks.length; i += 1) {
          var raw = blockToMarkdown(blocks[i]);
          if (blocks[i] === targetBlock) {
            return { raw: raw, globalStart: offset, globalEnd: offset + raw.length };
          }
          offset += raw.length + 1;
        }

        return null;
      }
      function updateEmptyClass(markdown) {
        var isEmpty = !String(markdown || serializeMarkdown()).trim();
        editor.classList.toggle("empty", isEmpty);
      }

      function postHeight() {
        requestAnimationFrame(function () {
          var height = Math.max(180, Math.ceil(editor.scrollHeight || document.body.scrollHeight || 180));
          post("heightChanged", { height: height });
        });
      }

      function emitContentChanged(force) {
        if (applyingExternalContent) return;
        var markdown = serializeMarkdown();
        updateEmptyClass(markdown);
        if (!force && markdown === lastMarkdown) {
          postHeight();
          return;
        }
        lastMarkdown = markdown;
        post("contentChanged", { markdown: markdown, selection: getSelectionOffsets() });
        postHeight();
      }
      function isInsideEditor(node) {
        return node === editor || editor.contains(node);
      }

      function saveSelection() {
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        var range = selection.getRangeAt(0);
        if (!isInsideEditor(range.startContainer) || !isInsideEditor(range.endContainer)) return;
        savedRange = range.cloneRange();
      }

      function restoreSelection() {
        editor.focus();
        if (!savedRange) return;
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(savedRange);
      }

      function getSelectionOffsets() {
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return { start: 0, end: 0 };
        var range = selection.getRangeAt(0);
        if (!isInsideEditor(range.startContainer)) return { start: 0, end: 0 };

        var startRange = document.createRange();
        startRange.selectNodeContents(editor);
        startRange.setEnd(range.startContainer, range.startOffset);
        var start = startRange.toString().length;

        var endRange = document.createRange();
        endRange.selectNodeContents(editor);
        endRange.setEnd(range.endContainer, range.endOffset);
        var end = endRange.toString().length;
        return { start: Math.min(start, end), end: Math.max(start, end) };
      }

      function setSelectionOffsets(start, end) {
        var targetStart = Math.max(0, Number(start) || 0);
        var targetEnd = Math.max(targetStart, Number(end) || targetStart);
        var walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
        var current = 0;
        var startNode = null;
        var startOffset = 0;
        var endNode = null;
        var endOffset = 0;
        var node;

        while ((node = walker.nextNode())) {
          var length = node.nodeValue.length;
          if (!startNode && current + length >= targetStart) {
            startNode = node;
            startOffset = targetStart - current;
          }
          if (!endNode && current + length >= targetEnd) {
            endNode = node;
            endOffset = targetEnd - current;
            break;
          }
          current += length;
        }

        if (!startNode) {
          editor.focus();
          return;
        }
        if (!endNode) {
          endNode = startNode;
          endOffset = startOffset;
        }

        var range = document.createRange();
        range.setStart(startNode, Math.max(0, startOffset));
        range.setEnd(endNode, Math.max(0, endOffset));
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        saveSelection();
        updateActiveBlock();
      }

      function closestBlock(node) {
        var el = node && node.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
        while (el && el !== editor) {
          if (/^(P|DIV|H1|H2|H3|LI|BLOCKQUOTE|PRE|FIGURE)$/.test(el.tagName)) return el;
          el = el.parentElement;
        }
        return null;
      }

      function currentBlock() {
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return null;
        var range = selection.getRangeAt(0);
        if (!isInsideEditor(range.startContainer)) return null;
        return closestBlock(range.startContainer);
      }

      function plainText() {
        var range = document.createRange(); range.selectNodeContents(editor); return range.toString();
      }
      function currentBlockTextRange(text) {
        var block = currentBlock(); if (!block) return { start: 0, end: text.length };
        var range = document.createRange(); range.selectNodeContents(editor); range.setEndBefore(block);
        var start = range.toString().length;
        return { start: start, end: start + (block.textContent || "").length };
      }
      function normalizeMentionSpans() {
        Array.prototype.forEach.call(editor.querySelectorAll(".mention"), function (node) {
          node.setAttribute("contenteditable", "false");
          var title = mentionTitleFromNode(node);
          if (!title) return;
          var raw = decodeText(node.getAttribute("data-raw") || ("@" + title));
          var text = decodeText(node.textContent || "");
          if (text === raw) return;
          var tokenIndex = text.lastIndexOf(raw);
          var tokenLength = raw.length;
          if (tokenIndex < 0) {
            var plainRaw = "@" + title;
            tokenIndex = text.lastIndexOf(plainRaw); tokenLength = plainRaw.length; raw = plainRaw;
          }
          if (tokenIndex < 0) return;
          var before = text.slice(0, tokenIndex);
          var after = text.slice(tokenIndex + tokenLength);
          var span = document.createElement("span");
          span.className = "mention";
          span.setAttribute("contenteditable", "false"); span.setAttribute("data-title", title); span.setAttribute("data-raw", raw);
          span.textContent = raw;
          var parent = node.parentNode;
          if (!parent) return;
          if (before) parent.insertBefore(document.createTextNode(before), node);
          parent.insertBefore(span, node);
          if (after) parent.insertBefore(document.createTextNode(after), node);
          parent.removeChild(node);
        });
      }
      function mentionNodeAtTextOffset(offset, includeEdge) {
        var cursor = Number(offset) || 0; var nodes = editor.querySelectorAll(".mention");
        for (var i = 0; i < nodes.length; i += 1) {
          var range = document.createRange(); range.selectNodeContents(editor); range.setEndBefore(nodes[i]);
          var start = range.toString().length; var end = start + (nodes[i].textContent || "").length;
          if (includeEdge ? cursor >= start && cursor <= end : cursor >= start && cursor < end) return nodes[i];
        }
        return null;
      }
      function mentionTokenAroundOffset(offset) {
        var text = plainText(); var cursor = Math.max(0, Math.min(Number(offset) || 0, text.length));
        var blockRange = currentBlockTextRange(text);
        if (cursor < blockRange.start || cursor > blockRange.end) return null;
        var blockText = text.slice(blockRange.start, blockRange.end); var localCursor = cursor - blockRange.start;
        var bracketMention = bracketMentionAroundOffset(blockText, localCursor);
        if (bracketMention) {
          bracketMention.atOffset += blockRange.start; bracketMention.endOffset += blockRange.start; bracketMention.cursor = cursor;
          return mentionNodeAtTextOffset(bracketMention.atOffset, false) ? null : bracketMention;
        }
        var atIndex = -1; var index = Math.max(0, localCursor - 1);
        while (index >= 0) {
          var char = blockText[index];
          if (char === "@") { atIndex = index; break; }
          if (isMentionBoundaryChar(char)) break;
          index -= 1;
        }
        if (atIndex < 0) return null;
        atIndex += blockRange.start;
        if (mentionNodeAtTextOffset(atIndex, false)) return null;
        var end = atIndex + 1;
        while (end < blockRange.end && text[end] !== "@" && !isMentionBoundaryChar(text[end])) end += 1;
        if (cursor < atIndex + 1 || cursor > end) return null;
        var title = text.slice(atIndex + 1, end);
        if (!title) return null;
        return { query: title, atOffset: atIndex, endOffset: end, cursor: cursor };
      }

      function bracketMentionAroundOffset(text, cursor) {
        var index = 0;
        while (index < text.length) {
          var atIndex = text.indexOf("@[[", index);
          if (atIndex < 0) break;
          var end = text.indexOf("]]", atIndex + 3);
          if (end < 0) break;
          if (cursor >= atIndex + 1 && cursor <= end + 2) {
            return { query: text.slice(atIndex + 3, end), atOffset: atIndex, endOffset: end + 2, cursor: cursor };
          }
          index = end + 2;
        }

        index = 0;
        while (index < text.length) {
          var singleAtIndex = text.indexOf("@[", index);
          if (singleAtIndex < 0) break;
          if (text.slice(singleAtIndex, singleAtIndex + 3) === "@[[") {
            index = singleAtIndex + 3;
            continue;
          }
          var singleEnd = text.indexOf("]", singleAtIndex + 2);
          if (singleEnd < 0) break;
          if (cursor >= singleAtIndex + 1 && cursor <= singleEnd + 1) {
            return { query: text.slice(singleAtIndex + 2, singleEnd), atOffset: singleAtIndex, endOffset: singleEnd + 1, cursor: cursor };
          }
          index = singleEnd + 1;
        }
        return null;
      }

      function mentionAtOffset(offset) {
        var mention = mentionTokenAroundOffset(offset);
        if (!mention || mention.cursor < mention.atOffset + 1 || mention.cursor > mention.endOffset) return null;
        return mention;
      }

      function closestMentionNode(node) {
        var el = node && node.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
        while (el && el !== editor) {
          if (el.classList && el.classList.contains("mention")) return el;
          el = el.parentElement;
        }
        return null;
      }

      function selectionMentionNode() {
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) return null;
        return closestMentionNode(selection.anchorNode);
      }

      function mentionTitleFromNode(node) {
        if (!node) return "";
        return decodeText(node.getAttribute("data-title") || node.textContent || "").replace(/^@/, "").trim();
      }

      function hasEditorSelection() {
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return false;
        var range = selection.getRangeAt(0);
        return isInsideEditor(range.startContainer);
      }

      function clearMentionState() {
        activeMention = null;
        if (lastMentionKey !== "clear") {
          lastMentionKey = "clear";
          post("mentionCleared", { reason: "cursor-outside-token" });
        }
      }

      function emitMentionState() {
        if (!hasEditorSelection()) return;
        var selection = window.getSelection();
        if (!selection.isCollapsed) { clearMentionState(); return; }
        var offsets = getSelectionOffsets();
        var selectedMentionNode = selectionMentionNode() || mentionNodeAtTextOffset(offsets.end, true);
        if (selectedMentionNode) {
          var selectedMentionTitle = mentionTitleFromNode(selectedMentionNode);
          var selectedMentionKey = "active:" + selectedMentionTitle + ":selection";
          if (selectedMentionTitle && selectedMentionKey !== lastMentionKey) {
            lastMentionKey = selectedMentionKey;
            post("activeLinkChanged", { activeLink: selectedMentionTitle });
          }
          return;
        }
        var mention = mentionAtOffset(offsets.end);
        var key;
        if (mention) {
          activeMention = mention;
          key = "query:" + mention.query + ":" + mention.atOffset + ":" + mention.endOffset;
          if (key !== lastMentionKey) {
            lastMentionKey = key;
            post("mentionQueryChanged", { query: mention.query });
          }
          return;
        }

        clearMentionState();
      }

      function updateActiveBlock() {
        Array.prototype.forEach.call(editor.querySelectorAll(".active-block"), function (node) {
          node.classList.remove("active-block");
        });
        var block = currentBlock();
        if (block) block.classList.add("active-block");
        post("selectionChanged", { selection: getSelectionOffsets(), blockTag: block ? block.tagName.toLowerCase() : null });
        emitMentionState();
      }

      function replaceElement(oldNode, newNode) {
        oldNode.parentNode.insertBefore(newNode, oldNode);
        oldNode.parentNode.removeChild(oldNode);
      }

      function placeCursorAtEnd(node) {
        var range = document.createRange();
        range.selectNodeContents(node);
        range.collapse(false);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        saveSelection();
      }

      function normalizeMarkdownShortcut() {
        var block = currentBlock();
        if (!block || !/^(P|DIV)$/.test(block.tagName)) return false;
        var text = decodeText(block.textContent || "");
        var match;

        if (text === "---") {
          var hr = document.createElement("hr");
          var p = document.createElement("p");
          p.appendChild(document.createElement("br"));
          block.parentNode.insertBefore(hr, block);
          block.parentNode.insertBefore(p, block.nextSibling);
          block.parentNode.removeChild(block);
          placeCursorAtEnd(p);
          return true;
        }

        match = text.match(/^(#{1,3})\\s+(.*)$/);
        if (match) {
          var heading = document.createElement("h" + match[1].length);
          heading.innerHTML = inlineMarkdownToHtml(match[2]);
          replaceElement(block, heading);
          placeCursorAtEnd(heading);
          return true;
        }

        match = text.match(/^[-*]\\s+(.*)$/);
        if (match) {
          var ul = document.createElement("ul");
          var li = document.createElement("li");
          li.innerHTML = inlineMarkdownToHtml(match[1]);
          ul.appendChild(li);
          replaceElement(block, ul);
          placeCursorAtEnd(li);
          return true;
        }

        match = text.match(/^1\\.\\s+(.*)$/);
        if (match) {
          var ol = document.createElement("ol");
          var oli = document.createElement("li");
          oli.innerHTML = inlineMarkdownToHtml(match[1]);
          ol.appendChild(oli);
          replaceElement(block, ol);
          placeCursorAtEnd(oli);
          return true;
        }

        return false;
      }

      function setContentFromMarkdown(markdown) {
        applyingExternalContent = true;
        editor.innerHTML = markdownToHtml(markdown);
        normalizeMentionSpans();
        lastMarkdown = serializeMarkdown();
        updateEmptyClass(lastMarkdown);
        applyingExternalContent = false;
        postHeight();
      }

      function focusAtEndIfNeeded() {
        editor.focus();
        var selection = window.getSelection();
        if (selection && selection.rangeCount > 0 && isInsideEditor(selection.getRangeAt(0).startContainer)) {
          saveSelection();
          return;
        }
        placeCursorAtEnd(editor.lastChild || editor);
      }

      function replaceActiveMention(title) {
        restoreSelection();
        var offsets = getSelectionOffsets();
        var mention = mentionAtOffset(offsets.end) || activeMention;
        if (mention) {
          setSelectionOffsets(mention.atOffset, mention.endOffset);
        }
        document.execCommand("insertHTML", false, mentionSpanHtml("@" + title, title) + " ");
        if (mention) setSelectionOffsets(mention.atOffset + ("@" + title + " ").length, mention.atOffset + ("@" + title + " ").length);
        activeMention = null; lastMentionKey = "clear"; post("mentionCleared", { reason: "cursor-outside-token" });
      }

      function toggleHeading(level) {
        restoreSelection();
        var tag = "H" + (level || 2);
        var block = currentBlock();
        if (block && block.tagName === tag) {
          document.execCommand("formatBlock", false, "P");
        } else {
          document.execCommand("formatBlock", false, tag);
        }
      }

      function toggleQuote() {
        restoreSelection();
        var block = currentBlock();
        var quote = block ? block.closest("blockquote") : null;
        if (quote) {
          var p = document.createElement("p");
          p.innerHTML = quote.innerHTML;
          replaceElement(quote, p);
          placeCursorAtEnd(p);
        } else {
          document.execCommand("formatBlock", false, "BLOCKQUOTE");
        }
      }

      function insertDivider() {
        restoreSelection();
        document.execCommand("insertHTML", false, "<hr><p><br></p>");
      }

      function insertImage(src, displaySrc) {
        if (!src) return;
        restoreSelection();
        document.execCommand("insertHTML", false, imageFigureHtml(src, displaySrc) + "<p><br></p>");
      }

      window.__ThoughtEditorCommand = function (message) {
        try {
          var command = message && message.command;
          var payload = (message && message.payload) || {};

          if (command === "setContent") {
            setContentFromMarkdown(payload.markdown || "");
            return true;
          }
          if (command === "setImageSourceMap") {
            imageSourceMap = payload.imageSourceMap || {};
            updateImageSources();
            postHeight();
            return true;
          }
          if (command === "focus") {
            focusAtEndIfNeeded();
            post("focused", {});
            return true;
          }
          if (command === "blur") {
            editor.blur();
            return true;
          }
          if (command === "setSelection") {
            setSelectionOffsets(payload.start, payload.end);
            return true;
          }
          if (command === "selectNode") {
            replaceActiveMention(payload.title || "");
          } else if (command === "toggleHeading") {
            toggleHeading(payload.level || 2);
          } else if (command === "toggleBold") {
            restoreSelection();
            document.execCommand("bold", false, null);
          } else if (command === "toggleItalic") {
            restoreSelection();
            document.execCommand("italic", false, null);
          } else if (command === "toggleStrike") {
            restoreSelection();
            document.execCommand("strikeThrough", false, null);
          } else if (command === "toggleCode") {
            restoreSelection();
            document.execCommand("insertHTML", false, "<code>" + escapeHtml(window.getSelection().toString() || "code") + "</code>");
          } else if (command === "toggleList") {
            restoreSelection();
            document.execCommand(payload.kind === "ordered" ? "insertOrderedList" : "insertUnorderedList", false, null);
          } else if (command === "toggleQuote") {
            toggleQuote();
          } else if (command === "insertDivider") {
            insertDivider();
          } else if (command === "insertText") {
            restoreSelection();
            document.execCommand("insertText", false, payload.text || "");
          } else if (command === "insertImage") {
            insertImage(payload.uri, payload.displayUri);
          }

          normalizeMarkdownShortcut();
          saveSelection();
          updateActiveBlock();
          emitContentChanged(true);
          return true;
        } catch (error) {
          post("editorError", { message: String(error && error.message ? error.message : error) });
          return false;
        }
      };

      editor.addEventListener("input", function () {
        normalizeMentionSpans();
        normalizeMarkdownShortcut();
        saveSelection();
        updateActiveBlock();
        emitContentChanged(false);
      });

      editor.addEventListener("focus", function () {
        saveSelection();
        updateActiveBlock();
        post("focused", {});
      });

      editor.addEventListener("blur", function () {
        post("blurred", {});
      });

      document.addEventListener("selectionchange", function () {
        saveSelection();
        updateActiveBlock();
      });

      ["keyup", "compositionend", "mouseup", "touchend"].forEach(function (eventName) {
        editor.addEventListener(eventName, function () {
          saveSelection();
          updateActiveBlock();
        });
      });
      editor.addEventListener("click", function (event) {
        var mentionNode = closestMentionNode(event.target);
        if (mentionNode) {
          event.preventDefault(); event.stopPropagation(); editor.focus(); var mentionRange = document.createRange(); mentionRange.setStartAfter(mentionNode); mentionRange.collapse(true);
          var mentionSelection = window.getSelection(); mentionSelection.removeAllRanges(); mentionSelection.addRange(mentionRange); saveSelection(); updateActiveBlock();
          var title = mentionTitleFromNode(mentionNode);
          if (title && lastMentionKey !== "active:" + title + ":selection") { lastMentionKey = "active:" + title + ":selection"; post("activeLinkChanged", { activeLink: title }); }
          return;
        }
        var figure = event.target.closest && event.target.closest(".image-block");
        if (!figure) return;
        event.preventDefault();
        var src = figure.getAttribute("data-src") || figure.querySelector("img")?.getAttribute("src") || "";
        var imageBlocks = Array.prototype.slice.call(editor.querySelectorAll(".image-block"));
        var imageIndex = imageBlocks.indexOf(figure);
        var range = getMarkdownRangeForBlock(figure);
        var raw = range?.raw || "![](" + src + ")";
        post("imagePressed", {
          uri: src,
          raw: raw,
          globalStart: range ? range.globalStart : null,
          globalEnd: range ? range.globalEnd : null,
          imageIndex: imageIndex >= 0 ? imageIndex : null
        });
      });

      editor.addEventListener("paste", function (event) {
        var text = event.clipboardData && event.clipboardData.getData("text/plain");
        if (text == null) return;
        event.preventDefault();
        document.execCommand("insertText", false, text);
      });

      if (window.ResizeObserver) {
        new ResizeObserver(postHeight).observe(editor);
      }

      setContentFromMarkdown(config.initialMarkdown || "");
      updateEmptyClass(config.initialMarkdown || "");
      post("ready", { markdown: serializeMarkdown() });
      postHeight();
    })();
  </script>
</body>
</html>`;
}

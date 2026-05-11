import { buildDocumentEditorInlineFormatRuntime } from "./documentEditorInlineFormatRuntime";
import { buildDocumentEditorImageRuntime } from "./documentEditorImageRuntime";
import { buildDocumentEditorMentionActivationRuntime } from "./documentEditorMentionActivationRuntime";
import { buildThoughtDocumentEditorConfig } from "./thoughtDocumentEditorConfig";
import { buildDocumentEditorStyles } from "./documentEditorStyles";
import { safeJson } from "./documentEditorSafeJson";
export function buildThoughtDocumentEditorHtml({
  initialMarkdown = "",
  placeholder = "",
  colors = {},
  reading = {},
  readOnly = false,
} = {}) {
  const config = buildThoughtDocumentEditorConfig({
    initialMarkdown,
    placeholder,
    colors,
    reading,
    readOnly,
  });
  const editorEditable = config.readOnly ? "false" : "true";
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />
  <style>${buildDocumentEditorStyles(config)}</style>
</head>
<body>
  <main id="editor" contenteditable="${editorEditable}" spellcheck="false" autocorrect="off" autocapitalize="off" data-placeholder=""></main>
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
      var clickedMentionNode = null;
      var activeBlockNode = null;
      var suppressNextMentionAutoScroll = false;
      var applyingExternalContent = false;
      var imageSourceMap = config.imageSourceMap || {};
      var isReadOnly = !!config.readOnly;
      var isComposing = false;
      var isTransformingSourceBlock = false;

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
        html = html.replace(/==([^=]+)==/g, "<mark>$1</mark>");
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
          var liContent = match[1];
          var taskMatch = liContent.match(/^\\[([x ])\\]\\s?(.*)$/);
          if (taskMatch) {
            var checked = taskMatch[1] === "x";
            html += "<li class=\\"task-item" + (checked ? " task-checked" : "") + "\\" data-checked=\\"" + checked + "\\">" + inlineMarkdownToHtml(taskMatch[2]) + "</li>";
          } else {
            html += "<li>" + inlineMarkdownToHtml(liContent) + "</li>";
          }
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
          match = line.match(/^(#{1,6})\\s+(.*)$/);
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
        if (node.nodeType === Node.TEXT_NODE) return (node.nodeValue || "").replace(/\\u200B/g, "");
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
        if (tag === "MARK") return "==" + text + "==";
        if (tag === "CODE") return "\`" + text + "\`";
        return text;
      }
      function blockToMarkdown(node) {
        if (!node || node.nodeType !== Node.ELEMENT_NODE) return "";
        var tag = node.tagName;

        if (/^H[1-6]$/.test(tag)) {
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
            if (isSourceBlock(li)) return inlineNodeToMarkdown(li).trim();
            if (li.classList && li.classList.contains("task-item")) {
              var checked = li.classList.contains("task-checked") || li.getAttribute("data-checked") === "true";
              return "- [" + (checked ? "x" : " ") + "] " + inlineNodeToMarkdown(li).trim();
            }
            return "- " + inlineNodeToMarkdown(li).trim();
          }).join("\\n");
        }

        if (tag === "OL") {
          return Array.prototype.map.call(node.children, function (li, index) {
            if (isSourceBlock(li)) return inlineNodeToMarkdown(li).trim();
            return String(index + 1) + ". " + inlineNodeToMarkdown(li).trim();
          }).join("\\n");
        }

        return inlineNodeToMarkdown(node).trim();
      }
      function isRootBlockNode(node) {
        return node && node.nodeType === Node.ELEMENT_NODE && /^(P|DIV|H[1-6]|BLOCKQUOTE|PRE|FIGURE|UL|OL|HR)$/.test(node.tagName);
      }
      function normalizeEditorRootBlocks() {
        var child = editor.firstChild;
        var inlineBlock = null;
        var hasRootBlock = false;

        while (child) {
          var next = child.nextSibling;
          if (isRootBlockNode(child)) {
            hasRootBlock = true;
            inlineBlock = null;
          } else if (child.nodeType === Node.TEXT_NODE || child.nodeType === Node.ELEMENT_NODE) {
            if (!inlineBlock) {
              inlineBlock = document.createElement("p");
              editor.insertBefore(inlineBlock, child);
              hasRootBlock = true;
            }
            inlineBlock.appendChild(child);
          } else {
            editor.removeChild(child);
          }
          child = next;
        }

        if (!hasRootBlock) {
          var blank = document.createElement("p");
          blank.appendChild(document.createElement("br"));
          editor.appendChild(blank);
        }

        if (activeBlockNode && !editor.contains(activeBlockNode)) {
          activeBlockNode = null;
        }
      }
      function serializeMarkdown() {
        normalizeEditorRootBlocks();
        var blocks = Array.prototype.filter.call(editor.childNodes, function (node) {
          return isRootBlockNode(node);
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

      function emitContentChanged(force, bypassReadOnly) {
        if (isReadOnly && !bypassReadOnly) {
          updateEmptyClass(lastMarkdown);
          postHeight();
          return;
        }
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
          if (/^(P|DIV|H[1-6]|LI|BLOCKQUOTE|PRE|FIGURE)$/.test(el.tagName)) return el;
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
      function currentBlockTextRange(text, block) {
        block = block || currentBlock(); if (!block) return { start: 0, end: text.length };
        var range = document.createRange(); range.selectNodeContents(editor); range.setEndBefore(block); var start = range.toString().length; return { start: start, end: start + (block.textContent || "").length };
      }
      function rangeForBlockText(block, start, end) {
        var walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT); var current = 0; var range = document.createRange(); var started = false; var node;
        while ((node = walker.nextNode())) { var length = node.nodeValue.length; if (!started && current + length >= start) { range.setStart(node, Math.max(0, start - current)); started = true; } if (started && current + length >= end) { range.setEnd(node, Math.max(0, end - current)); return range; } current += length; } return null;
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
          if (tokenIndex < 0) { var plainRaw = "@" + title; tokenIndex = text.lastIndexOf(plainRaw); tokenLength = plainRaw.length; raw = plainRaw; }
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
      function mentionNodeAtTextOffset(offset) {
        var cursor = Number(offset) || 0; var nodes = editor.querySelectorAll(".mention");
        for (var i = 0; i < nodes.length; i += 1) {
          var range = document.createRange(); range.selectNodeContents(editor); range.setEndBefore(nodes[i]);
          var start = range.toString().length; var end = start + (nodes[i].textContent || "").length;
          if (cursor >= start && cursor < end) return nodes[i];
        }
        return null;
      }
      function mentionTokenAroundOffset(offset) {
        var text = plainText(); var cursor = Math.max(0, Math.min(Number(offset) || 0, text.length)); var block = currentBlock(); if (!block) return null;
        var blockRange = currentBlockTextRange(text, block);
        if (cursor < blockRange.start || cursor > blockRange.end) return null;
        var blockText = text.slice(blockRange.start, blockRange.end); var localCursor = cursor - blockRange.start;
        var bracketMention = bracketMentionAroundOffset(blockText, localCursor);
        if (bracketMention) {
          bracketMention.range = rangeForBlockText(block, bracketMention.atOffset, bracketMention.endOffset); bracketMention.block = block;
          bracketMention.atOffset += blockRange.start; bracketMention.endOffset += blockRange.start; bracketMention.cursor = cursor;
          return mentionNodeAtTextOffset(bracketMention.atOffset) ? null : bracketMention;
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
        if (mentionNodeAtTextOffset(atIndex)) return null;
        var end = atIndex + 1;
        while (end < blockRange.end && text[end] !== "@" && !isMentionBoundaryChar(text[end])) end += 1;
        if (cursor < atIndex + 1 || cursor > end) return null;
        var title = text.slice(atIndex + 1, end);
        if (!title) return null;
        return { query: title, atOffset: atIndex, endOffset: end, cursor: cursor, block: block, range: rangeForBlockText(block, atIndex - blockRange.start, end - blockRange.start) };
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

      function mentionAtOffset(offset) { var mention = mentionTokenAroundOffset(offset); if (!mention || mention.cursor < mention.atOffset + 1 || mention.cursor > mention.endOffset) return null; return mention; }

      function closestMentionNode(node) {
        var el = node && node.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
        while (el && el !== editor) {
          if (el.classList && el.classList.contains("mention")) return el;
          el = el.parentElement;
        }
        return null;
      }

      function selectionMentionNode() { var selection = window.getSelection(); if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) return null; return closestMentionNode(selection.anchorNode); }
      function clickedMentionNodeAtCaret() {
        var selection = window.getSelection(); if (!clickedMentionNode || !selection || selection.rangeCount === 0 || !selection.isCollapsed) return null; var range = selection.getRangeAt(0); var next = clickedMentionNode.nextSibling; return next && range.startContainer === next && range.startOffset <= 1 ? clickedMentionNode : null;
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
        activeMention = null; clickedMentionNode = null; suppressNextMentionAutoScroll = false;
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
        var selectedMentionNode = selectionMentionNode() || clickedMentionNodeAtCaret();
        if (selectedMentionNode) {
          var suppressAutoScroll = selectedMentionNode === clickedMentionNode;
          suppressNextMentionAutoScroll = false;
          activeMention = null;
          var selectedMentionTitle = mentionTitleFromNode(selectedMentionNode);
          var selectedMentionKey = "active:" + selectedMentionTitle + ":selection";
          if (selectedMentionTitle && selectedMentionKey !== lastMentionKey) {
            lastMentionKey = selectedMentionKey;
            post("activeLinkChanged", { activeLink: selectedMentionTitle, suppressAccessoryAutoScroll: suppressAutoScroll });
          }
          return;
        }
        var mention = mentionAtOffset(offsets.end);
        var key;
        if (mention) {
          clickedMentionNode = null;
          activeMention = mention;
          key = "query:" + mention.query + ":" + mention.atOffset + ":" + mention.endOffset;
          var suppressAutoScroll = suppressNextMentionAutoScroll; suppressNextMentionAutoScroll = false;
          if (key !== lastMentionKey) {
            lastMentionKey = key;
            post("mentionQueryChanged", { query: mention.query, suppressAccessoryAutoScroll: suppressAutoScroll });
          }
          return;
        }

        clearMentionState();
      }

      function isSourceBlock(node) {
        return node && node.classList && node.classList.contains("md-source-block");
      }

      function headingLevelFromText(text) {
        var match = String(text || "").match(/^(#{1,6})\\s/);
        return match ? match[1].length : 0;
      }

      function updateSourceBlockClass(block, level) {
        if (!block || !block.classList) return;
        for (var i = 1; i <= 6; i += 1) block.classList.remove("md-source-block-h" + i);
        block.classList.remove("md-source-block-quote");
        if (level) block.classList.add("md-source-block-h" + level);
      }

      function updateSourceBlockClassFromText(block) {
        if (!block) return;
        var text = decodeText(block.textContent || "").replace(/\\u200B/g, "");
        var level = headingLevelFromText(text);
        if (level) {
          updateSourceBlockClass(block, level);
          return;
        }
        updateSourceBlockClass(block, 0);
        if (/^>\\s?/.test(text)) {
          block.classList.add("md-source-block-quote");
        }
      }

      function caretOffsetInBlock(block) {
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || !block || !block.contains(selection.anchorNode)) return 0;
        var range = document.createRange();
        range.selectNodeContents(block);
        range.setEnd(selection.anchorNode, selection.anchorOffset);
        return range.toString().length;
      }

      function sourceMarkdownForBlock(block) {
        if (!block) return "";
        if (block.tagName === "LI") {
          var parent = block.parentNode;
          var content = inlineNodeToMarkdown(block).trim();
          if (block.classList && block.classList.contains("task-item")) {
            var checked = block.classList.contains("task-checked") || block.getAttribute("data-checked") === "true";
            return "- [" + (checked ? "x" : " ") + "] " + content;
          }
          if (parent && parent.tagName === "OL") {
            var index = Array.prototype.indexOf.call(parent.children, block) + 1;
            return String(Math.max(1, index)) + ". " + content;
          }
          return "- " + content;
        }
        return blockToMarkdown(block);
      }

      function sourcePrefixLengthForBlock(block, sourceText) {
        if (!block) return 0;
        if (/^H[1-6]$/.test(block.tagName)) return Number(block.tagName.slice(1)) + 1;
        if (block.tagName === "BLOCKQUOTE") return sourceText.indexOf("> ") === 0 ? 2 : 1;
        if (block.tagName === "LI") {
          var taskMatch = sourceText.match(/^[-*]\\s+\\[[x ]\\]\\s+/);
          if (taskMatch) return taskMatch[0].length;
          var orderedMatch = sourceText.match(/^\\d+\\.\\s+/);
          if (orderedMatch) return orderedMatch[0].length;
          var bulletMatch = sourceText.match(/^[-*]\\s+/);
          if (bulletMatch) return bulletMatch[0].length;
        }
        return 0;
      }

      function activateSourceBlock(block) {
        if (!block || isSourceBlock(block) || /^(PRE|FIGURE)$/.test(block.tagName)) return block;
        isTransformingSourceBlock = true;
        var sourceText = sourceMarkdownForBlock(block);
        var caretOffset = caretOffsetInBlock(block) + sourcePrefixLengthForBlock(block, sourceText);
        var sourceBlock = block.tagName === "LI" ? block : document.createElement("p");
        sourceBlock.classList.add("md-source-block");
        if (sourceBlock !== block) {
          sourceBlock.textContent = sourceText || "";
          replaceElement(block, sourceBlock);
        } else {
          sourceBlock.textContent = sourceText || "";
        }
        updateSourceBlockClassFromText(sourceBlock);
        var textNode = sourceBlock.firstChild || sourceBlock.appendChild(document.createTextNode(""));
        var range = document.createRange();
        range.setStart(textNode, Math.max(0, Math.min(caretOffset, textNode.nodeValue.length)));
        range.collapse(true);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        saveSelection();
        isTransformingSourceBlock = false;
        return sourceBlock;
      }

      function createBlockFromSourceText(text) {
        var match;
        if (!String(text || "").trim()) {
          var blank = document.createElement("p");
          blank.appendChild(document.createElement("br"));
          return blank;
        }
        if (/^---+$/.test(text.trim())) {
          return document.createElement("hr");
        }
        match = text.match(/^(#{1,6})\\s+(.*)$/);
        if (match) {
          var heading = document.createElement("h" + match[1].length);
          heading.innerHTML = inlineMarkdownToHtml(match[2]);
          return heading;
        }
        match = text.match(/^>\\s?(.*)$/);
        if (match) {
          var quote = document.createElement("blockquote");
          quote.innerHTML = inlineMarkdownToHtml(match[1]);
          return quote;
        }
        match = text.match(/^[-*]\\s+\\[([x ])\\]\\s?(.*)$/);
        if (match) {
          var taskList = document.createElement("ul");
          var taskLi = document.createElement("li");
          var checked = match[1] === "x";
          taskLi.className = "task-item" + (checked ? " task-checked" : "");
          taskLi.setAttribute("data-checked", checked);
          taskLi.innerHTML = inlineMarkdownToHtml(match[2]);
          taskList.appendChild(taskLi);
          return taskList;
        }
        match = text.match(/^[-*]\\s+(.*)$/);
        if (match) {
          var ul = document.createElement("ul");
          var li = document.createElement("li");
          li.innerHTML = inlineMarkdownToHtml(match[1]);
          ul.appendChild(li);
          return ul;
        }
        match = text.match(/^\\d+\\.\\s+(.*)$/);
        if (match) {
          var ol = document.createElement("ol");
          var oli = document.createElement("li");
          oli.innerHTML = inlineMarkdownToHtml(match[1]);
          ol.appendChild(oli);
          return ol;
        }
        var p = document.createElement("p");
        p.innerHTML = inlineMarkdownToHtml(text);
        return p;
      }

      function deactivateSourceListItem(block, text) {
        var parent = block.parentNode;
        var match = text.match(/^[-*]\\s+\\[([x ])\\]\\s?(.*)$/);
        if (match && parent && parent.tagName === "UL") {
          var checked = match[1] === "x";
          block.className = "task-item" + (checked ? " task-checked" : "");
          block.setAttribute("data-checked", checked);
          block.innerHTML = inlineMarkdownToHtml(match[2]);
          normalizeMentionSpans();
          return block;
        }
        match = text.match(/^[-*]\\s+(.*)$/);
        if (match && parent && parent.tagName === "UL") {
          block.removeAttribute("class");
          block.removeAttribute("data-checked");
          block.innerHTML = inlineMarkdownToHtml(match[1]);
          normalizeMentionSpans();
          return block;
        }
        match = text.match(/^\\d+\\.\\s+(.*)$/);
        if (match && parent && parent.tagName === "OL") {
          block.removeAttribute("class");
          block.removeAttribute("data-checked");
          block.innerHTML = inlineMarkdownToHtml(match[1]);
          normalizeMentionSpans();
          return block;
        }
        var replacement = createBlockFromSourceText(text);
        if (parent && /^(UL|OL)$/.test(parent.tagName)) {
          parent.parentNode.insertBefore(replacement, parent.nextSibling);
          parent.removeChild(block);
          if (!parent.children.length) parent.parentNode.removeChild(parent);
        } else {
          replaceElement(block, replacement);
        }
        normalizeMentionSpans();
        return replacement;
      }

      function deactivateSourceBlock(block) {
        if (!isSourceBlock(block)) return block;
        isTransformingSourceBlock = true;
        var text = decodeText(block.textContent || "").replace(/\\u200B/g, "");
        var replacement = null;
        if (block.tagName === "LI") {
          replacement = deactivateSourceListItem(block, text);
        } else {
          replacement = createBlockFromSourceText(text);
          replaceElement(block, replacement);
          normalizeMentionSpans();
        }
        isTransformingSourceBlock = false;
        return replacement;
      }

      function exitSourceEditingMode(forceEmit) {
        isComposing = false;
        if (activeBlockNode && isSourceBlock(activeBlockNode)) {
          deactivateSourceBlock(activeBlockNode);
        }
        Array.prototype.forEach.call(editor.querySelectorAll(".md-source-block"), function (node) {
          deactivateSourceBlock(node);
        });
        Array.prototype.forEach.call(editor.querySelectorAll(".active-block"), function (node) {
          node.classList.remove("active-block");
        });
        activeBlockNode = null;
        saveSelection();
        emitContentChanged(!!forceEmit);
      }

      function updateActiveBlock() {
        if (isComposing || isTransformingSourceBlock) return;
        var block = currentBlock();
        if (activeBlockNode && activeBlockNode !== block) {
          if (isSourceBlock(activeBlockNode)) {
            deactivateSourceBlock(activeBlockNode);
          }
        }
        Array.prototype.forEach.call(editor.querySelectorAll(".active-block"), function (node) {
          node.classList.remove("active-block");
        });
        if (block && !/^(PRE|FIGURE)$/.test(block.tagName)) {
          block = activateSourceBlock(block);
          block.classList.add("active-block");
          updateSourceBlockClassFromText(block);
        }
        activeBlockNode = block || null;
        post("selectionChanged", { selection: getSelectionOffsets(), blockTag: block ? block.tagName.toLowerCase() : null });
        emitMentionState();
      }

      function replaceElement(oldNode, newNode) {
        oldNode.parentNode.insertBefore(newNode, oldNode);
        oldNode.parentNode.removeChild(oldNode);
      }

      function placeCursorAtEnd(node) { var range = document.createRange(); range.selectNodeContents(node); range.collapse(false); var selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range); saveSelection(); }
      function placeSelectionRange(range) {
        var selection = window.getSelection(); if (!selection || !range) return false; selection.removeAllRanges(); selection.addRange(range); saveSelection(); updateActiveBlock(); return true;
      }
      function placeCursorAfterMentionNode(node) {
        var next = node.nextSibling; if (!next || next.nodeType !== Node.TEXT_NODE) { next = document.createTextNode(" "); node.parentNode.insertBefore(next, node.nextSibling); } var range = document.createRange(); range.setStart(next, next.nodeValue.charAt(0) === " " ? 1 : 0); range.collapse(true); return placeSelectionRange(range);
      }
${buildDocumentEditorMentionActivationRuntime()}
      function normalizeMarkdownShortcut() {
        var block = currentBlock();
        if (!block || !/^(P|DIV)$/.test(block.tagName)) return false;
        if (isSourceBlock(block)) return false;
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

        match = text.match(/^(#{1,6})\\s+(.*)$/);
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
          var taskMatch = match[1].match(/^\\[([x ])\\]\\s?(.*)$/);
          if (taskMatch) {
            var checked = taskMatch[1] === "x";
            li.className = "task-item" + (checked ? " task-checked" : "");
            li.setAttribute("data-checked", checked);
            li.innerHTML = inlineMarkdownToHtml(taskMatch[2]);
          } else {
            li.innerHTML = inlineMarkdownToHtml(match[1]);
          }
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
        activeBlockNode = null;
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
        var offsets = getSelectionOffsets(); var mention = mentionAtOffset(offsets.end) || activeMention;
        var selection = window.getSelection(); if (!mention || !mention.range || !selection) return; selection.removeAllRanges(); selection.addRange(mention.range);
        var span = document.createElement("span"); var space = document.createTextNode(" "); var fragment = document.createDocumentFragment();
        span.className = "mention"; span.setAttribute("contenteditable", "false"); span.setAttribute("data-title", title); span.setAttribute("data-raw", "@" + title); span.textContent = "@" + title; fragment.appendChild(span); fragment.appendChild(space);
        var range = selection.getRangeAt(0); range.deleteContents(); range.insertNode(fragment); range.setStart(space, 1); range.collapse(true); selection.removeAllRanges(); selection.addRange(range);
        activeMention = null; lastMentionKey = "clear"; post("mentionCleared", { reason: "cursor-outside-token" });
      }

${buildDocumentEditorImageRuntime()}
${buildDocumentEditorInlineFormatRuntime()}

      function replaceCurrentSourceLine(transform) {
        restoreSelection();
        var block = currentBlock();
        if (!block || !isSourceBlock(block)) return false;
        var selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return false;
        var range = selection.getRangeAt(0);
        var offsets = sourceSelectionOffsets(block, range);
        var text = block.textContent || "";
        var nextText = transform(text);
        if (nextText == null || nextText === text) return true;
        var delta = nextText.length - text.length;
        setSourceBlockTextAndCaret(block, nextText, Math.max(0, offsets.end + delta));
        emitContentChanged(true);
        return true;
      }

      function toggleHeading(level) {
        restoreSelection();
        level = Math.min(6, Math.max(1, Number(level) || 2));
        var block = currentBlock();
        if (block && isSourceBlock(block)) {
          return replaceCurrentSourceLine(function (text) {
            var prefix = "#".repeat(level) + " ";
            var match = text.match(/^(#{1,6})\\s+/);
            if (match && match[0] === prefix) return text.slice(match[0].length);
            if (match) return prefix + text.slice(match[0].length);
            return prefix + text;
          });
        }
        var tag = "H" + level;
        if (block && block.tagName === tag) {
          document.execCommand("formatBlock", false, "P");
        } else {
          document.execCommand("formatBlock", false, tag);
        }
      }

      function toggleQuote() {
        restoreSelection();
        var block = currentBlock();
        if (block && isSourceBlock(block)) {
          return replaceCurrentSourceLine(function (text) {
            return /^>\\s?/.test(text) ? text.replace(/^>\\s?/, "") : "> " + text;
          });
        }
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

      function toggleList(kind) {
        restoreSelection();
        var block = currentBlock();
        if (block && isSourceBlock(block)) {
          return replaceCurrentSourceLine(function (text) {
            if (kind === "ordered") {
              if (/^\\d+\\.\\s+/.test(text)) return text.replace(/^\\d+\\.\\s+/, "");
              if (/^[-*]\\s+\\[[x ]\\]\\s*/.test(text)) return text.replace(/^[-*]\\s+\\[[x ]\\]\\s*/, "1. ");
              if (/^[-*]\\s+/.test(text)) return text.replace(/^[-*]\\s+/, "1. ");
              return "1. " + text;
            }
            if (/^[-*]\\s+(?!\\[[x ]\\])/.test(text)) return text.replace(/^[-*]\\s+/, "");
            if (/^\\d+\\.\\s+/.test(text)) return text.replace(/^\\d+\\.\\s+/, "- ");
            if (/^[-*]\\s+\\[[x ]\\]\\s*/.test(text)) return text.replace(/^[-*]\\s+\\[[x ]\\]\\s*/, "- ");
            return "- " + text;
          });
        }
        document.execCommand(kind === "ordered" ? "insertOrderedList" : "insertUnorderedList", false, null);
      }

      function toggleTaskList() {
        restoreSelection();
        var block = currentBlock();
        if (block && isSourceBlock(block)) {
          return replaceCurrentSourceLine(function (text) {
            if (/^[-*]\\s+\\[[x ]\\]\\s*/.test(text)) {
              return text.replace(/^[-*]\\s+\\[[x ]\\]\\s*/, "");
            }
            if (/^\\d+\\.\\s+/.test(text)) return text.replace(/^\\d+\\.\\s+/, "- [ ] ");
            if (/^[-*]\\s+/.test(text)) return text.replace(/^[-*]\\s+/, "- [ ] ");
            return "- [ ] " + text;
          });
        }
        var ul = document.createElement("ul");
        var li = document.createElement("li");
        li.className = "task-item";
        li.setAttribute("data-checked", "false");
        li.appendChild(document.createElement("br"));
        ul.appendChild(li);
        if (block) replaceElement(block, ul);
        placeCursorAtEnd(li);
      }

      function toggleTaskCheck() {
        restoreSelection();
        var block = currentBlock();
        if (block && isSourceBlock(block)) {
          return replaceCurrentSourceLine(function (text) {
            // - [x] → - [ ]
            if (/^[-*]\\s+\\[x\\]/.test(text)) {
              return text.replace(/^([-*]\\s+)\\[x\\]/, "$1[ ]");
            }
            // - [ ] → - [x]
            if (/^[-*]\\s+\\[ \\]/.test(text)) {
              return text.replace(/^([-*]\\s+)\\[ \\]/, "$1[x]");
            }
            // not a task → make it a checked task
            if (/^\\d+\\.\\s+/.test(text)) return text.replace(/^\\d+\\.\\s+/, "- [x] ");
            if (/^[-*]\\s+/.test(text)) return text.replace(/^[-*]\\s+/, "- [x] ");
            return "- [x] " + text;
          });
        }
        // Rendered block: toggle task-checked on LI
        if (block && block.tagName === "LI" && block.classList.contains("task-item")) {
          var wasChecked = block.classList.contains("task-checked");
          if (wasChecked) {
            block.classList.remove("task-checked");
            block.setAttribute("data-checked", "false");
          } else {
            block.classList.add("task-checked");
            block.setAttribute("data-checked", "true");
          }
          emitContentChanged(true);
          return;
        }
        // Not a task item: create a checked one
        var ul = document.createElement("ul");
        var li = document.createElement("li");
        li.className = "task-item task-checked";
        li.setAttribute("data-checked", "true");
        li.appendChild(document.createElement("br"));
        ul.appendChild(li);
        if (block) replaceElement(block, ul);
        placeCursorAtEnd(li);
      }

      function indentBlock() {
        restoreSelection();
        document.execCommand("indent", false, null);
      }

      function outdentBlock() {
        restoreSelection();
        document.execCommand("outdent", false, null);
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
          if (command === "setEditable") {
            var nextEditable = !!payload.editable;
            editor.contentEditable = nextEditable ? "true" : "false";
            isReadOnly = !nextEditable;
            if (!nextEditable) {
              editor.blur();
              exitSourceEditingMode(true);
            }
            return true;
          }
          if (isReadOnly) {
            if (command === "blur") editor.blur();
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
          if (command === "exitSourceEditingMode") {
            exitSourceEditingMode(true);
            return true;
          }
          if (command === "setSelection") {
            setSelectionOffsets(payload.start, payload.end);
            return true;
          }
          if (command === "selectNode") {
            replaceActiveMention(payload.title || "");
          } else if (command === "toggleHeading") {
            toggleHeading(Math.min(6, Math.max(1, payload.level || 2)));
          } else if (command === "toggleBold") {
            applyInlineFormat("strong", "bold");
          } else if (command === "toggleItalic") {
            applyInlineFormat("em", "italic");
          } else if (command === "toggleStrike") {
            applyInlineFormat("s", "strikeThrough");
          } else if (command === "toggleCode") {
            applyInlineCodeFormat();
          } else if (command === "toggleHighlight") {
            applyInlineFormat("mark", "hiliteColor");
          } else if (command === "toggleList") {
            toggleList(payload.kind === "ordered" ? "ordered" : "bullet");
          } else if (command === "toggleTaskList") {
            toggleTaskList();
          } else if (command === "toggleTaskCheck") {
            toggleTaskCheck();
          } else if (command === "toggleQuote") {
            toggleQuote();
          } else if (command === "indentBlock") {
            indentBlock();
          } else if (command === "outdentBlock") {
            outdentBlock();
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
        if (isReadOnly) {
          postHeight();
          return;
        }
        if (isComposing) return;
        normalizeEditorRootBlocks();
        var block = activeBlockNode || currentBlock();
        if (isSourceBlock(block)) updateSourceBlockClassFromText(block);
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
        exitSourceEditingMode(true);
        post("blurred", {});
      });

      editor.addEventListener("compositionstart", function () { isComposing = true; });
      editor.addEventListener("compositionend", function () {
        isComposing = false;
        setTimeout(function () {
          saveSelection();
          updateActiveBlock();
          emitContentChanged(false);
        }, 0);
      });

      function bindKeyboardViewportExit() {
        var viewport = window.visualViewport;
        if (!viewport || !viewport.addEventListener) return;
        var lastViewportHeight = viewport.height || 0;
        viewport.addEventListener("resize", function () {
          var nextHeight = viewport.height || 0;
          var layoutHeight = window.innerHeight || document.documentElement.clientHeight || nextHeight;
          var keyboardLikelyHidden = nextHeight > lastViewportHeight + 80 && nextHeight >= layoutHeight - 24;
          lastViewportHeight = nextHeight;
          if (!keyboardLikelyHidden) return;
          setTimeout(function () {
            if (document.activeElement === editor) exitSourceEditingMode(true);
          }, 0);
        });
      }

      bindImageLongPressEvents();
      bindKeyboardViewportExit();

      document.addEventListener("selectionchange", function () { saveSelection(); updateActiveBlock(); });
      ["touchstart", "pointerdown", "mousedown"].forEach(function (eventName) { editor.addEventListener(eventName, markMentionTouchIntent, true); });
      ["keyup", "compositionend", "mouseup", "touchend"].forEach(function (eventName) {
        editor.addEventListener(eventName, function () { saveSelection(); updateActiveBlock(); });
      });
      editor.addEventListener("click", function (event) {
        // ── Task checkbox click: toggle checked state (works even in readOnly) ──
        var taskLi = event.target && event.target.closest ? event.target.closest("li.task-item") : null;
        if (taskLi && !isSourceBlock(taskLi)) {
          var rect = taskLi.getBoundingClientRect();
          var clickX = event.clientX - rect.left;
          if (clickX < 30) {
            event.preventDefault();
            event.stopPropagation();
            var wasChecked = taskLi.classList.contains("task-checked");
            if (wasChecked) {
              taskLi.classList.remove("task-checked");
              taskLi.setAttribute("data-checked", "false");
            } else {
              taskLi.classList.add("task-checked");
              taskLi.setAttribute("data-checked", "true");
            }
            emitContentChanged(true, true);
            return;
          }
        }
        // ── Non-editable mode: notify RN to enable editing ──
        if (isReadOnly) {
          post("requestEdit", {});
          return;
        }
        var mentionNode = closestMentionNode(event.target);
        if (mentionNode) {
          event.preventDefault(); event.stopPropagation(); activateMentionNode(mentionNode);
          return;
        }
        var clickBlock = closestBlock(event.target);
        if (activeMention?.range && activeMention.block && clickBlock === activeMention.block) {
          event.preventDefault(); event.stopPropagation(); editor.focus(); suppressNextMentionAutoScroll = true; var activeRange = activeMention.range.cloneRange(); activeRange.collapse(false); placeSelectionRange(activeRange); return;
        }
        if (handleImageClick(event)) return;
      });

      editor.addEventListener("paste", function (event) {
        if (isReadOnly) {
          event.preventDefault();
          return;
        }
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

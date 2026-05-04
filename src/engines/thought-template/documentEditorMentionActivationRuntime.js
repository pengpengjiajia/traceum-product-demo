export function buildDocumentEditorMentionActivationRuntime() {
  return `
      function focusEditorWithoutScroll() {
        if (document.activeElement === editor) return;
        try {
          editor.focus({ preventScroll: true });
        } catch (error) {
          editor.focus();
        }
      }

      function activateMentionNode(mentionNode) {
        var title = mentionTitleFromNode(mentionNode);
        clickedMentionNode = mentionNode;
        suppressNextMentionAutoScroll = true;
        if (isReadOnly) {
          if (title && lastMentionKey !== "active:" + title + ":readonly") {
            lastMentionKey = "active:" + title + ":readonly";
            post("activeLinkChanged", { activeLink: title, suppressAccessoryAutoScroll: true });
          }
          return true;
        }
        focusEditorWithoutScroll();
        placeCursorAfterMentionNode(mentionNode);
        var activeMentionKey = "active:" + title + ":selection";
        if (title && lastMentionKey !== activeMentionKey) {
          lastMentionKey = activeMentionKey;
          post("activeLinkChanged", { activeLink: title, suppressAccessoryAutoScroll: true });
        }
        return true;
      }

      function markMentionTouchIntent(event) {
        var mentionNode = closestMentionNode(event.target);
        if (mentionNode) {
          event.preventDefault();
          event.stopPropagation();
          activateMentionNode(mentionNode);
          return;
        }
        var block = closestBlock(event.target);
        if (activeMention?.range && activeMention.block && block === activeMention.block) suppressNextMentionAutoScroll = true;
      }
`;
}

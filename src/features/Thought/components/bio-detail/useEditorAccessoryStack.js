import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import styles, {
  BIO_DETAIL_DOCUMENT_BOTTOM_CLEARANCE,
  BIO_DETAIL_DOCUMENT_TOP_CLEARANCE,
  BIO_DETAIL_KEYBOARD_ACCESSORY_CLEARANCE,
  BIO_DETAIL_MENTION_ACTION_CLEARANCE,
  BIO_DETAIL_MENTION_PANEL_GAP,
  BIO_DETAIL_MENTION_SUGGESTIONS_CLEARANCE,
  BIO_DETAIL_MENTION_TOOLBAR_OVERLAP,
} from "../../screens/BioDetailScreen.styles";

const shouldUpdateMeasuredHeight = (previousHeight, nextHeight) =>
  Math.abs((previousHeight || 0) - (nextHeight || 0)) > 2;

export default function useEditorAccessoryStack({
  keyboardVisible,
  mentionState,
  toolbarContent,
  onScroll,
}) {
  const [mentionPanelHeight, setMentionPanelHeight] = useState(0);
  const [markdownToolbarHeight, setMarkdownToolbarHeight] = useState(0);
  const [stableDocumentHeight, setStableDocumentHeight] = useState(0);
  const showMentionSuggestions = Boolean(mentionState?.showSuggestions);
  const suppressAccessoryAutoScroll = Boolean(mentionState?.suppressAccessoryAutoScroll);
  const hasSuggestionRows =
    showMentionSuggestions && Array.isArray(mentionState?.suggestions) &&
    mentionState.suggestions.length > 0;
  const showMentionAssistPanel = showMentionSuggestions || Boolean(toolbarContent);
  const mentionActionClearance = toolbarContent
    ? BIO_DETAIL_MENTION_ACTION_CLEARANCE
    : 0;
  const mentionSuggestionsClearance = hasSuggestionRows
    ? BIO_DETAIL_MENTION_SUGGESTIONS_CLEARANCE
    : 0;
  const mentionFallbackClearance = showMentionAssistPanel
    ? mentionActionClearance +
      mentionSuggestionsClearance +
      BIO_DETAIL_MENTION_PANEL_GAP
    : 0;
  const keyboardAccessoryClearance = keyboardVisible
    ? markdownToolbarHeight || BIO_DETAIL_KEYBOARD_ACCESSORY_CLEARANCE
    : 0;
  const mentionPanelClearance = showMentionAssistPanel
    ? mentionPanelHeight || mentionFallbackClearance
    : 0;
  const suppressMentionLayoutShift =
    suppressAccessoryAutoScroll && showMentionAssistPanel;
  const effectiveMentionPanelClearance = suppressMentionLayoutShift
    ? 0
    : mentionPanelClearance;
  const bottomAccessoryClearance =
    keyboardAccessoryClearance +
    effectiveMentionPanelClearance;
  const scrollRef = useRef(null);
  const scrollYRef = useRef(0);
  const lockedAccessoryScrollYRef = useRef(null);
  const suppressAccessoryAutoScrollRef = useRef(false);
  const previousBottomAccessoryClearanceRef = useRef(0);

  if (suppressMentionLayoutShift && lockedAccessoryScrollYRef.current == null) {
    lockedAccessoryScrollYRef.current = scrollYRef.current;
  } else if (!suppressMentionLayoutShift) {
    lockedAccessoryScrollYRef.current = null;
  }

  suppressAccessoryAutoScrollRef.current = suppressAccessoryAutoScroll;

  const documentContentStyle = useMemo(
    () => [
      styles.scrollPadTop,
      {
        paddingTop: BIO_DETAIL_DOCUMENT_TOP_CLEARANCE,
        paddingBottom: BIO_DETAIL_DOCUMENT_BOTTOM_CLEARANCE,
        minHeight: stableDocumentHeight || undefined,
      },
    ],
    [stableDocumentHeight],
  );

  const documentScrollInsets = useMemo(
    () => ({
      bottom: bottomAccessoryClearance,
      left: 0,
      right: 0,
      top: 0,
    }),
    [bottomAccessoryClearance],
  );

  const mentionAssistOverlayStyle = useMemo(
    () => [
      styles.mentionAssistOverlay,
      {
        bottom: Math.max(
          0,
          keyboardAccessoryClearance - BIO_DETAIL_MENTION_TOOLBAR_OVERLAP,
        ),
      },
    ],
    [keyboardAccessoryClearance],
  );

  useEffect(() => {
    const previousClearance = previousBottomAccessoryClearanceRef.current;
    previousBottomAccessoryClearanceRef.current = bottomAccessoryClearance;
    const delta = bottomAccessoryClearance - previousClearance;

    if (!keyboardVisible || suppressAccessoryAutoScroll || delta <= 0) return undefined;
    const isNearDocumentTop = scrollYRef.current <= BIO_DETAIL_DOCUMENT_TOP_CLEARANCE;
    if (isNearDocumentTop) return undefined;

    const nextScrollY = scrollYRef.current + delta + 12;
    const scrollAboveAccessoryStack = () => {
      if (suppressAccessoryAutoScrollRef.current) return;
      scrollRef.current?.scrollTo?.({
        y: nextScrollY,
        animated: true,
      });
    };

    requestAnimationFrame(() => {
      scrollAboveAccessoryStack();
    });

    const timer = setTimeout(scrollAboveAccessoryStack, 80);
    return () => clearTimeout(timer);
  }, [bottomAccessoryClearance, keyboardVisible, suppressAccessoryAutoScroll]);

  useEffect(() => {
    if (!suppressMentionLayoutShift) return undefined;
    const lockedScrollY = lockedAccessoryScrollYRef.current;
    if (lockedScrollY == null) return undefined;

    const restoreMentionScrollPosition = () => {
      scrollRef.current?.scrollTo?.({
        y: lockedScrollY,
        animated: false,
      });
    };

    requestAnimationFrame(restoreMentionScrollPosition);
    const timer = setTimeout(restoreMentionScrollPosition, 80);
    const lateTimer = setTimeout(restoreMentionScrollPosition, 180);
    return () => {
      clearTimeout(timer);
      clearTimeout(lateTimer);
    };
  }, [bottomAccessoryClearance, suppressMentionLayoutShift]);

  const handleDocumentScroll = useCallback(
    (event) => {
      const y = event?.nativeEvent?.contentOffset?.y || 0;
      if (suppressMentionLayoutShift && lockedAccessoryScrollYRef.current != null) {
        const lockedScrollY = lockedAccessoryScrollYRef.current;
        if (Math.abs(y - lockedScrollY) > 1) {
          requestAnimationFrame(() => {
            scrollRef.current?.scrollTo?.({
              y: lockedScrollY,
              animated: false,
            });
          });
        }
        scrollYRef.current = lockedScrollY;
        return;
      }
      scrollYRef.current = y;
      onScroll?.(event);
    },
    [onScroll, suppressMentionLayoutShift],
  );

  const handleDocumentLayout = useCallback(
    (event) => {
      if (keyboardVisible) return;
      const nextHeight = Math.ceil(event?.nativeEvent?.layout?.height || 0);
      if (nextHeight <= 0) return;
      setStableDocumentHeight((prev) =>
        shouldUpdateMeasuredHeight(prev, nextHeight) ? nextHeight : prev,
      );
    },
    [keyboardVisible],
  );

  const handleMentionPanelLayout = useCallback((event) => {
    const nextHeight = Math.ceil(event?.nativeEvent?.layout?.height || 0);
    setMentionPanelHeight((prev) =>
      shouldUpdateMeasuredHeight(prev, nextHeight) ? nextHeight : prev,
    );
  }, []);

  const handleMarkdownToolbarLayout = useCallback((event) => {
    const nextHeight = Math.ceil(event?.nativeEvent?.layout?.height || 0);
    setMarkdownToolbarHeight((prev) =>
      shouldUpdateMeasuredHeight(prev, nextHeight) ? nextHeight : prev,
    );
  }, []);

  return {
    scrollRef,
    documentContentStyle,
    documentScrollInsets,
    mentionAssistOverlayStyle,
    handleDocumentLayout,
    handleDocumentScroll,
    handleMentionPanelLayout,
    handleMarkdownToolbarLayout,
    showMentionAssistPanel,
    showMentionSuggestions,
  };
}

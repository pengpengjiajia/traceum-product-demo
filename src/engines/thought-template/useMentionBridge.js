import { useCallback, useEffect, useRef } from "react";

import { searchNodes } from "@shared/database";

export const EMPTY_MENTION_STATE = {
  showSuggestions: false,
  query: "",
  suggestions: [],
  groupedSuggestions: {},
  activeLink: null,
  activeLinkNode: null,
};

export const MENTION_SEARCH_DEBOUNCE_MS = 120;
const MENTION_TYPE_ORDER = {
  thought: 0,
  item: 1,
  goal: 2,
  project: 3,
  habit: 4,
  stage: 5,
  category: 6,
};

const normalizeMentionText = (value) => String(value || "").trim().toLowerCase();

const isExactTitleMatch = (item, title) =>
  normalizeMentionText(item?.title) === normalizeMentionText(title);

const mentionTypeKey = (item) => {
  if (!item) return "";
  return item.type === "plan" ? item.subtype : item.type;
};

const mentionResultKey = (item) =>
  [item?.type, item?.subtype || "", item?.id || "", item?.title || ""].join(":");

export function rankMentionSuggestions(results, query) {
  const normalizedQuery = normalizeMentionText(query);
  const seen = new Set();
  const list = [];

  (Array.isArray(results) ? results : []).forEach((item) => {
    if (!item?.title) return;
    const key = mentionResultKey(item);
    if (seen.has(key)) return;
    seen.add(key);
    list.push(item);
  });

  return list.sort((a, b) => {
    const aTitle = normalizeMentionText(a.title);
    const bTitle = normalizeMentionText(b.title);
    const rankTitle = (title) => {
      if (!normalizedQuery) return 3;
      if (title === normalizedQuery) return 0;
      if (title.startsWith(normalizedQuery)) return 1;
      if (title.includes(normalizedQuery)) return 2;
      return 3;
    };
    const titleRank = rankTitle(aTitle) - rankTitle(bTitle);
    if (titleRank !== 0) return titleRank;

    const typeRank =
      (MENTION_TYPE_ORDER[mentionTypeKey(a)] ?? 99) -
      (MENTION_TYPE_ORDER[mentionTypeKey(b)] ?? 99);
    if (typeRank !== 0) return typeRank;

    const lengthRank = String(a.title || "").length - String(b.title || "").length;
    if (lengthRank !== 0) return lengthRank;

    return String(a.title || "").localeCompare(String(b.title || ""), "zh-Hans");
  });
}

export async function searchMentionCandidates(query, options = {}) {
  const searchText = String(query || "");
  if (!searchText.trim()) return [];

  const results = await searchNodes(searchText);
  const ignoreTitle = options?.ignoreTitle;
  const filteredResults = ignoreTitle
    ? (Array.isArray(results) ? results : []).filter(
        (item) => !isExactTitleMatch(item, ignoreTitle),
      )
    : results;

  return rankMentionSuggestions(filteredResults, searchText);
}

export function findExactMentionMatch(results, query) {
  return (Array.isArray(results) ? results : []).find((item) =>
    isExactTitleMatch(item, query),
  );
}

export function buildMentionState({
  query = "",
  results = [],
  activeLink = null,
  activeLinkNode = null,
  showSuggestions = false,
  suppressAccessoryAutoScroll = false,
}) {
  const rankedSuggestions = Array.isArray(results) ? results : [];
  const activeTitle = activeLink || activeLinkNode?.title || null;
  return {
    showSuggestions,
    query,
    suggestions: rankedSuggestions,
    groupedSuggestions: groupMentionSuggestions(rankedSuggestions),
    activeLink: activeTitle,
    activeLinkNode: activeLinkNode || null,
    suppressAccessoryAutoScroll,
  };
}

export function groupMentionSuggestions(results) {
  const grouped = {};
  if (!Array.isArray(results)) return grouped;

  results.forEach((item) => {
    if (!item) return;
    const key = mentionTypeKey(item);
    if (!key) return;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(item);
  });
  return grouped;
}

export function getMentionToolbarContent(mentionState) {
  const activeNode = mentionState?.activeLinkNode;
  const activeTitle = activeNode?.title || mentionState?.activeLink;
  if (activeTitle) {
    return { type: "jump", query: activeTitle, node: activeNode || null };
  }
  if (mentionState?.showSuggestions && mentionState?.query) {
    return { type: "create", query: mentionState.query };
  }
  return null;
}

export default function useMentionBridge({
  ignoreTitle,
  onMentionStateChange,
}) {
  const mentionSeqRef = useRef(0);
  const mentionTimerRef = useRef(null);

  const emitMentionState = useCallback(
    (nextState) => {
      onMentionStateChange?.(nextState);
    },
    [onMentionStateChange],
  );

  const clearMentionSearch = useCallback(() => {
    mentionSeqRef.current += 1;
    if (mentionTimerRef.current) {
      clearTimeout(mentionTimerRef.current);
      mentionTimerRef.current = null;
    }
  }, []);

  const clearMentionState = useCallback(
    (payload = {}) => {
      const reason = payload?.reason;
      if (reason === "selection-unavailable" || reason === "layout-jitter") return;
      clearMentionSearch();
      emitMentionState(EMPTY_MENTION_STATE);
    },
    [clearMentionSearch, emitMentionState],
  );

  const handleMentionQuery = useCallback(
    (query, options = {}) => {
      const searchText = String(query || "");
      const suppressAccessoryAutoScroll = Boolean(options?.suppressAccessoryAutoScroll);
      const requestId = mentionSeqRef.current + 1;
      mentionSeqRef.current = requestId;
      if (mentionTimerRef.current) {
        clearTimeout(mentionTimerRef.current);
      }

      emitMentionState({
        showSuggestions: true,
        query: searchText,
        suggestions: [],
        groupedSuggestions: {},
        activeLink: null,
        activeLinkNode: null,
        suppressAccessoryAutoScroll,
      });

      if (!searchText.trim()) return;

      mentionTimerRef.current = setTimeout(async () => {
        let rankedResults = [];
        try {
          rankedResults = await searchMentionCandidates(searchText, { ignoreTitle });
        } catch (error) {
          console.warn("[ThoughtDocumentEditor] searchNodes error:", error);
        }

        if (mentionSeqRef.current !== requestId) return;

        const exactQueryMatch = findExactMentionMatch(rankedResults, searchText);

        emitMentionState(buildMentionState({
          showSuggestions: true,
          query: searchText,
          results: rankedResults,
          activeLink: exactQueryMatch?.title || null,
          activeLinkNode: exactQueryMatch || null,
          suppressAccessoryAutoScroll,
        }));
      }, MENTION_SEARCH_DEBOUNCE_MS);
    },
    [emitMentionState, ignoreTitle],
  );

  const handleActiveLink = useCallback(
    async (activeLink, options = {}) => {
      const title = String(activeLink || "").trim();
      const suppressAccessoryAutoScroll = Boolean(options?.suppressAccessoryAutoScroll);
      if (!title) {
        clearMentionState();
        return;
      }

      clearMentionSearch();
      const requestId = mentionSeqRef.current + 1;
      mentionSeqRef.current = requestId;

      emitMentionState({
        showSuggestions: false,
        query: title,
        suggestions: [],
        groupedSuggestions: {},
        activeLink: title,
        activeLinkNode: null,
        suppressAccessoryAutoScroll,
      });

      let rankedResults = [];
      try {
        rankedResults = await searchMentionCandidates(title, { ignoreTitle });
      } catch (error) {
        console.warn("[ThoughtDocumentEditor] active link search error:", error);
      }

      if (mentionSeqRef.current !== requestId) return;

      const exactMatch = findExactMentionMatch(rankedResults, title);

      emitMentionState({
        showSuggestions: false,
        query: title,
        suggestions: [],
        groupedSuggestions: {},
        activeLink: exactMatch?.title || title,
        activeLinkNode: exactMatch || null,
        suppressAccessoryAutoScroll,
      });
    },
    [clearMentionSearch, clearMentionState, emitMentionState, ignoreTitle],
  );

  useEffect(
    () => () => {
      clearMentionSearch();
    },
    [clearMentionSearch],
  );

  return {
    handleMentionQuery,
    handleActiveLink,
    handleMentionCleared: clearMentionState,
  };
}

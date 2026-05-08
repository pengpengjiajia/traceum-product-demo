/**
 * ImportCardModal — 搜索并导入已有卡片到白板
 *
 * 支持五种类型：想法 | 实体 | 目标 | 项目 | 行动
 * 输入搜索词时复用 @ 提及的 searchMentionCandidates 全局搜索，
 * 白板侧只过滤可导入类型和已导入节点。
 */

import React, { useState, useCallback, useEffect, useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Alert,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  importCardToBoard,
  importItemToBoard,
  importPlanToBoard,
  upsertPlanningCardProjection,
} from "@shared/database";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import BottomSheet from "@shared/components/ui/BottomSheet";
import Bounceable from "@shared/components/ui/Bounceable";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { useLanguage } from "@shared/i18n";
import { getNodeTypeLabel } from "@shared/i18n/domainLabels";
import { getTodayDate } from "@shared/utils/date";
import {
  MENTION_SEARCH_DEBOUNCE_MS,
  searchMentionCandidates,
} from "@engines/thought-template/useMentionBridge";

const IMPORT_SEARCH_DEBOUNCE_MS = MENTION_SEARCH_DEBOUNCE_MS;
const IMPORT_SHEET_HEIGHT_RATIO = 0.46;
const IMPORTABLE_NODE_TYPES = new Set(["thought", "item", "goal", "project", "habit"]);
const PLAN_NODE_TYPES = new Set(["goal", "project", "habit"]);
const PANORAMA_NODE_TYPES = new Set(["thought", "item", "goal", "project"]);
const FINAL_PLAN_STATUSES = new Set(["done", "farewell"]);

const TYPE_CONFIG = {
  thought: { fallback: "想法" },
  item: { fallback: "实体" },
  goal: { fallback: "目标" },
  project: { fallback: "项目" },
  habit: { fallback: "行动" },
};

const getNodeType = (item) => {
  if (!item) return null;
  if (item.type === "plan") return item.subtype || null;
  if (item.type === "entity") return "item";
  if (item.type === "action") return "habit";
  return item.type || null;
};

const getBoardCardKey = (item) => {
  const nodeType = getNodeType(item);
  if (!item?.id || !nodeType) return "";
  if (nodeType === "item") return `entity_${item.id}`;
  if (nodeType === "goal" || nodeType === "project" || nodeType === "habit") {
    return `plan_${item.id}`;
  }
  return String(item.id);
};

const getResultKey = (item) => `${getNodeType(item) || "unknown"}_${item?.id}`;

const isNodeTypeAllowedForBoard = (nodeType, boardType) => {
  if (!IMPORTABLE_NODE_TYPES.has(nodeType)) return false;
  if (boardType === "panorama") return PANORAMA_NODE_TYPES.has(nodeType);
  return true;
};

const isWithinPlanningWindow = (item, todayStr) => {
  const startDate = String(item?.start_date || "").trim();
  const endDate = String(item?.end_date || "").trim();
  if (startDate && startDate > todayStr) return false;
  if (endDate && endDate < todayStr) return false;
  return true;
};

const isCurrentPlanningNode = (item, todayStr) => {
  const status = String(item?.status || "").trim();
  if (FINAL_PLAN_STATUSES.has(status)) return false;
  return isWithinPlanningWindow(item, todayStr);
};

const isItemAllowedForBoard = (item, boardType, todayStr) => {
  const nodeType = getNodeType(item);
  if (!isNodeTypeAllowedForBoard(nodeType, boardType)) return false;
  if (boardType === "panorama" && PLAN_NODE_TYPES.has(nodeType)) {
    return isCurrentPlanningNode(item, todayStr);
  }
  return true;
};

const ImportCardModal = ({
  visible,
  onClose,
  boardId,
  boardType = "thought",
  existingCardIds = [],
  onImported,
}) => {
  const { height: windowHeight } = useWindowDimensions();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const inputRef = useRef(null);
  const searchSeqRef = useRef(0);
  const searchTimerRef = useRef(null);
  const ac = useAdaptiveColors("schedule");
  const { t } = useLanguage();
  const existingCardIdsKey = existingCardIds.map((id) => String(id)).join("|");
  const existingCardIdSet = useMemo(
    () => new Set(existingCardIdsKey ? existingCardIdsKey.split("|") : []),
    [existingCardIdsKey],
  );

  const filterAlreadyImported = useCallback(
    (items) => {
      const todayStr = getTodayDate();
      return (Array.isArray(items) ? items : []).filter((item) => {
        if (!isItemAllowedForBoard(item, boardType, todayStr)) return false;
        return !existingCardIdSet.has(getBoardCardKey(item));
      });
    },
    [boardType, existingCardIdSet],
  );

  const sheetBodyHeight = useMemo(
    () => Math.round(windowHeight * IMPORT_SHEET_HEIGHT_RATIO),
    [windowHeight],
  );

  // 输入后只走 @ 提及同源的全局搜索；空输入不展示默认列表。
  const loadData = useCallback(
    async (text) => {
      try {
        const queryText = String(text || "").trim();
        if (!queryText) return [];
        const nodes = await searchMentionCandidates(queryText);
        return filterAlreadyImported(nodes);
      } catch (e) {
        console.error("ImportCardModal loadData error:", e);
        return [];
      }
    },
    [filterAlreadyImported],
  );

  useEffect(() => {
    if (!visible) {
      searchSeqRef.current += 1;
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
        searchTimerRef.current = null;
      }
      setResults([]);
      return undefined;
    }

    const requestId = searchSeqRef.current + 1;
    searchSeqRef.current = requestId;
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }

    const queryText = query.trim();
    if (!queryText) {
      setResults([]);
      return undefined;
    }

    searchTimerRef.current = setTimeout(async () => {
      const nextResults = await loadData(queryText);
      if (searchSeqRef.current === requestId) {
        setResults(nextResults);
      }
    }, IMPORT_SEARCH_DEBOUNCE_MS);

    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
        searchTimerRef.current = null;
      }
    };
  }, [visible, query, loadData]);

  useEffect(() => {
    if (visible) {
      setQuery("");
      setResults([]);
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [visible]);

  const handleSelect = useCallback(
    async (item) => {
      try {
        const x = 900 + Math.random() * 200;
        const y = 900 + Math.random() * 200;
        const nodeType = getNodeType(item);

        switch (nodeType) {
          case "thought":
            {
              const success = await importCardToBoard(item.id, boardId, x, y);
              if (!success) {
                throw new Error("importCardToBoard returned false");
              }
            }
            break;
          case "item": {
            const success = await importItemToBoard(item.id, boardId, x, y);
            if (!success) {
              throw new Error("importItemToBoard returned false");
            }
            break;
          }
          case "goal":
          case "project":
          case "habit": {
            const success =
              boardType === "panorama"
                ? await upsertPlanningCardProjection(boardId, item.id, x, y)
                : await importPlanToBoard(item.id, boardId, x, y);
            if (!success) {
              throw new Error("plan import returned false");
            }
            break;
          }
          default:
            throw new Error(`Unsupported import node type: ${nodeType || "unknown"}`);
        }

        onImported?.();
        onClose();
      } catch (e) {
        console.error("ImportCardModal handleSelect error:", e);
        Alert.alert(
          t("whiteboard.import.failedTitle", "导入失败"),
          t("whiteboard.import.failedMessage", "卡片暂时无法导入白板，请稍后再试。"),
        );
      }
    },
    [boardId, boardType, onImported, onClose, t],
  );

  const getItemInfo = useCallback(
    (item) => {
      const nodeType = getNodeType(item);
      const typeLabel = getNodeTypeLabel(nodeType, t) || TYPE_CONFIG[nodeType]?.fallback || "";
      switch (nodeType) {
        case "thought": {
          const preview = item.content
            ? item.content
                .replace(/<[^>]*>/g, "")
                .replace(/[#*\n]/g, " ")
                .trim()
                .slice(0, 50)
            : "";
          return { title: item.title || t("common.untitled", "无题"), preview };
        }
        case "item":
          return {
            title: item.title || t("whiteboard.import.unnamedEntity", "无名实体"),
            preview: item.subtitle || item.status || typeLabel,
          };
        case "goal":
          return {
            title: item.title || t("whiteboard.import.unnamedGoal", "未命名目标"),
            preview: item.status === "done" ? t("common.done", "已完成") : typeLabel,
          };
        case "project":
          return {
            title: item.title || t("whiteboard.import.unnamedProject", "未命名项目"),
            preview: item.status === "done" ? t("common.done", "已完成") : typeLabel,
          };
        case "habit":
          return {
            title: item.title || t("whiteboard.import.unnamedAction", "未命名行动"),
            preview: item.status === "done" ? t("common.done", "已完成") : typeLabel,
          };
        default:
          return { title: item.title || "", preview: "" };
      }
    },
    [t],
  );

  const hasQuery = query.trim().length > 0;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      height={IMPORT_SHEET_HEIGHT_RATIO}
      showGrabber={true}
    >
      <View style={[styles.sheetBody, { height: sheetBodyHeight }]}>
        {/* 标题栏 */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: ac.text1 }]}>
            {t("whiteboard.import.title", "导入卡片")}
          </Text>
          <ToolbarIconButton onPress={onClose} icon="close" color={ac.text3} />
        </View>

        {/* 搜索框 */}
        <View
          style={[
            styles.searchBar,
            { backgroundColor: ac.isDark ? "rgba(255,255,255,0.06)" : "#F4F5F9" },
          ]}
        >
          <Ionicons name="search" size={18} color="#9CA3AF" style={{ marginRight: 8 }} />
          <TextInput
            ref={inputRef}
            style={[styles.searchInput, { color: ac.text1 }]}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            selectionColor={ac.text1}
          />
          {query.length > 0 && (
            <InlineIconButton
              onPress={() => setQuery("")}
              icon="close-circle"
              size={20}
              iconSize={18}
              color="#C7C7CC"
            />
          )}
        </View>

        {/* 结果列表 */}
        <FlatList
          data={results}
          keyExtractor={getResultKey}
          style={styles.listContainer}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={10}
          maxToRenderPerBatch={5}
          ListEmptyComponent={
            hasQuery ? (
              <Text style={styles.empty}>
                {t("whiteboard.import.empty", "没有找到匹配的内容")}
              </Text>
            ) : null
          }
          renderItem={({ item }) => {
            const info = getItemInfo(item);
            return (
              <Bounceable
                onPress={() => handleSelect(item)}
                contentStyle={[
                  styles.resultItem,
                  { borderBottomColor: ac.isDark ? "rgba(255,255,255,0.06)" : "#F4F5F9" },
                ]}
              >
                <View style={styles.flex1}>
                  <Text style={[styles.resultTitle, { color: ac.text1 }]} numberOfLines={1}>
                    {info.title}
                  </Text>
                  {info.preview ? (
                    <Text
                      style={[styles.resultPreview, { color: ac.text3 }]}
                      numberOfLines={1}
                    >
                      {info.preview}
                    </Text>
                  ) : null}
                </View>
                <Ionicons
                  name="add-circle-outline"
                  size={22}
                  color={ac.text3}
                />
              </Bounceable>
            );
          }}
        />
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  sheetBody: {
    width: "100%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  headerTitle: { fontSize: 17, fontWeight: "600" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 10,
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 15 },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  resultTitle: { fontSize: 15, fontWeight: "600", marginBottom: 2 },
  resultPreview: { fontSize: 13 },
  empty: { textAlign: "center", color: "#8E8E93", marginTop: 40, fontSize: 15 },
  flex1: { flex: 1 },
  listContainer: { flex: 1 },
  listContent: { paddingBottom: 20 },
});

export default ImportCardModal;

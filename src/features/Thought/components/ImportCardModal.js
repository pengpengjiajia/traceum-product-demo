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
  Keyboard,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  searchThoughts,
  importCardToBoard,
  importItemToBoard,
  importPlanToBoard,
  upsertPlanningCardProjection,
  searchImportableItems,
} from "@shared/database";
import { getAllGoals } from "@shared/database/plans/projects";
import { getAllPlans } from "@shared/database/plans/planCrud";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import BottomSheet from "@shared/components/ui/BottomSheet";
import Bounceable from "@shared/components/ui/Bounceable";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { getTodayDate } from "@shared/utils/date";
import {
  MENTION_SEARCH_DEBOUNCE_MS,
  searchMentionCandidates,
} from "@engines/thought-template/useMentionBridge";

const TABS = [
  { key: "thought", label: "想法", icon: "bulb-outline", color: "#007AFF" },
  { key: "entity", label: "实体", icon: "cube-outline", color: "#1C1C1E" },
  { key: "goal", label: "目标", icon: "flag-outline", color: "#8B5CF6" },
  { key: "project", label: "项目", icon: "layers-outline", color: "#3B82F6" },
  { key: "action", label: "行动", icon: "flash-outline", color: "#10B981" },
];

const IMPORT_SEARCH_DEBOUNCE_MS = MENTION_SEARCH_DEBOUNCE_MS;
const IMPORT_SHEET_HEIGHT_RATIO = 0.66;
const IMPORT_SHEET_MIN_VISIBLE_HEIGHT = 300;
const IMPORTABLE_NODE_TYPES = new Set(["thought", "item", "goal", "project", "habit"]);
const PLAN_NODE_TYPES = new Set(["goal", "project", "habit"]);
const PANORAMA_NODE_TYPES = new Set(["thought", "item", "goal", "project"]);
const FINAL_PLAN_STATUSES = new Set(["done", "farewell"]);

const TYPE_CONFIG = {
  thought: TABS[0],
  item: TABS[1],
  goal: TABS[2],
  project: TABS[3],
  habit: TABS[4],
};

const TAB_TO_NODE_TYPE = {
  thought: "thought",
  entity: "item",
  goal: "goal",
  project: "project",
  action: "habit",
};

const getNodeType = (item) => {
  if (!item) return null;
  if (item.type === "plan") return item.subtype || null;
  if (item.type === "entity") return "item";
  if (item.type === "action") return "habit";
  return item.type || null;
};

const normalizeScopedResult = (item, tab) => {
  const nodeType = TAB_TO_NODE_TYPE[tab];
  if (!item || !nodeType) return item;
  if (nodeType === "thought") return { ...item, type: "thought", subtype: null };
  if (nodeType === "item") return { ...item, type: "item", subtype: null };
  return { ...item, type: "plan", subtype: nodeType };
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
  initialTab = "thought",
  existingCardIds = [],
  onImported,
}) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState("thought");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const inputRef = useRef(null);
  const searchSeqRef = useRef(0);
  const searchTimerRef = useRef(null);
  const ac = useAdaptiveColors("schedule");
  const visibleTabs = useMemo(
    () =>
      TABS.filter((tab) =>
        isNodeTypeAllowedForBoard(TAB_TO_NODE_TYPE[tab.key], boardType),
      ),
    [boardType],
  );
  const fallbackTab = visibleTabs[0]?.key || "thought";
  const effectiveInitialTab = visibleTabs.some((tab) => tab.key === initialTab)
    ? initialTab
    : fallbackTab;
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

  const sheetBodyHeight = useMemo(() => {
    const defaultHeight = Math.round(windowHeight * IMPORT_SHEET_HEIGHT_RATIO);
    if (!keyboardHeight) {
      return defaultHeight;
    }

    const availableHeight =
      windowHeight - keyboardHeight - (insets.top || 20) - 16;
    return Math.max(
      IMPORT_SHEET_MIN_VISIBLE_HEIGHT,
      Math.min(defaultHeight, availableHeight),
    );
  }, [insets.top, keyboardHeight, windowHeight]);

  // 搜索/加载数据
  const loadData = useCallback(
    async (tab, text) => {
      try {
        const queryText = String(text || "").trim();
        if (queryText) {
          const nodes = await searchMentionCandidates(queryText);
          return filterAlreadyImported(nodes);
        }

        let data = [];
        switch (tab) {
          case "thought": {
            const all = await searchThoughts("");
            data = all.map((item) => normalizeScopedResult(item, tab));
            break;
          }
          case "entity": {
            const items = await searchImportableItems("", 50);
            data = items.map((item) => normalizeScopedResult(item, tab));
            break;
          }
          case "goal": {
            const goals = await getAllGoals();
            data = goals.map((item) => normalizeScopedResult(item, tab));
            break;
          }
          case "project": {
            const all = await getAllPlans();
            data = all
              .filter((item) => item.type === "project")
              .map((item) => normalizeScopedResult(item, tab));
            break;
          }
          case "action": {
            const all = await getAllPlans();
            data = all
              .filter((item) => item.type === "habit")
              .map((item) => normalizeScopedResult(item, tab));
            break;
          }
        }
        return filterAlreadyImported(data);
      } catch (e) {
        console.error("ImportCardModal loadData error:", e);
        return [];
      }
    },
    [filterAlreadyImported],
  );

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", (event) => {
      setKeyboardHeight(event.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      searchSeqRef.current += 1;
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
        searchTimerRef.current = null;
      }
      return undefined;
    }

    const requestId = searchSeqRef.current + 1;
    searchSeqRef.current = requestId;
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }

    const delay = query.trim() ? IMPORT_SEARCH_DEBOUNCE_MS : 0;
    searchTimerRef.current = setTimeout(async () => {
      const nextResults = await loadData(activeTab, query);
      if (searchSeqRef.current === requestId) {
        setResults(nextResults);
      }
    }, delay);

    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
        searchTimerRef.current = null;
      }
    };
  }, [visible, activeTab, query, loadData]);

  useEffect(() => {
    if (visible) {
      setQuery("");
      setActiveTab(effectiveInitialTab);
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [effectiveInitialTab, visible]);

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
        Alert.alert("导入失败", "卡片暂时无法导入白板，请稍后再试。");
      }
    },
    [boardId, boardType, onImported, onClose],
  );

  const getItemInfo = useCallback(
    (item) => {
      const nodeType = getNodeType(item);
      switch (nodeType) {
        case "thought": {
          const preview = item.content
            ? item.content
                .replace(/<[^>]*>/g, "")
                .replace(/[#*\n]/g, " ")
                .trim()
                .slice(0, 50)
            : "";
          return { title: item.title || "无题", preview };
        }
        case "item":
          return {
            title: item.title || "无名实体",
            preview: item.subtitle || item.status || TYPE_CONFIG.item.label,
          };
        case "goal":
          return {
            title: item.title || "未命名目标",
            preview: item.status === "done" ? "已完成" : TYPE_CONFIG.goal.label,
          };
        case "project":
          return {
            title: item.title || "未命名项目",
            preview: item.status === "done" ? "已完成" : TYPE_CONFIG.project.label,
          };
        case "habit":
          return {
            title: item.title || "未命名行动",
            preview: item.status === "done" ? "已完成" : TYPE_CONFIG.habit.label,
          };
        default:
          return { title: item.title || "", preview: "" };
      }
    },
    [],
  );

  const currentTab = visibleTabs.find((t) => t.key === activeTab);
  const isGlobalSearch = query.trim().length > 0;
  const searchPlaceholder = "搜索想法、实体、规划...";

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
          <Text style={[styles.headerTitle, { color: ac.text1 }]}>导入卡片</Text>
          <ToolbarIconButton onPress={onClose} icon="close" color={ac.text3} />
        </View>

        {/* Tab 栏 */}
        <View style={styles.tabBar}>
          {visibleTabs.map((tab) => {
            const tabSelected = !isGlobalSearch && activeTab === tab.key;
            return (
              <Bounceable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                contentStyle={[
                  styles.tab,
                  tabSelected && { backgroundColor: tab.color + "15" },
                ]}
              >
                <Ionicons
                  name={tab.icon}
                  size={16}
                  color={tabSelected ? tab.color : "#8E8E93"}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    tabSelected && { color: tab.color, fontWeight: "600" },
                  ]}
                >
                  {tab.label}
                </Text>
              </Bounceable>
            );
          })}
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
            placeholder={searchPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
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
            <Text style={styles.empty}>{query ? "无匹配结果" : "暂无可导入的卡片"}</Text>
          }
          renderItem={({ item }) => {
            const info = getItemInfo(item);
            const itemConfig = TYPE_CONFIG[getNodeType(item)] || currentTab || TABS[0];
            return (
              <Bounceable
                onPress={() => handleSelect(item)}
                contentStyle={[
                  styles.resultItem,
                  { borderBottomColor: ac.isDark ? "rgba(255,255,255,0.06)" : "#F4F5F9" },
                ]}
              >
                <View
                  style={[
                    styles.typeDot,
                    { backgroundColor: itemConfig.color || "#3C3C43" },
                  ]}
                />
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
                  color={itemConfig.color || "#3C3C43"}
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
  tabBar: {
    flexDirection: "row",
    paddingHorizontal: 12,
    marginBottom: 8,
    gap: 4,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  tabLabel: { fontSize: 13, color: "#8E8E93" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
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
  typeDot: { width: 6, height: 6, borderRadius: 3 },
  resultTitle: { fontSize: 15, fontWeight: "600", marginBottom: 2 },
  resultPreview: { fontSize: 13 },
  empty: { textAlign: "center", color: "#8E8E93", marginTop: 40, fontSize: 15 },
  flex1: { flex: 1 },
  listContainer: { flex: 1 },
  listContent: { paddingBottom: 20 },
});

export default ImportCardModal;

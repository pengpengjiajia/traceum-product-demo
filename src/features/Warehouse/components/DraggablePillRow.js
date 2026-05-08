/**
 * DraggablePillRow — 可长按拖动排序的胶囊标签行（横向滚动）
 *
 * 编辑模式：isEditing=true 时
 *  - flexWrap 多行排列（屏幕外 pill 平移到下一行）
 *  - 每个 pill 右上角显示 ✕ 删除按钮
 *  - 末尾追加 ＋ 添加按钮
 *  - 点击 pill → 直接选中显示对应内容
 *
 * 手势分层设计：
 * ┌──────────────────────────────────────────────┐
 * │ ScrollView  ← 处理横向滑动                    │
 * │  ┌──────┐ ┌──────┐ ┌──────┐                  │
 * │  │ Pill │ │ Pill │ │ Pill │  ← Pressable      │
 * │  │ tap  │ │ long │ │      │     tap / longPress│
 * │  └──────┘ └──────┘ └──────┘                  │
 * └──────────────────────────────────────────────┘
 *
 * 性能：Ref-Sync（遵循铁律）
 */

import React, { useRef, useState, useCallback, useEffect } from "react";
import {
  View,
  PanResponder,
  Animated,
  LayoutAnimation,
  ScrollView,
  Alert,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n/LanguageContext";
import DraggablePill from "./DraggablePill";
import {
  findClosestDropIndex,
  getDropAnimationTarget,
  reorderPillsForDrop,
} from "./DraggablePillRow.helpers";
import { styles } from "./DraggablePillRow.styles";
import { enableLayoutAnimationExperimental } from "@shared/platform/layoutAnimation";

enableLayoutAnimationExperimental();

const DraggablePillRow = React.memo(function DraggablePillRow({
  pills = [],
  activeId,
  spotlightId = null,
  onPress,
  onReorder,
  isEditing = false,
  moveMode = false,
  onDelete,
  onAdd,
  onRename,
  onDragStart,
  onDragEnd,
  page,
  style,
}) {
  const { t } = useLanguage();
  const ac = useAdaptiveColors(page || undefined);
  const isDark = ac.isDark;
  // ─── Layout tracking ───
  const pillLayouts = useRef({});
  const scrollRef = useRef(null);

  // ─── Press scale (tactile bounce per pill) ───
  const pressScales = useRef({});
  const getPressScale = useCallback((id) => {
    if (!pressScales.current[id]) {
      pressScales.current[id] = new Animated.Value(1);
    }
    return pressScales.current[id];
  }, []);

  // ─── Drag state (Ref-Sync) ───
  const [draggingId, setDraggingId] = useState(null);
  const [orderedPills, setOrderedPills] = useState(pills);
  const draggingIdRef = useRef(null);
  const orderedPillsRef = useRef(pills);
  const dragPan = useRef(new Animated.ValueXY()).current;
  const dragScale = useRef(new Animated.Value(1)).current;

  const dragStartLayoutRef = useRef(null);
  const lastDropIdxRef = useRef(-1);

  // Sync pills prop
  useEffect(() => {
    setOrderedPills(pills);
    orderedPillsRef.current = pills;
  }, [pills]);

  // ─── Measure pills ───
  const handlePillLayout = useCallback((id, e) => {
    const { x, y, width, height } = e.nativeEvent.layout;
    pillLayouts.current[id] = { x, y, width, height };
  }, []);

  // ─── Find drop index (2D Euclidean Distance) ───
  const findDropIndex = useCallback((draggedId, dx, dy) => {
    return findClosestDropIndex({
      draggedId,
      dx,
      dy,
      orderedPills: orderedPillsRef.current,
      pillLayouts: pillLayouts.current,
      dragStartLayout: dragStartLayoutRef.current,
    });
  }, []);

  // ─── Commit drag ───
  const commitDrag = useCallback(() => {
    const id = draggingIdRef.current;
    const wasDragging = !!id;
    draggingIdRef.current = null;

    // Re-enable scroll
    scrollRef.current?.setNativeProps?.({ scrollEnabled: true });

    const target = getDropAnimationTarget({
      draggedId: id,
      dragStartLayout: dragStartLayoutRef.current,
      pillLayouts: pillLayouts.current,
    });

    Animated.parallel([
      Animated.spring(dragScale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 20,
        bounciness: 6,
      }),
      Animated.spring(dragPan, {
        toValue: target,
        useNativeDriver: true,
        speed: 20,
        bounciness: 6,
      }),
    ]).start(() => {
      setDraggingId(null);
      onDragEnd?.();
      if (wasDragging && onReorder) {
        onReorder(orderedPillsRef.current.map((p) => p.id));
      }
    });
  }, [dragPan, dragScale, onDragEnd, onReorder]);

  // ─── PanResponder (only active during drag) ───
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      // capture 阶段拦截：longPress 后 Pressable 仍持有响应器，
      // 只有 capture 才能在 Pressable 处理 move 之前抢到手势
      onMoveShouldSetPanResponderCapture: (_, gs) => {
        return !!draggingIdRef.current && (Math.abs(gs.dx) > 2 || Math.abs(gs.dy) > 2);
      },
      onPanResponderMove: (_, gs) => {
        if (!draggingIdRef.current) return;
        dragPan.setValue({ x: gs.dx, y: gs.dy });

        const dropIdx = findDropIndex(draggingIdRef.current, gs.dx, gs.dy);
        if (dropIdx !== lastDropIdxRef.current) {
          lastDropIdxRef.current = dropIdx;
          try {
            Haptics.selectionAsync();
          } catch {}
        }

        const nextPills = reorderPillsForDrop({
          orderedPills: orderedPillsRef.current,
          draggedId: draggingIdRef.current,
          dropIndex: dropIdx,
        });
        if (nextPills) {
          orderedPillsRef.current = nextPills;
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          setOrderedPills(nextPills);
        }
      },
      onPanResponderRelease: () => commitDrag(),
      onPanResponderTerminate: () => commitDrag(),
    }),
  ).current;

  const handleLongPress = useCallback(
    (id) => {
      onDragStart?.();
      dragStartLayoutRef.current = pillLayouts.current[id];
      lastDropIdxRef.current = -1;
      draggingIdRef.current = id;
      setDraggingId(id);
      dragPan.setValue({ x: 0, y: 0 });

      // Disable ScrollView scroll
      scrollRef.current?.setNativeProps?.({ scrollEnabled: false });

      Animated.spring(dragScale, {
        toValue: 1.1,
        useNativeDriver: true,
        speed: 20,
        bounciness: 8,
      }).start();

      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {}
    },
    [dragPan, dragScale, onDragStart],
  );

  // ─── Press handler（编辑/正常模式统一：点击即选中） ───
  const handlePillPress = useCallback(
    (pill) => {
      onPress?.(pill.id);
    },
    [onPress],
  );

  // ─── Tactile bounce（弹簧缩放 + 触觉反馈，与实体卡片一致） ───
  const handlePressIn = useCallback(
    (id) => {
      try {
        Haptics.selectionAsync();
      } catch {}
      Animated.spring(getPressScale(id), {
        toValue: 0.92,
        useNativeDriver: true,
        speed: 40,
        bounciness: 0,
      }).start();
    },
    [getPressScale],
  );

  const handlePressOut = useCallback(
    (id) => {
      Animated.spring(getPressScale(id), {
        toValue: 1,
        useNativeDriver: true,
        speed: 24,
        bounciness: 4,
      }).start();
    },
    [getPressScale],
  );

  const handleDelete = useCallback(
    (pill) => {
      const message =
        page === "warehouse"
          ? t(
              "warehouse.detail.deleteCategoryWarehouseMessage",
              "删除「{{name}}」会删除该标题及子标题，下面的实体会进入回收站。",
              { name: pill.label },
            )
          : t(
              "warehouse.detail.deleteCategoryGenericMessage",
              "删除「{{name}}」会删除该标题及子标题，下面的内容会按当前页面规则处理。",
              { name: pill.label },
            );
      Alert.alert(t("warehouse.detail.confirmDeleteTitle", "确认删除"), message, [
        { text: t("common.cancel", "取消"), style: "cancel" },
        { text: t("common.delete", "删除"), style: "destructive", onPress: () => onDelete?.(pill.id) },
      ]);
    },
    [onDelete, page, t],
  );

  // ─── LayoutAnimation 过渡（位置平移，非翻转/淡入淡出） ───
  const prevEditingRef = useRef(isEditing);
  useEffect(() => {
    if (prevEditingRef.current !== isEditing) {
      LayoutAnimation.configureNext({
        duration: 350,
        update: {
          type: LayoutAnimation.Types.easeInEaseOut,
        },
        create: {
          type: LayoutAnimation.Types.easeInEaseOut,
          property: LayoutAnimation.Properties.opacity,
        },
        delete: {
          type: LayoutAnimation.Types.easeInEaseOut,
          property: LayoutAnimation.Properties.opacity,
        },
      });
      prevEditingRef.current = isEditing;
    }
  }, [isEditing]);

  // ─── Render pills (shared between both modes) ───
  const renderPills = () =>
    orderedPills.map((pill) => {
      const isSpotlight = !!spotlightId && String(spotlightId) === String(pill.id);
      const isActive = !!activeId && String(activeId) === String(pill.id);
      const isDragging = pill.id === draggingId;
      const canEdit = isEditing && !pill.locked && !moveMode;
      const canDelete = canEdit && !pill.noDelete;

      return (
        <DraggablePill
          key={pill.id}
          pill={pill}
          isActive={isActive}
          isSpotlight={isSpotlight}
          isDragging={isDragging}
          isPlaceholder={isDragging}
          canEdit={canEdit}
          canDelete={canDelete}
          isDark={isDark}
          dragPan={dragPan}
          dragScale={dragScale}
          getPressScale={getPressScale}
          handlePillLayout={handlePillLayout}
          handlePillPress={handlePillPress}
          handleLongPress={handleLongPress}
          handlePressIn={handlePressIn}
          handlePressOut={handlePressOut}
          handleDelete={handleDelete}
          onRename={onRename}
        />
      );
    });

  const pillChildren = (
    <>
      {renderPills()}
      {isEditing && onAdd && (
        <Bounceable
          onPress={onAdd}
          style={[
            styles.pill,
            {
              paddingHorizontal: 16,
              borderStyle: "dashed",
              borderColor: isDark ? "rgba(255,255,255,0.3)" : "rgba(150,150,150,0.3)",
              backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.02)",
            },
          ]}
        >
          <Ionicons name="add" size={18} color={isDark ? "#AAAAAA" : "#666666"} />
        </Bounceable>
      )}
      {/* 悬浮替身 (Overlay Pattern) */}
      {isEditing && draggingId && orderedPills.find((p) => p.id === draggingId) && (
        <DraggablePill
          key={`overlay-${draggingId}`}
          pill={orderedPills.find((p) => p.id === draggingId)}
          isActive={false}
          isSpotlight={false}
          isDragging={true}
          canEdit={false}
          canDelete={false}
          isDisabled={false}
          isDark={isDark}
          dragPan={dragPan}
          dragScale={dragScale}
          isOverlay={true}
          dragStartLayoutRef={dragStartLayoutRef}
          getPressScale={getPressScale}
          handlePillLayout={handlePillLayout}
          handlePillPress={() => {}}
          handleLongPress={() => {}}
          handlePressIn={() => {}}
          handlePressOut={() => {}}
          handleDelete={() => {}}
        />
      )}
    </>
  );

  // ─── Render ───
  // 普通模式保留横向 ScrollView；编辑模式改用普通 View 换行，避免复用横向滚动偏移。
  return (
    <View
      style={[styles.container, style, { overflow: "visible" }]}
      {...(isEditing && !moveMode ? panResponder.panHandlers : {})}
    >
      {isEditing ? (
        <View style={styles.rowWrap}>{pillChildren}</View>
      ) : (
        <ScrollView
          ref={scrollRef}
          horizontal
          scrollEnabled
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
          style={{ overflow: "visible" }}
        >
          {pillChildren}
        </ScrollView>
      )}
    </View>
  );
});

DraggablePillRow.displayName = "DraggablePillRow";

export default DraggablePillRow;

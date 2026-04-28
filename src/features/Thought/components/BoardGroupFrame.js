/**
 * BoardGroupFrame — 白板分组框
 * 长按 200ms → 振动 → 拖拽整个分组框（内部卡片跟随）
 * 右下角手柄 → 调整大小
 * 点击标题栏空白 → 删除分组
 */

import React, { useRef, useState, useCallback, useEffect } from "react";
import { View, Text, Animated, PanResponder, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { prompt } from "@shared/services/platformDialogs";
import { SHADOW } from "@shared/theme";
import PortDot, { getPortPositions } from "@engines/whiteboard/cards/PortDot";
import { getWhiteboardGroupNodeId } from "@engines/whiteboard/whiteboardGeometry";

const LONG_PRESS_MS = 200;
const MOVE_CANCEL = 5;
const RESIZE_HIT = 36;

const BoardGroupFrame = ({
  group,
  onDelete,
  onRename,
  onDragEnd,
  onDragMove,
  onDragCancel,
  onFrameMetricsChange,
  onResize,
  editMode = false,
  onPortDragStart,
  onPortDragMove,
  onPortDragEnd,
  setScrollEnabled,
  zoomScaleRef,
}) => {
  const isPlanningStageGroup = Boolean(group?.stage_id);
  const ac = useAdaptiveColors(isPlanningStageGroup ? "schedule" : "thoughts");
  const posRef = useRef({ x: group.x, y: group.y });
  const [posState, setPosState] = useState({ x: group.x, y: group.y });
  const [size, setSize] = useState({ w: group.width, h: group.height });
  const sizeRef = useRef({ w: group.width, h: group.height });
  const [elevated, setElevated] = useState(false);
  const isDragging = useRef(false);
  const didMove = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const longPressTimer = useRef(null);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Ref-Sync
  const cbRef = useRef({
    onDragEnd,
    onDelete,
    onDragMove,
    onDragCancel,
    onFrameMetricsChange,
    onResize,
    onRename,
  });
  cbRef.current = {
    onDragEnd,
    onDelete,
    onDragMove,
    onDragCancel,
    onFrameMetricsChange,
    onResize,
    onRename,
  };
  const groupRef = useRef(group);
  groupRef.current = group;
  const zoomRef = useRef(zoomScaleRef);
  zoomRef.current = zoomScaleRef;

  const notifyFrameMetrics = useCallback((nextFrame = {}, options = {}) => {
    cbRef.current.onFrameMetricsChange?.(
      groupRef.current.id,
      {
        x: nextFrame.x ?? posRef.current.x,
        y: nextFrame.y ?? posRef.current.y,
        width: nextFrame.width ?? sizeRef.current.w,
        height: nextFrame.height ?? sizeRef.current.h,
      },
      options,
    );
  }, []);

  useEffect(() => {
    posRef.current = { x: group.x, y: group.y };
    sizeRef.current = { w: group.width, h: group.height };
    setPosState({ x: group.x, y: group.y });
    setSize({ w: group.width, h: group.height });
    notifyFrameMetrics(
      {
        x: group.x,
        y: group.y,
        width: group.width,
        height: group.height,
      },
      { refreshLinks: true },
    );
  }, [group.id, group.x, group.y, group.width, group.height, notifyFrameMetrics]);

  const activateDrag = useCallback(() => {
    isDragging.current = true;
    startPos.current = { ...posRef.current };
    setScrollEnabled?.(false);
    setElevated(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.spring(scaleAnim, {
      toValue: 1.02,
      useNativeDriver: true,
      speed: 20,
      bounciness: 0,
    }).start();
  }, [scaleAnim, setScrollEnabled]);

  const deactivateDrag = useCallback(() => {
    isDragging.current = false;
    setScrollEnabled?.(true);
    setElevated(false);
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 16,
      bounciness: 4,
    }).start();
  }, [scaleAnim, setScrollEnabled]);

  // ===== 拖拽 PanResponder =====
  const framePan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        isDragging.current = false;
        didMove.current = false;
        longPressTimer.current = setTimeout(() => activateDrag(), LONG_PRESS_MS);
      },
      onPanResponderTerminationRequest: () => !isDragging.current,
      onPanResponderMove: (_, gs) => {
        if (!isDragging.current) {
          if (Math.abs(gs.dx) > MOVE_CANCEL || Math.abs(gs.dy) > MOVE_CANCEL) {
            clearTimeout(longPressTimer.current);
            didMove.current = true;
          }
          return;
        }
        didMove.current = true;
        const z = zoomRef.current?.current || 1;
        const nx = startPos.current.x + gs.dx / z;
        const ny = startPos.current.y + gs.dy / z;
        posRef.current = { x: nx, y: ny };
        setPosState({ x: nx, y: ny });
        notifyFrameMetrics({ x: nx, y: ny });
        const g = groupRef.current;
        cbRef.current.onDragMove?.(g.id, nx - g.x, ny - g.y);
      },
      onPanResponderRelease: (_, gs) => {
        clearTimeout(longPressTimer.current);
        if (isDragging.current) {
          const z = zoomRef.current?.current || 1;
          const fx = startPos.current.x + gs.dx / z;
          const fy = startPos.current.y + gs.dy / z;
          const g = groupRef.current;
          const dx = fx - g.x;
          const dy = fy - g.y;
          posRef.current = { x: fx, y: fy };
          setPosState({ x: fx, y: fy });
          notifyFrameMetrics({ x: fx, y: fy }, { refreshLinks: true });
          cbRef.current.onDragEnd?.(g.id, fx, fy, dx, dy);
          deactivateDrag();
        } else if (!didMove.current) {
          const g = groupRef.current;
          prompt(
            "编辑分组标题",
            "",
            [
              {
                text: "删除分组",
                style: "destructive",
                onPress: () => cbRef.current.onDelete?.(g.id),
              },
              { text: "取消", style: "cancel" },
              {
                text: "确认",
                onPress: (text) => {
                  const t = text?.trim();
                  if (t) cbRef.current.onRename?.(g.id, t);
                },
              },
            ],
            "plain-text",
            g.title,
          );
        }
      },
      onPanResponderTerminate: () => {
        clearTimeout(longPressTimer.current);
        if (isDragging.current) {
          const restoredPos = { ...startPos.current };
          posRef.current = restoredPos;
          setPosState(restoredPos);
          notifyFrameMetrics(restoredPos, { refreshLinks: true });
          deactivateDrag();
        } else {
          notifyFrameMetrics({}, { refreshLinks: true });
        }
        cbRef.current.onDragCancel?.(groupRef.current.id);
      },
    }),
  ).current;

  // ===== 调整大小 PanResponder =====
  const startSize = useRef({ w: 0, h: 0 });
  const resizePan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        startSize.current = { ...sizeRef.current };
        setScrollEnabled?.(false);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      },
      onPanResponderMove: (_, gs) => {
        const z = zoomRef.current?.current || 1;
        const nw = Math.max(200, startSize.current.w + gs.dx / z);
        const nh = Math.max(150, startSize.current.h + gs.dy / z);
        setSize({ w: nw, h: nh });
        sizeRef.current = { w: nw, h: nh };
        notifyFrameMetrics({ width: nw, height: nh });
      },
      onPanResponderRelease: (_, gs) => {
        setScrollEnabled?.(true);
        const z = zoomRef.current?.current || 1;
        const nw = Math.max(200, startSize.current.w + gs.dx / z);
        const nh = Math.max(150, startSize.current.h + gs.dy / z);
        setSize({ w: nw, h: nh });
        sizeRef.current = { w: nw, h: nh };
        notifyFrameMetrics({ width: nw, height: nh }, { refreshLinks: true });
        const g = groupRef.current;
        cbRef.current.onResize?.(g.id, nw, nh);
      },
      onPanResponderTerminate: () => {
        setScrollEnabled?.(true);
        const restoredSize = startSize.current.w > 0
          ? { ...startSize.current }
          : { w: groupRef.current.width, h: groupRef.current.height };
        setSize(restoredSize);
        sizeRef.current = restoredSize;
        notifyFrameMetrics(
          { width: restoredSize.w, height: restoredSize.h },
          { refreshLinks: true },
        );
      },
    }),
  ).current;

  const groupNodeId = getWhiteboardGroupNodeId(group.id);
  const ports = getPortPositions(size.w, size.h);

  return (
    <>
    <Animated.View
      {...framePan.panHandlers}
      style={[
        styles.frame,
        isPlanningStageGroup && styles.planningFrame,
        {
          left: posState.x,
          top: posState.y,
          width: size.w,
          height: size.h,
          zIndex: elevated ? 998 : 0,
          transform: [{ scale: scaleAnim }],
          borderColor: isPlanningStageGroup
            ? ac.isDark
              ? "rgba(255,255,255,0.18)"
              : "rgba(28,28,30,0.16)"
            : "rgba(141,134,128,0.4)",
          backgroundColor: isPlanningStageGroup
            ? ac.isDark
              ? "rgba(255,255,255,0.02)"
              : "rgba(10,132,255,0.03)"
            : "rgba(141,134,128,0.04)",
        },
      ]}
    >
      {/* 标题栏 */}
      <View
        style={[
          styles.titleBar,
          isPlanningStageGroup && styles.planningTitleBar,
          {
            backgroundColor: ac.cardBg,
            shadowColor: ac.shadow,
            borderColor: isPlanningStageGroup ? ac.cardBorder : "rgba(141,134,128,0.18)",
          },
        ]}
      >
        <Text
          style={[
            styles.title,
            { color: isPlanningStageGroup ? ac.text1 : "#786F68" },
          ]}
        >
          {group.title || "未命名"}
        </Text>
        <Text
          style={[
            styles.dragHint,
            { color: isPlanningStageGroup ? ac.text2 : "rgba(141,134,128,0.55)" },
          ]}
        >
          {isPlanningStageGroup ? "阶段分组" : "⋮⋮ 长按拖动"}
        </Text>
      </View>

      {/* 右下角 resize 手柄 */}
      <View
        {...resizePan.panHandlers}
        style={[
          styles.resizeHandle,
          {
            backgroundColor: ac.cardBg,
            borderColor: isPlanningStageGroup ? ac.cardBorder : "rgba(141,134,128,0.18)",
          },
        ]}
      >
        <Ionicons
          name="resize-outline"
          size={14}
          color={isPlanningStageGroup ? ac.text3 : "rgba(141,134,128,0.45)"}
          style={{ transform: [{ rotate: "90deg" }] }}
        />
      </View>
    </Animated.View>
    {editMode && Object.entries(ports).map(([side, port]) => (
      <PortDot
        key={`${groupNodeId}-${side}`}
        cardId={groupNodeId}
        side={side}
        cardX={posState.x}
        cardY={posState.y}
        portX={port.x}
        portY={port.y}
        onPortDragStart={onPortDragStart}
        onPortDragMove={onPortDragMove}
        onPortDragEnd={onPortDragEnd}
        setScrollEnabled={setScrollEnabled}
        zoomScaleRef={zoomScaleRef}
      />
    ))}
    </>
  );
};

const styles = StyleSheet.create({
  frame: {
    position: "absolute",
    overflow: "visible",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 20,
  },
  planningFrame: {
    borderWidth: 1,
  },
  titleBar: {
    position: "absolute",
    top: -16,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    ...SHADOW.light,
  },
  planningTitleBar: {
    top: -15,
  },
  title: {
    fontSize: 15,
    color: "#786F68",
  },
  dragHint: {
    fontSize: 10,
    color: "rgba(141,134,128,0.55)",
    letterSpacing: -0.5,
  },
  resizeHandle: {
    position: "absolute",
    bottom: -4,
    right: -4,
    width: RESIZE_HIT,
    height: RESIZE_HIT,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(141,134,128,0.18)",
  },
});

export default React.memo(BoardGroupFrame);

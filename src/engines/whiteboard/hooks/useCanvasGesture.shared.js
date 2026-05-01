/**
 * createCanvasGestureHook — 白板二维画布手势的共享基座
 *
 * 规则：
 * - WhiteboardScreen 继续 import `useCanvasGesture`
 * - iOS / Android 可分别提供实现文件，但必须共用同一套 API
 * - transform 真相源、viewport center、jumpTo 语义必须保持一致
 */

import { useCallback, useMemo, useRef, useState } from "react";
import { Animated, PanResponder } from "react-native";
import {
  WHITEBOARD_CANVAS_CENTER,
  WHITEBOARD_CANVAS_SIZE,
  WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS,
  WHITEBOARD_MAX_SCALE,
  WHITEBOARD_MIN_SCALE,
  getWhiteboardTransformViewportBounds,
  getWhiteboardViewportTileKey,
} from "../whiteboardCanvasConfig";
import { WHITEBOARD_GESTURE } from "../whiteboardGestureConfig";

const DEFAULT_MOVE_CANCEL = WHITEBOARD_GESTURE.BLANK_MOVE_CANCEL_PX;
const DEFAULT_LONG_PRESS_MS = WHITEBOARD_GESTURE.BLANK_LONG_PRESS_MS;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const getCanvasPointForViewportPoint = (viewportX, viewportY, translateX, translateY, scale) => ({
  x: (viewportX - translateX) / scale,
  y: (viewportY - translateY) / scale,
});

const getTranslateForAnchoredCanvasPoint = (canvasX, canvasY, viewportX, viewportY, scale) => ({
  x: viewportX - canvasX * scale,
  y: viewportY - canvasY * scale,
});

const getTouchDistance = (touches = []) => {
  if (touches.length < 2) {
    return 0;
  }
  const [a, b] = touches;
  return Math.hypot(b.pageX - a.pageX, b.pageY - a.pageY);
};

const getTouchCenter = (touches = []) => {
  if (touches.length === 0) {
    return { x: 0, y: 0 };
  }
  const sum = touches.reduce(
    (acc, touch) => ({
      x: acc.x + touch.pageX,
      y: acc.y + touch.pageY,
    }),
    { x: 0, y: 0 },
  );
  return {
    x: sum.x / touches.length,
    y: sum.y / touches.length,
  };
};

const clampTranslate = (translateX, translateY, scale, viewport) => {
  const width = viewport.width || 0;
  const height = viewport.height || 0;
  const scaledWidth = WHITEBOARD_CANVAS_SIZE * scale;
  const scaledHeight = WHITEBOARD_CANVAS_SIZE * scale;

  let nextX = translateX;
  let nextY = translateY;

  if (width > 0) {
    if (scaledWidth <= width) {
      nextX = (width - scaledWidth) / 2;
    } else {
      nextX = clamp(nextX, width - scaledWidth, 0);
    }
  }

  if (height > 0) {
    if (scaledHeight <= height) {
      nextY = (height - scaledHeight) / 2;
    } else {
      nextY = clamp(nextY, height - scaledHeight, 0);
    }
  }

  return { x: nextX, y: nextY };
};

const getPrimaryTouchPoint = (event) => {
  const touches = event?.nativeEvent?.touches;
  if (touches?.length) {
    return {
      pageX: touches[0].pageX,
      pageY: touches[0].pageY,
    };
  }

  return {
    pageX: event?.nativeEvent?.pageX ?? 0,
    pageY: event?.nativeEvent?.pageY ?? 0,
  };
};

export function createCanvasGestureHook({
  platform = "shared",
  moveCancel = DEFAULT_MOVE_CANCEL,
  longPressMs = DEFAULT_LONG_PRESS_MS,
} = {}) {
  return function useCanvasGesture({ onBlankLongPressRef } = {}) {
    const platformRef = useRef(platform);
    const viewportRef = useRef({ x: 0, y: 0, width: 0, height: 0 });
    const didLayoutRef = useRef(false);
    const pendingJumpRef = useRef({
      x: WHITEBOARD_CANVAS_CENTER,
      y: WHITEBOARD_CANVAS_CENTER,
      scale: 1,
    });

    const translateXAnim = useRef(new Animated.Value(0)).current;
    const translateYAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const translateXRef = useRef(0);
    const translateYRef = useRef(0);
    const scaleRef = useRef(1);

    const [scrollEnabledState, setScrollEnabledState] = useState(true);
    const scrollEnabledRef = useRef(true);
    const [zoomPercent, setZoomPercent] = useState(100);
    const zoomPercentRef = useRef(100);
    const [viewportBounds, setViewportBounds] = useState(
      WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS,
    );
    const viewportTileKeyRef = useRef(
      getWhiteboardViewportTileKey(WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS),
    );

    const setScrollEnabled = useCallback((enabled) => {
      scrollEnabledRef.current = enabled;
      setScrollEnabledState(enabled);
    }, []);

    const syncZoomPercent = useCallback((nextScale) => {
      const percent = Math.round(nextScale * 100);
      if (Math.abs(zoomPercentRef.current - percent) < 2) {
        return;
      }
      zoomPercentRef.current = percent;
      setZoomPercent(percent);
    }, []);

    const syncViewportBounds = useCallback((translateX, translateY, scale) => {
      const viewport = viewportRef.current;
      const nextBounds = getWhiteboardTransformViewportBounds({
        translateX,
        translateY,
        scale,
        viewportWidth: viewport.width,
        viewportHeight: viewport.height,
      });
      const nextKey = getWhiteboardViewportTileKey(nextBounds);
      if (nextKey !== viewportTileKeyRef.current) {
        viewportTileKeyRef.current = nextKey;
        setViewportBounds(nextBounds);
      }
    }, []);

    const applyTransform = useCallback(
      (translateX, translateY, scale) => {
        const nextScale = clamp(scale, WHITEBOARD_MIN_SCALE, WHITEBOARD_MAX_SCALE);
        const clamped = clampTranslate(
          translateX,
          translateY,
          nextScale,
          viewportRef.current,
        );

        translateXRef.current = clamped.x;
        translateYRef.current = clamped.y;
        scaleRef.current = nextScale;

        translateXAnim.setValue(clamped.x);
        translateYAnim.setValue(clamped.y);
        scaleAnim.setValue(nextScale);
        syncZoomPercent(nextScale);
        syncViewportBounds(clamped.x, clamped.y, nextScale);
      },
      [
        scaleAnim,
        syncViewportBounds,
        syncZoomPercent,
        translateXAnim,
        translateYAnim,
      ],
    );

    const jumpTo = useCallback(
      (canvasX, canvasY, targetScale = scaleRef.current) => {
        if (!didLayoutRef.current) {
          pendingJumpRef.current = {
            x: canvasX,
            y: canvasY,
            scale: targetScale,
          };
          return;
        }

        const viewport = viewportRef.current;
        const nextTranslate = getTranslateForAnchoredCanvasPoint(
          canvasX,
          canvasY,
          viewport.width / 2,
          viewport.height / 2,
          targetScale,
        );
        applyTransform(nextTranslate.x, nextTranslate.y, targetScale);
      },
      [applyTransform],
    );

    const handleCanvasLayout = useCallback(
      (event) => {
        const { x, y, width, height } = event.nativeEvent.layout;
        if (width <= 0 || height <= 0) {
          return;
        }
        viewportRef.current = { x, y, width, height };
        didLayoutRef.current = true;

        const pending = pendingJumpRef.current || {
          x: WHITEBOARD_CANVAS_CENTER,
          y: WHITEBOARD_CANVAS_CENTER,
          scale: 1,
        };
        jumpTo(pending.x, pending.y, pending.scale);
      },
      [jumpTo],
    );

    const getViewportCenter = useCallback(() => {
      const { width, height } = viewportRef.current;
      const scale = scaleRef.current || 1;
      return getCanvasPointForViewportPoint(
        width / 2,
        height / 2,
        translateXRef.current,
        translateYRef.current,
        scale,
      );
    }, []);

    const handleScrollBeginDrag = useCallback(() => {}, []);

    const getViewportPointFromPage = useCallback((pageX, pageY) => {
      const viewport = viewportRef.current;
      return {
        x: pageX - (viewport.x || 0),
        y: pageY - (viewport.y || 0),
      };
    }, []);

    const getCanvasPointFromPage = useCallback((pageX, pageY) => {
      const viewportPoint = getViewportPointFromPage(pageX, pageY);
      const scale = scaleRef.current || 1;
      return getCanvasPointForViewportPoint(
        viewportPoint.x,
        viewportPoint.y,
        translateXRef.current,
        translateYRef.current,
        scale,
      );
    }, [getViewportPointFromPage]);

    const pinchStateRef = useRef(null);
    const viewportPan = useRef(
      PanResponder.create({
        onStartShouldSetPanResponderCapture: (event) =>
          scrollEnabledRef.current && (event.nativeEvent.touches?.length || 0) >= 2,
        onMoveShouldSetPanResponderCapture: (event) =>
          scrollEnabledRef.current && (event.nativeEvent.touches?.length || 0) >= 2,
        onPanResponderGrant: (event) => {
          const touches = event.nativeEvent.touches || [];
          const distance = getTouchDistance(touches);
          if (touches.length < 2 || distance <= 0) {
            pinchStateRef.current = null;
            return;
          }
          const focalPage = getTouchCenter(touches);
          const focalCanvas = getCanvasPointFromPage(focalPage.x, focalPage.y);
          const startScale = scaleRef.current || 1;
          pinchStateRef.current = {
            distance,
            scale: startScale,
            canvasX: focalCanvas.x,
            canvasY: focalCanvas.y,
          };
        },
        onPanResponderMove: (event) => {
          const touches = event.nativeEvent.touches || [];
          if (touches.length < 2 || !pinchStateRef.current) {
            return;
          }
          const nextDistance = getTouchDistance(touches);
          if (nextDistance <= 0) {
            return;
          }
          const focalPage = getTouchCenter(touches);
          const focal = getViewportPointFromPage(focalPage.x, focalPage.y);
          const nextScale = clamp(
            pinchStateRef.current.scale *
              (nextDistance / pinchStateRef.current.distance),
            WHITEBOARD_MIN_SCALE,
            WHITEBOARD_MAX_SCALE,
          );
          const nextTranslate = getTranslateForAnchoredCanvasPoint(
            pinchStateRef.current.canvasX,
            pinchStateRef.current.canvasY,
            focal.x,
            focal.y,
            nextScale,
          );
          applyTransform(nextTranslate.x, nextTranslate.y, nextScale);
        },
        onPanResponderRelease: () => {
          pinchStateRef.current = null;
        },
        onPanResponderTerminate: () => {
          pinchStateRef.current = null;
        },
      }),
    ).current;

    const blankGestureRef = useRef({
      platform: platformRef.current,
      startTranslateX: 0,
      startTranslateY: 0,
      didMove: false,
      longPressHandled: false,
      longPressTimer: null,
      pageX: 0,
      pageY: 0,
    });

    const clearBlankTimer = useCallback(() => {
      const current = blankGestureRef.current.longPressTimer;
      if (current) {
        clearTimeout(current);
        blankGestureRef.current.longPressTimer = null;
      }
    }, []);

    const backgroundPan = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: (event) =>
          scrollEnabledRef.current &&
          (event?.nativeEvent?.touches?.length || 0) <= 1,
        onMoveShouldSetPanResponder: (event) =>
          scrollEnabledRef.current &&
          (event?.nativeEvent?.touches?.length || 0) <= 1,
        onPanResponderGrant: (event) => {
          if ((event?.nativeEvent?.touches?.length || 0) > 1) {
            clearBlankTimer();
            return;
          }
          const { pageX, pageY } = getPrimaryTouchPoint(event);
          blankGestureRef.current.startTranslateX = translateXRef.current;
          blankGestureRef.current.startTranslateY = translateYRef.current;
          blankGestureRef.current.didMove = false;
          blankGestureRef.current.longPressHandled = false;
          blankGestureRef.current.pageX = pageX;
          blankGestureRef.current.pageY = pageY;
          clearBlankTimer();
          blankGestureRef.current.longPressTimer = setTimeout(() => {
            const canvasPoint = getCanvasPointFromPage(
              blankGestureRef.current.pageX,
              blankGestureRef.current.pageY,
            );
            if (
              !blankGestureRef.current.didMove &&
              scrollEnabledRef.current &&
              typeof onBlankLongPressRef?.current === "function"
            ) {
              blankGestureRef.current.longPressHandled = true;
              onBlankLongPressRef.current({
                phase: "start",
                pageX: blankGestureRef.current.pageX,
                pageY: blankGestureRef.current.pageY,
                canvasX: canvasPoint.x,
                canvasY: canvasPoint.y,
              });
            }
          }, longPressMs);
        },
        onPanResponderTerminationRequest: () => true,
        onPanResponderMove: (event, gestureState) => {
          if ((event?.nativeEvent?.touches?.length || 0) > 1) {
            blankGestureRef.current.didMove = false;
            clearBlankTimer();
            return;
          }
          const { pageX, pageY } = getPrimaryTouchPoint(event);
          blankGestureRef.current.pageX = pageX;
          blankGestureRef.current.pageY = pageY;
          if (blankGestureRef.current.longPressHandled) {
            onBlankLongPressRef?.current?.({
              phase: "move",
              pageX,
              pageY,
            });
            return;
          }
          if (!scrollEnabledRef.current) {
            return;
          }
          if (
            !blankGestureRef.current.didMove &&
            (Math.abs(gestureState.dx) > moveCancel ||
              Math.abs(gestureState.dy) > moveCancel)
          ) {
            blankGestureRef.current.didMove = true;
            clearBlankTimer();
          }

          if (!blankGestureRef.current.didMove) {
            return;
          }

          applyTransform(
            blankGestureRef.current.startTranslateX + gestureState.dx,
            blankGestureRef.current.startTranslateY + gestureState.dy,
            scaleRef.current,
          );
        },
        onPanResponderRelease: () => {
          if (blankGestureRef.current.longPressHandled) {
            onBlankLongPressRef?.current?.({
              phase: "end",
              pageX: blankGestureRef.current.pageX,
              pageY: blankGestureRef.current.pageY,
            });
          }
          clearBlankTimer();
          blankGestureRef.current.didMove = false;
          blankGestureRef.current.longPressHandled = false;
        },
        onPanResponderTerminate: () => {
          if (blankGestureRef.current.longPressHandled) {
            onBlankLongPressRef?.current?.({
              phase: "cancel",
              pageX: blankGestureRef.current.pageX,
              pageY: blankGestureRef.current.pageY,
            });
          }
          clearBlankTimer();
          blankGestureRef.current.didMove = false;
          blankGestureRef.current.longPressHandled = false;
        },
      }),
    ).current;

    const scale = useMemo(
      () => ({
        get current() {
          return scaleRef.current;
        },
        get value() {
          return scaleRef.current;
        },
      }),
      [],
    );

    const canvasTransformStyle = useMemo(
      () => ({
        transformOrigin: "top left",
        // RN applies later transforms first; translate must wrap scale so it stays in viewport pixels.
        transform: [
          { translateX: translateXAnim },
          { translateY: translateYAnim },
          { scale: scaleAnim },
        ],
      }),
      [scaleAnim, translateXAnim, translateYAnim],
    );

    return {
      viewportPanHandlers: viewportPan.panHandlers,
      backgroundPanHandlers: backgroundPan.panHandlers,
      canvasTransformStyle,
      scrollEnabled: scrollEnabledState,
      setScrollEnabled,
      handleCanvasLayout,
      handleScrollBeginDrag,
      jumpTo,
      getViewportCenter,
      scale,
      zoomPercent,
      viewportBounds,
    };
  };
}

const useCanvasGesture = createCanvasGestureHook();

export default useCanvasGesture;

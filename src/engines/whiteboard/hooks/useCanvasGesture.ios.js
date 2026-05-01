/**
 * iOS whiteboard viewport uses native UIScrollView zoom.
 *
 * The shared PanResponder implementation is kept for Android parity work, but
 * iOS needs native pinch inertia/focal handling to avoid visible jitter.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Dimensions } from "react-native";
import {
  WHITEBOARD_CANVAS_CENTER,
  WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS,
  WHITEBOARD_MAX_SCALE,
  WHITEBOARD_MIN_SCALE,
  getWhiteboardScrollViewportBounds,
  getWhiteboardViewportTileKey,
} from "../whiteboardCanvasConfig";
import { WHITEBOARD_GESTURE } from "../whiteboardGestureConfig";

const SCROLL_RETRIES = [50, 150, 300, 500, 800];
const HEALTH_CHECK_MS = 1200;
const BLANK_LONG_PRESS_MS = WHITEBOARD_GESTURE.BLANK_LONG_PRESS_MS;
const BLANK_MOVE_CANCEL = WHITEBOARD_GESTURE.IOS_BLANK_MOVE_CANCEL_PX;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const getPrimaryTouch = (event, fallback = {}) => {
  const nativeEvent = event?.nativeEvent || {};
  const touch =
    nativeEvent.touches?.[0] ||
    nativeEvent.changedTouches?.[0] ||
    nativeEvent;

  return {
    pageX: touch.pageX ?? nativeEvent.pageX ?? fallback.pageX ?? 0,
    pageY: touch.pageY ?? nativeEvent.pageY ?? fallback.pageY ?? 0,
    locationX: touch.locationX ?? nativeEvent.locationX ?? fallback.locationX ?? 0,
    locationY: touch.locationY ?? nativeEvent.locationY ?? fallback.locationY ?? 0,
  };
};

export default function useCanvasGesture({ onBlankLongPressRef } = {}) {
  const { width: windowWidth, height: windowHeight } = Dimensions.get("window");
  const initialTarget = {
    x: Math.max(0, WHITEBOARD_CANVAS_CENTER - windowWidth / 2),
    y: Math.max(0, WHITEBOARD_CANVAS_CENTER - windowHeight / 2),
  };

  const scrollRef = useRef(null);
  const zoomScaleRef = useRef(1);
  const offsetRef = useRef(initialTarget);
  const viewportRef = useRef({ width: windowWidth, height: windowHeight });
  const targetRef = useRef(initialTarget);
  const layoutCountRef = useRef(0);
  const retryTimers = useRef([]);
  const jumpTokenRef = useRef(0);
  const userInterruptedJumpRef = useRef(false);
  const blankGestureRef = useRef({
    timer: null,
    startPageX: 0,
    startPageY: 0,
    pageX: 0,
    pageY: 0,
    locationX: 0,
    locationY: 0,
    moved: false,
    longPressHandled: false,
    tracking: false,
  });

  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [zoomPercent, setZoomPercent] = useState(100);
  const zoomPercentRef = useRef(100);
  const [viewportBounds, setViewportBounds] = useState(() =>
    getWhiteboardScrollViewportBounds({
      offsetX: initialTarget.x,
      offsetY: initialTarget.y,
      scale: 1,
      viewportWidth: windowWidth,
      viewportHeight: windowHeight,
    }),
  );
  const viewportTileKeyRef = useRef(
    getWhiteboardViewportTileKey(viewportBounds || WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS),
  );

  const syncZoomPercent = useCallback((nextScale) => {
    const percent = Math.round((nextScale || 1) * 100);
    if (Math.abs(zoomPercentRef.current - percent) < 2) {
      return;
    }
    zoomPercentRef.current = percent;
    setZoomPercent(percent);
  }, []);

  const syncViewportBounds = useCallback((offset, scale, viewport) => {
    const nextBounds = getWhiteboardScrollViewportBounds({
      offsetX: offset?.x || 0,
      offsetY: offset?.y || 0,
      scale,
      viewportWidth: viewport?.width || windowWidth,
      viewportHeight: viewport?.height || windowHeight,
    });
    const nextKey = getWhiteboardViewportTileKey(nextBounds);
    if (nextKey !== viewportTileKeyRef.current) {
      viewportTileKeyRef.current = nextKey;
      setViewportBounds(nextBounds);
    }
  }, [windowHeight, windowWidth]);

  const handleScroll = useCallback((event) => {
    const { contentOffset, layoutMeasurement, zoomScale } = event.nativeEvent;
    zoomScaleRef.current = clamp(
      zoomScale || zoomScaleRef.current || 1,
      WHITEBOARD_MIN_SCALE,
      WHITEBOARD_MAX_SCALE,
    );
    offsetRef.current = contentOffset || { x: 0, y: 0 };
    viewportRef.current = {
      width: layoutMeasurement?.width || windowWidth,
      height: layoutMeasurement?.height || windowHeight,
    };
    syncZoomPercent(zoomScaleRef.current);
    syncViewportBounds(offsetRef.current, zoomScaleRef.current, viewportRef.current);
  }, [syncViewportBounds, syncZoomPercent, windowHeight, windowWidth]);

  const clearRetryTimers = useCallback(() => {
    retryTimers.current.forEach(clearTimeout);
    retryTimers.current = [];
  }, []);

  useEffect(() => () => clearRetryTimers(), [clearRetryTimers]);

  const cancelPendingProgrammaticScroll = useCallback(() => {
    userInterruptedJumpRef.current = true;
    jumpTokenRef.current += 1;
    clearRetryTimers();
  }, [clearRetryTimers]);

  const doScroll = useCallback((x, y) => {
    scrollRef.current?.scrollTo({ x, y, animated: false });
  }, []);

  const jumpTo = useCallback((canvasX, canvasY) => {
    const jumpToken = jumpTokenRef.current + 1;
    jumpTokenRef.current = jumpToken;
    userInterruptedJumpRef.current = false;

    const scale = clamp(
      zoomScaleRef.current || 1,
      WHITEBOARD_MIN_SCALE,
      WHITEBOARD_MAX_SCALE,
    );
    const viewport = viewportRef.current;
    const x = Math.max(0, canvasX * scale - viewport.width / 2);
    const y = Math.max(0, canvasY * scale - viewport.height / 2);
    targetRef.current = { x, y };
    offsetRef.current = { x, y };
    syncViewportBounds(offsetRef.current, scale, viewport);

    doScroll(x, y);

    clearRetryTimers();
    retryTimers.current = SCROLL_RETRIES.map((delay) =>
      setTimeout(() => {
        if (
          jumpTokenRef.current === jumpToken &&
          !userInterruptedJumpRef.current
        ) {
          doScroll(x, y);
        }
      }, delay),
    );

    setTimeout(() => {
      if (
        jumpTokenRef.current !== jumpToken ||
        userInterruptedJumpRef.current
      ) {
        return;
      }
      const offset = offsetRef.current;
      if (Math.abs(offset.x - x) > 100 || Math.abs(offset.y - y) > 100) {
        doScroll(x, y);
      }
    }, HEALTH_CHECK_MS);
  }, [clearRetryTimers, doScroll, syncViewportBounds]);

  const handleScrollBeginDrag = useCallback(() => {
    cancelPendingProgrammaticScroll();
  }, [cancelPendingProgrammaticScroll]);

  const handleCanvasLayout = useCallback(() => {
    if (layoutCountRef.current >= 5) {
      return;
    }
    layoutCountRef.current += 1;
    if (userInterruptedJumpRef.current) {
      return;
    }
    const { x, y } = targetRef.current;
    doScroll(x, y);
  }, [doScroll]);

  const getViewportCenter = useCallback(() => {
    const scale = zoomScaleRef.current || 1;
    const viewport = viewportRef.current;
    const offset = offsetRef.current;
    return {
      x: (offset.x + viewport.width / 2) / scale,
      y: (offset.y + viewport.height / 2) / scale,
    };
  }, []);

  const scale = useMemo(
    () => ({
      get current() {
        return zoomScaleRef.current;
      },
      get value() {
        return zoomScaleRef.current;
      },
    }),
    [],
  );

  const clearBlankLongPress = useCallback(() => {
    if (blankGestureRef.current.timer) {
      clearTimeout(blankGestureRef.current.timer);
      blankGestureRef.current.timer = null;
    }
  }, []);

  const backgroundPanHandlers = useMemo(
    () => ({
      onTouchStart: (event) => {
        clearBlankLongPress();
        const touchCount = event?.nativeEvent?.touches?.length || 0;
        if (touchCount <= 1) {
          cancelPendingProgrammaticScroll();
        }
        if (!scrollEnabled || touchCount > 1) {
          blankGestureRef.current = {
            ...blankGestureRef.current,
            timer: null,
            moved: false,
            longPressHandled: false,
            tracking: false,
          };
          return;
        }

        const { pageX, pageY, locationX, locationY } = getPrimaryTouch(event);
        blankGestureRef.current = {
          timer: null,
          startPageX: pageX,
          startPageY: pageY,
          pageX,
          pageY,
          locationX,
          locationY,
          moved: false,
          longPressHandled: false,
          tracking: true,
        };
        blankGestureRef.current.timer = setTimeout(() => {
          const gesture = blankGestureRef.current;
          if (gesture.moved || !gesture.tracking) {
            return;
          }
          gesture.longPressHandled = true;
          onBlankLongPressRef?.current?.({
            phase: "start",
            pageX: gesture.pageX,
            pageY: gesture.pageY,
            canvasX: gesture.locationX,
            canvasY: gesture.locationY,
          });
        }, BLANK_LONG_PRESS_MS);
      },
      onTouchMove: (event) => {
        const gesture = blankGestureRef.current;
        if (!gesture.tracking && !gesture.longPressHandled) {
          return;
        }
        if ((event?.nativeEvent?.touches?.length || 0) > 1) {
          gesture.moved = true;
          gesture.tracking = false;
          clearBlankLongPress();
          return;
        }

        const { pageX, pageY } = getPrimaryTouch(event, gesture);
        if (gesture.longPressHandled) {
          gesture.pageX = pageX;
          gesture.pageY = pageY;
          onBlankLongPressRef?.current?.({
            phase: "move",
            pageX,
            pageY,
          });
          return;
        }
        if (
          Math.abs(pageX - gesture.startPageX) > BLANK_MOVE_CANCEL ||
          Math.abs(pageY - gesture.startPageY) > BLANK_MOVE_CANCEL
        ) {
          gesture.moved = true;
          gesture.tracking = false;
          clearBlankLongPress();
          return;
        }
        gesture.pageX = pageX;
        gesture.pageY = pageY;
      },
      onTouchEnd: (event) => {
        const gesture = blankGestureRef.current;
        const { pageX, pageY } = getPrimaryTouch(event, gesture);
        gesture.pageX = pageX;
        gesture.pageY = pageY;
        if (gesture.longPressHandled) {
          onBlankLongPressRef?.current?.({
            phase: "end",
            pageX: gesture.pageX,
            pageY: gesture.pageY,
          });
        }
        clearBlankLongPress();
        gesture.longPressHandled = false;
        gesture.tracking = false;
      },
      onTouchCancel: (event) => {
        const gesture = blankGestureRef.current;
        const { pageX, pageY } = getPrimaryTouch(event);
        gesture.pageX = pageX;
        gesture.pageY = pageY;
        if (gesture.longPressHandled) {
          onBlankLongPressRef?.current?.({
            phase: "cancel",
            pageX: gesture.pageX,
            pageY: gesture.pageY,
          });
        }
        clearBlankLongPress();
        gesture.longPressHandled = false;
        gesture.tracking = false;
      },
    }),
    [
      cancelPendingProgrammaticScroll,
      clearBlankLongPress,
      onBlankLongPressRef,
      scrollEnabled,
    ],
  );

  return {
    nativeScrollView: true,
    scrollRef,
    scrollEnabled,
    setScrollEnabled,
    handleScroll,
    handleScrollBeginDrag,
    handleCanvasLayout,
    jumpTo,
    getViewportCenter,
    scale,
    zoomPercent,
    viewportBounds,
    viewportPanHandlers: {},
    backgroundPanHandlers,
    canvasTransformStyle: null,
  };
}

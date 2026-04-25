/**
 * iOS whiteboard viewport uses native UIScrollView zoom.
 *
 * The shared PanResponder implementation is kept for Android parity work, but
 * iOS needs native pinch inertia/focal handling to avoid visible jitter.
 */

import { useCallback, useMemo, useRef, useState } from "react";
import { Dimensions } from "react-native";

const CANVAS_CENTER = 1500;
const SCROLL_RETRIES = [50, 150, 300, 500, 800];
const HEALTH_CHECK_MS = 1200;
const BLANK_LONG_PRESS_MS = 360;
const BLANK_MOVE_CANCEL = 8;

export default function useCanvasGesture({ onBlankLongPressRef } = {}) {
  const { width: windowWidth, height: windowHeight } = Dimensions.get("window");
  const initialTarget = {
    x: Math.max(0, CANVAS_CENTER - windowWidth / 2),
    y: Math.max(0, CANVAS_CENTER - windowHeight / 2),
  };

  const scrollRef = useRef(null);
  const zoomScaleRef = useRef(1);
  const offsetRef = useRef(initialTarget);
  const viewportRef = useRef({ width: windowWidth, height: windowHeight });
  const targetRef = useRef(initialTarget);
  const layoutCountRef = useRef(0);
  const retryTimers = useRef([]);
  const blankGestureRef = useRef({
    timer: null,
    pageX: 0,
    pageY: 0,
    locationX: 0,
    locationY: 0,
    moved: false,
  });

  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [zoomPercent, setZoomPercent] = useState(100);

  const syncZoomPercent = useCallback((nextScale) => {
    const percent = Math.round((nextScale || 1) * 100);
    setZoomPercent((prev) => (Math.abs(prev - percent) >= 2 ? percent : prev));
  }, []);

  const handleScroll = useCallback((event) => {
    const { contentOffset, layoutMeasurement, zoomScale } = event.nativeEvent;
    zoomScaleRef.current = zoomScale || 1;
    offsetRef.current = contentOffset || { x: 0, y: 0 };
    viewportRef.current = {
      width: layoutMeasurement?.width || windowWidth,
      height: layoutMeasurement?.height || windowHeight,
    };
    syncZoomPercent(zoomScaleRef.current);
  }, [syncZoomPercent, windowHeight, windowWidth]);

  const doScroll = useCallback((x, y) => {
    scrollRef.current?.scrollTo({ x, y, animated: false });
  }, []);

  const jumpTo = useCallback((canvasX, canvasY) => {
    const scale = zoomScaleRef.current || 1;
    const viewport = viewportRef.current;
    const x = Math.max(0, canvasX * scale - viewport.width / 2);
    const y = Math.max(0, canvasY * scale - viewport.height / 2);
    targetRef.current = { x, y };

    doScroll(x, y);

    retryTimers.current.forEach(clearTimeout);
    retryTimers.current = SCROLL_RETRIES.map((delay) =>
      setTimeout(() => doScroll(x, y), delay),
    );

    setTimeout(() => {
      const offset = offsetRef.current;
      if (Math.abs(offset.x - x) > 100 || Math.abs(offset.y - y) > 100) {
        doScroll(x, y);
      }
    }, HEALTH_CHECK_MS);
  }, [doScroll]);

  const handleCanvasLayout = useCallback(() => {
    if (layoutCountRef.current >= 5) {
      return;
    }
    layoutCountRef.current += 1;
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
      onStartShouldSetResponder: (event) =>
        scrollEnabled &&
        (event?.nativeEvent?.touches?.length || 0) <= 1,
      onMoveShouldSetResponder: () => false,
      onResponderGrant: (event) => {
        const { pageX, pageY, locationX, locationY } = event.nativeEvent;
        blankGestureRef.current = {
          timer: null,
          pageX,
          pageY,
          locationX,
          locationY,
          moved: false,
        };
        blankGestureRef.current.timer = setTimeout(() => {
          const gesture = blankGestureRef.current;
          if (gesture.moved) {
            return;
          }
          onBlankLongPressRef?.current?.({
            pageX: gesture.pageX,
            pageY: gesture.pageY,
            canvasX: gesture.locationX,
            canvasY: gesture.locationY,
          });
        }, BLANK_LONG_PRESS_MS);
      },
      onResponderMove: (event) => {
        const gesture = blankGestureRef.current;
        const { pageX, pageY } = event.nativeEvent;
        if (
          Math.abs(pageX - gesture.pageX) > BLANK_MOVE_CANCEL ||
          Math.abs(pageY - gesture.pageY) > BLANK_MOVE_CANCEL
        ) {
          gesture.moved = true;
          clearBlankLongPress();
        }
      },
      onResponderRelease: clearBlankLongPress,
      onResponderTerminate: clearBlankLongPress,
      onResponderTerminationRequest: () => true,
    }),
    [clearBlankLongPress, onBlankLongPressRef, scrollEnabled],
  );

  return {
    nativeScrollView: true,
    scrollRef,
    scrollEnabled,
    setScrollEnabled,
    handleScroll,
    handleCanvasLayout,
    jumpTo,
    getViewportCenter,
    scale,
    zoomPercent,
    viewportPanHandlers: {},
    backgroundPanHandlers,
    canvasTransformStyle: null,
  };
}

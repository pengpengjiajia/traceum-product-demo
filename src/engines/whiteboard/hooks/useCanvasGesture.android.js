import { createCanvasGestureHook } from "./useCanvasGesture.shared";
import { WHITEBOARD_GESTURE } from "../whiteboardGestureConfig";

const useCanvasGesture = createCanvasGestureHook({
  platform: "android",
  moveCancel: WHITEBOARD_GESTURE.BLANK_MOVE_CANCEL_PX,
  longPressMs: WHITEBOARD_GESTURE.BLANK_LONG_PRESS_MS,
});

export default useCanvasGesture;

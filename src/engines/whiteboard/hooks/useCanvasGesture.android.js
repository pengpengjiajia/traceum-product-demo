import { createCanvasGestureHook } from "./useCanvasGesture.shared";

const useCanvasGesture = createCanvasGestureHook({
  platform: "android",
  moveCancel: 6,
  longPressMs: 260,
});

export default useCanvasGesture;

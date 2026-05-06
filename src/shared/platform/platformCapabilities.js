import { Platform } from "react-native";

let speechRecognitionModule = null;

try {
  speechRecognitionModule = require("expo-speech-recognition");
} catch (_error) {
  speechRecognitionModule = null;
}

export const platformOS = Platform.OS;
export const isIOS = platformOS === "ios";
export const isAndroid = platformOS === "android";

// InputAccessoryView 只在 iOS 真正挂到系统键盘顶部。
export const supportsKeyboardAccessory = isIOS;
export const keyboardAccessoryShowEvent = isIOS ? "keyboardWillShow" : "keyboardDidShow";
export const keyboardAccessoryHideEvent = isIOS ? "keyboardWillHide" : "keyboardDidHide";
export const supportsDenseGlassBlur = isIOS;
export const screenKeyboardAvoidBehavior = isIOS ? "padding" : "height";
export const modalKeyboardAvoidBehavior = isIOS ? "padding" : undefined;
export const searchOverlaySearchBarPaddingTop = isAndroid ? 12 : 8;
export const supportsScrollBounce = isIOS;
export const prefersScrollViewDrivenOverlayPull = isIOS;
export const platformMonospaceFontFamily = isIOS ? "Menlo" : "monospace";
// 白板点阵背景属于基线视觉，不允许因为平台不同直接消失。
export const supportsLargeCanvasSvgGrid = true;
// 白板新增主路径统一收口到头部动作入口；背景长按菜单不再作为产品主能力。
export const supportsWhiteboardBackgroundRadialMenu = false;
// Markdown live preview 目前依赖“预览 Text 覆盖真实 TextInput”的双层渲染；
// Android 中文 IME 合成态会再次绘制输入层文字，必须统一降级。
export const supportsOverlayTextPreview = isIOS;

// 当前系统日历 / 提醒事项同步仍然是 Apple-only 语义。
export const supportsAppleCalendarSync = isIOS;
export const supportsAppleReminderSync = isIOS;
export const supportsSystemCalendarRoundtrip = supportsAppleCalendarSync;

// 语音识别模块是可选原生能力；模块不存在时必须允许安全降级。
export const supportsSpeechRecognition = !!speechRecognitionModule;

export const canRenderAppleSyncSettings =
  supportsAppleCalendarSync ||
  supportsAppleReminderSync ||
  supportsSystemCalendarRoundtrip;

export function getPlatformCapabilitySnapshot() {
  return {
    platformOS,
    isIOS,
    isAndroid,
    supportsKeyboardAccessory,
    keyboardAccessoryShowEvent,
    keyboardAccessoryHideEvent,
    supportsDenseGlassBlur,
    screenKeyboardAvoidBehavior,
    modalKeyboardAvoidBehavior,
    searchOverlaySearchBarPaddingTop,
    supportsScrollBounce,
    prefersScrollViewDrivenOverlayPull,
    platformMonospaceFontFamily,
    supportsLargeCanvasSvgGrid,
    supportsWhiteboardBackgroundRadialMenu,
    supportsOverlayTextPreview,
    supportsAppleCalendarSync,
    supportsAppleReminderSync,
    supportsSystemCalendarRoundtrip,
    supportsSpeechRecognition,
    canRenderAppleSyncSettings,
  };
}

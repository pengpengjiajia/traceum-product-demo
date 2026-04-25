import { ActionSheetIOS, Alert, Platform } from "react-native";

let dialogHostBridge = null;

export function registerPlatformDialogHost(bridge) {
  dialogHostBridge = bridge;
  return () => {
    if (dialogHostBridge === bridge) {
      dialogHostBridge = null;
    }
  };
}

function normalizePromptButtons(callbackOrButtons) {
  if (typeof callbackOrButtons === "function") {
    return [
      { text: "取消", style: "cancel" },
      { text: "确定", onPress: callbackOrButtons },
    ];
  }

  if (Array.isArray(callbackOrButtons) && callbackOrButtons.length > 0) {
    return callbackOrButtons;
  }

  return [{ text: "确定" }];
}

export function getPromptSubmitButton(buttons = []) {
  const preferredButton = [...buttons]
    .reverse()
    .find((button) => button.style !== "cancel" && button.style !== "destructive");
  if (preferredButton) {
    return preferredButton;
  }

  return [...buttons].reverse().find((button) => button.style !== "cancel") || null;
}

function normalizePromptRequest(
  title,
  message,
  callbackOrButtons,
  type = "plain-text",
  defaultValue = "",
  keyboardType,
) {
  return {
    title,
    message,
    type,
    defaultValue: defaultValue || "",
    keyboardType,
    buttons: normalizePromptButtons(callbackOrButtons),
  };
}

export function prompt(
  title,
  message,
  callbackOrButtons,
  type = "plain-text",
  defaultValue = "",
  keyboardType,
) {
  if (Platform.OS === "ios" && typeof Alert.prompt === "function") {
    Alert.prompt(
      title,
      message,
      callbackOrButtons,
      type,
      defaultValue,
      keyboardType,
    );
    return;
  }

  const request = normalizePromptRequest(
    title,
    message,
    callbackOrButtons,
    type,
    defaultValue,
    keyboardType,
  );

  if (dialogHostBridge?.showPrompt) {
    dialogHostBridge.showPrompt(request);
    return;
  }

  const confirmButton = getPromptSubmitButton(request.buttons) || request.buttons[0];
  Alert.alert(request.title, request.message, [
    { text: "取消", style: "cancel" },
    {
      text: confirmButton?.text || "确定",
      style: confirmButton?.style,
      onPress: () => confirmButton?.onPress?.(request.defaultValue),
    },
  ]);
}

export function showActionSheetWithOptions(options, callback) {
  if (Platform.OS === "ios") {
    ActionSheetIOS.showActionSheetWithOptions(options, callback);
    return;
  }

  if (dialogHostBridge?.showActionSheet) {
    dialogHostBridge.showActionSheet({ options, callback });
    return;
  }

  const alertButtons = (options.options || []).map((label, index) => ({
    text: label,
    style:
      index === options.destructiveButtonIndex
        ? "destructive"
        : index === options.cancelButtonIndex
          ? "cancel"
          : "default",
    onPress: () => callback?.(index),
  }));

  Alert.alert(options.title || "操作", options.message, alertButtons);
}

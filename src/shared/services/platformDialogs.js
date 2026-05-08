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

function getDialogLabels() {
  return (
    dialogHostBridge?.getLabels?.() || {
      cancel: "取消",
      confirm: "确定",
      operation: "操作",
    }
  );
}

function normalizePromptButtons(callbackOrButtons, labels) {
  if (typeof callbackOrButtons === "function") {
    return [
      { text: labels.cancel, style: "cancel" },
      { text: labels.confirm, onPress: callbackOrButtons },
    ];
  }

  if (Array.isArray(callbackOrButtons) && callbackOrButtons.length > 0) {
    return callbackOrButtons;
  }

  return [{ text: labels.confirm }];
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
  const labels = getDialogLabels();

  return {
    title,
    message,
    type,
    defaultValue: defaultValue || "",
    keyboardType,
    buttons: normalizePromptButtons(callbackOrButtons, labels),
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
  const labels = getDialogLabels();
  Alert.alert(request.title, request.message, [
    { text: labels.cancel, style: "cancel" },
    {
      text: confirmButton?.text || labels.confirm,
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

  Alert.alert(options.title || getDialogLabels().operation, options.message, alertButtons);
}

import React, { useCallback, useEffect, useRef } from "react";
import { Keyboard } from "react-native";

import MarkdownToolbar from "@engines/thought-template/MarkdownToolbar";

export default function KeyboardMarkdownAccessoryBase({
  enabled = true,
  keyboardVisible = false,
  iosAccessoryId,
  renderAccessory = null,
  value,
  selection,
  onChangeText,
  onSelectionUpdate,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onPickImage = null,
  onPickBottomImage = null,
  commandTargetRef = null,
}) {
  const previousKeyboardVisibleRef = useRef(keyboardVisible);

  const exitMarkdownEditing = useCallback(() => {
    commandTargetRef?.current?.exitMarkdownEditing?.();
  }, [commandTargetRef]);

  const handleDismissKeyboard = useCallback(() => {
    commandTargetRef?.current?.exitMarkdownEditing?.();
    commandTargetRef?.current?.blur?.();
    Keyboard.dismiss();
  }, [commandTargetRef]);

  useEffect(() => {
    const wasKeyboardVisible = previousKeyboardVisibleRef.current;
    previousKeyboardVisibleRef.current = keyboardVisible;
    if (!wasKeyboardVisible || keyboardVisible) return undefined;

    exitMarkdownEditing();
    const confirmExitTimer = setTimeout(exitMarkdownEditing, 120);
    return () => clearTimeout(confirmExitTimer);
  }, [exitMarkdownEditing, keyboardVisible]);

  if (!enabled) {
    return null;
  }

  const toolbar = (
    <MarkdownToolbar
      value={value}
      selection={selection}
      onChangeText={onChangeText}
      onSelectionUpdate={onSelectionUpdate}
      onUndo={onUndo}
      onRedo={onRedo}
      canUndo={canUndo}
      canRedo={canRedo}
      onPickImage={onPickImage}
      onPickBottomImage={onPickBottomImage}
      commandTargetRef={commandTargetRef}
      resetSignal={keyboardVisible ? 1 : 0}
      onDismissKeyboard={handleDismissKeyboard}
    />
  );

  if (renderAccessory) {
    return renderAccessory(toolbar);
  }

  if (!keyboardVisible) {
    return null;
  }

  return toolbar;
}

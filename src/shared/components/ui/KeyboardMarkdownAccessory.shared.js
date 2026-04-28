import React, { useCallback } from "react";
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
  const handleDismissKeyboard = useCallback(() => {
    commandTargetRef?.current?.blur?.();
    Keyboard.dismiss();
  }, [commandTargetRef]);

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

import React from "react";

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
}) {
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

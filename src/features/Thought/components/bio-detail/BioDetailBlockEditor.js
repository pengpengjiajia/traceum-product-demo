import React, { useCallback } from "react";
import { View } from "react-native";

import ThoughtDocumentEditor from "@engines/thought-template/ThoughtDocumentEditor";

import styles from "../../screens/BioDetailScreen.styles";

export default function BioDetailBlockEditor({
  content,
  isEditMode,
  setIsEditMode,
  onChangeText,
  onMentionStateChange,
  onSelectionStateChange,
  methodsRef,
  onPreviewImage,
  onRequestDeleteImage,
  placeholder,
  readOnly = false,
}) {
  const markEditing = useCallback(() => {
    if (readOnly) return;
    setIsEditMode(true);
  }, [readOnly, setIsEditMode]);

  const handleChangeText = useCallback(
    (nextText, meta) => {
      if (readOnly) return;
      setIsEditMode(true);
      onChangeText?.(nextText, meta);
    },
    [onChangeText, readOnly, setIsEditMode],
  );

  const handleSelectionStateChange = useCallback(
    (selection) => {
      onSelectionStateChange?.(selection);
    },
    [onSelectionStateChange],
  );

  return (
    <View style={styles.editorActiveBlock}>
      <ThoughtDocumentEditor
        style={styles.editorDocument}
        value={content || ""}
        onChangeText={handleChangeText}
        onMentionStateChange={onMentionStateChange}
        onSelectionStateChange={handleSelectionStateChange}
        methodsRef={methodsRef}
        onPreviewImage={onPreviewImage}
        onRequestDeleteImage={onRequestDeleteImage}
        placeholder={placeholder}
        autoFocus={isEditMode && !readOnly}
        editable={isEditMode}
        onFocus={markEditing}
        readOnly={readOnly}
      />
    </View>
  );
}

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
  placeholder,
}) {
  const markEditing = useCallback(() => {
    setIsEditMode(true);
  }, [setIsEditMode]);

  const handleChangeText = useCallback(
    (nextText, meta) => {
      setIsEditMode(true);
      onChangeText?.(nextText, meta);
    },
    [onChangeText, setIsEditMode],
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
        placeholder={placeholder}
        autoFocus={isEditMode}
        onFocus={markEditing}
      />
    </View>
  );
}

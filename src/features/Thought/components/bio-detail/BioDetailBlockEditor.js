import React, { useCallback } from "react";
import { View } from "react-native";

import LiveMarkdownEditor from "@engines/thought-template/LiveMarkdownEditor";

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
  placeholderTextColor,
}) {
  const handleFocus = useCallback(() => {
    setIsEditMode(true);
  }, [setIsEditMode]);

  const handleChangeText = useCallback(
    (nextText) => {
      setIsEditMode(true);
      onChangeText?.(nextText);
    },
    [onChangeText, setIsEditMode],
  );

  const handleSelectionStateChange = useCallback(
    (selection) => {
      setIsEditMode(true);
      onSelectionStateChange?.(selection);
    },
    [onSelectionStateChange, setIsEditMode],
  );

  return (
    <View style={styles.editorActiveBlock}>
      <LiveMarkdownEditor
        style={styles.editorInput}
        value={content || ""}
        onChangeText={handleChangeText}
        onMentionStateChange={onMentionStateChange}
        onSelectionStateChange={handleSelectionStateChange}
        methodsRef={methodsRef}
        onPreviewImage={onPreviewImage}
        placeholder={placeholder}
        placeholderTextColor={placeholderTextColor}
        showStyledPreview={true}
        syntaxVisibility="hidden"
        semanticHeadingScale={false}
        autoFocus={isEditMode && !(content || "").trim()}
        onFocus={handleFocus}
      />
    </View>
  );
}

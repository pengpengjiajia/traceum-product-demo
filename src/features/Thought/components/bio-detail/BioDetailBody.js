import React, { memo, useCallback, useMemo, useRef } from "react";
import { View, Text, TextInput, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";

import Bounceable from "@shared/components/ui/Bounceable";
import KeyboardMarkdownAccessory from "@shared/components/ui/KeyboardMarkdownAccessory";
import { useLanguage } from "@shared/i18n";
import { getThoughtTagAttribute } from "@shared/theme/constants";
import { formatLocalDate } from "@shared/utils/date";
import MentionAssistPanel from "@engines/thought-template/MentionAssistPanel";
import ActionMomentList from "../../Schedule/components/ActionMomentList";
import BioDetailBlockEditor from "./BioDetailBlockEditor";
import useEditorAccessoryStack from "./useEditorAccessoryStack";

import styles, {
  COLORS,
} from "../../screens/BioDetailScreen.styles";

const BottomImageThumb = memo(function BottomImageThumb({
  uri,
  index,
  onPreview,
  onRemove,
  onRequestDelete,
  readOnly,
}) {
  const longPressTriggeredRef = useRef(false);

  const handlePreview = useCallback(() => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    onPreview(uri, index);
  }, [index, onPreview, uri]);

  const handleRemove = useCallback(() => {
    onRemove(index);
  }, [index, onRemove]);

  const handleLongPress = useCallback(() => {
    if (readOnly) return;
    longPressTriggeredRef.current = true;
    onRequestDelete?.(uri, index);
  }, [index, onRequestDelete, readOnly, uri]);

  return (
    <View style={styles.previewImageWrapper}>
      <Bounceable
        onPress={handlePreview}
        onLongPress={handleLongPress}
        delayLongPress={320}
        style={styles.previewImagePress}
      >
        <Image source={{ uri }} style={styles.previewImage} contentFit="cover" />
      </Bounceable>
      {!readOnly ? (
        <Bounceable style={styles.removeImageBtn} onPress={handleRemove}>
          <Ionicons name="close" size={14} color="#FFF" />
        </Bounceable>
      ) : null}
    </View>
  );
});

function BioDetailBody({
  navigation,
  readOnly = false,
  title,
  setTitle,
  thoughtColor,
  thoughtTagLabel,
  setShowColorPicker,
  content,
  images,
  isEditMode,
  setIsEditMode,
  handleTextChange,
  setMentionState,
  contentSelection,
  setContentSelection,
  methodsRef,
  setPreviewImage,
  onRequestDeleteInlineImage,
  onRequestDeleteBottomImage,
  iterationLogs,
  setSelectedIterationLog,
  plantedPlans,
  backlinks,
  mentionState,
  handleSelectSuggestion,
  toolbarContent,
  handleCreateNewThought,
  handleCreateNewEntity,
  handleJumpToEntity,
  keyboardVisible,
  handleUndo,
  handleRedo,
  canUndo,
  canRedo,
  pickImages,
  pickInlineImage,
  removeImage,
  onScroll,
  actionMoments = [],
  momentDate,
}) {
  const { t } = useLanguage();
  const tagAttribute = useMemo(
    () => getThoughtTagAttribute(thoughtTagLabel, thoughtColor),
    [thoughtColor, thoughtTagLabel],
  );

  const handleOpenColorPicker = useCallback(
    () => {
      if (!readOnly) setShowColorPicker(true);
    },
    [readOnly, setShowColorPicker],
  );

  const handleSelectionUpdate = useCallback(
    (newSel) => {
      setContentSelection(newSel);
      if (methodsRef.current?.setSelection) {
        methodsRef.current.setSelection(newSel);
      }
      if (methodsRef.current?.focus) {
        methodsRef.current.focus();
      }
    },
    [methodsRef, setContentSelection],
  );

  const hasBottomImages = Array.isArray(images) && images.length > 0;
  const hasActionMoments = actionMoments.length > 0;
  const hasFooterSections =
    iterationLogs.length > 0 ||
    plantedPlans.length > 0 ||
    backlinks.length > 0 ||
    hasActionMoments;
  const {
    scrollRef,
    documentContentStyle,
    documentScrollInsets,
    mentionAssistOverlayStyle,
    handleDocumentLayout,
    handleDocumentScroll,
    handleMentionPanelLayout,
    handleMarkdownToolbarLayout,
    showMentionAssistPanel,
  } = useEditorAccessoryStack({
    keyboardVisible,
    mentionState,
    toolbarContent,
    onScroll,
  });

  const handlePreviewBottomImage = useCallback(
    (uri, index) =>
      setPreviewImage({
        uri,
        kind: "bottom",
        index,
        deletable: true,
      }),
    [setPreviewImage],
  );

  const handlePreviewInlineImage = useCallback(
    (uri, imageMeta) =>
      setPreviewImage({
        ...(imageMeta || {}),
        uri: imageMeta?.uri || uri,
        displayUri: imageMeta?.displayUri || uri,
        kind: "inline",
        deletable: true,
      }),
    [setPreviewImage],
  );

  const handleRemoveBottomImage = useCallback(
    (index) => removeImage?.(index),
    [removeImage],
  );

  return (
    <View style={styles.flex1}>
      <ScrollView
        ref={scrollRef}
        style={styles.scrollContainer}
        contentContainerStyle={documentContentStyle}
        contentInset={documentScrollInsets}
        contentInsetAdjustmentBehavior="never"
        scrollIndicatorInsets={documentScrollInsets}
        automaticallyAdjustContentInsets={false}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="none"
        onLayout={handleDocumentLayout}
        onScroll={handleDocumentScroll}
        scrollEventThrottle={16}
      >
        <TextInput
          style={styles.titleInput}
          placeholder={t("thoughts.editor.titlePlaceholder", "标题")}
          placeholderTextColor="#C7C7CC"
          value={title}
          onChangeText={setTitle}
          editable={!readOnly}
          multiline
          scrollEnabled={false}
          blurOnSubmit
        />

        {thoughtTagLabel || thoughtColor ? (
          <Bounceable
            onPress={handleOpenColorPicker}
            style={styles.colorLabelRow}
          >
            {tagAttribute ? (
              <View
                style={[
                  styles.colorLabelPill,
                  {
                    backgroundColor: tagAttribute.color + "18",
                    borderColor: tagAttribute.color + "40",
                  },
                ]}
              >
                <View
                  style={[
                    styles.colorLabelDot,
                    { backgroundColor: tagAttribute.color },
                  ]}
                />
                <Text style={[styles.colorLabelText, { color: tagAttribute.color }]}>
                  {tagAttribute.label}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={14}
                  color={tagAttribute.color}
                  style={styles.colorLabelChevron}
                />
              </View>
            ) : null}
          </Bounceable>
        ) : null}

        <View style={styles.editorContainer}>
          <BioDetailBlockEditor
            content={content}
            isEditMode={isEditMode}
            setIsEditMode={setIsEditMode}
            onChangeText={handleTextChange}
            onMentionStateChange={setMentionState}
            onSelectionStateChange={setContentSelection}
            methodsRef={methodsRef}
            onPreviewImage={handlePreviewInlineImage}
            onRequestDeleteImage={onRequestDeleteInlineImage}
            placeholder={t("thoughts.editor.bodyPlaceholder", "点击此处开始编写...")}
            placeholderTextColor="#C7C7CC"
            readOnly={readOnly}
          />
        </View>

        {hasBottomImages ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.imagePreview}
            contentContainerStyle={styles.imagePreviewContent}
            keyboardShouldPersistTaps="handled"
          >
            {images.map((uri, index) => (
              <BottomImageThumb
                key={`${uri}_${index}`}
                uri={uri}
                index={index}
                onPreview={handlePreviewBottomImage}
                onRemove={handleRemoveBottomImage}
                onRequestDelete={onRequestDeleteBottomImage}
                readOnly={readOnly}
              />
            ))}
          </ScrollView>
        ) : null}

        {hasFooterSections ? (
          <>
            <View style={styles.detailFooterSpacer} />
            <View style={styles.detailFooterContainer}>
              {iterationLogs.length > 0 && (
                <View style={styles.iterationContainer}>
                  <View style={styles.iterationHeader}>
                    <Ionicons name="time-outline" size={16} color={COLORS.secondaryText} />
                    <Text style={styles.iterationHeaderText}>
                      {t("thoughts.editor.iterationHistory", "迭代历史 ({{count}})", {
                        count: iterationLogs.length,
                      })}
                    </Text>
                  </View>
                  {iterationLogs.map((log) => (
                    <View key={log.id} style={styles.iterationCard}>
                      <Bounceable
                        onPress={() => setSelectedIterationLog(log)}
                        style={styles.iterationContent}
                      >
                        <View style={styles.iterationMeta}>
                          <Text style={styles.iterationDate}>
                            {log.date || formatLocalDate(new Date(log.created_at))}
                          </Text>
                        </View>
                        {log.title ? (
                          <Text style={styles.iterationTitle} numberOfLines={2}>
                            {log.title}
                          </Text>
                        ) : null}
                        {log.content ? (
                          <Text style={styles.iterationText} numberOfLines={4}>
                            {log.content}
                          </Text>
                        ) : null}
                        {Array.isArray(log.images) && log.images.length > 0 && (
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={styles.iterationImages}
                          >
                            {log.images.map((uri, imgIdx) => (
                              <Image
                                key={imgIdx}
                                source={{ uri }}
                                style={styles.iterationThumb}
                                contentFit="cover"
                              />
                            ))}
                          </ScrollView>
                        )}
                      </Bounceable>
                    </View>
                  ))}
                </View>
              )}

              {plantedPlans.length > 0 && (
                <View style={styles.plantedContainer}>
                  <Text style={styles.plantedHeader}>
                    {t("thoughts.editor.plantedPlans", "已建立规划")}
                  </Text>
                  {plantedPlans.map((plan) => {
                    const typeMap = {
                      habit: `⚡ ${t("domain.planTypes.habit", "行动")}`,
                      project: `📋 ${t("domain.planTypes.project", "项目")}`,
                      goal: `🎯 ${t("domain.planTypes.goal", "长期目标")}`,
                    };
                    return (
                      <View key={plan.id} style={styles.plantedItem}>
                        <Text style={styles.plantedText}>
                          {typeMap[plan.type] || plan.type}：{plan.title}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}

              {backlinks.length > 0 ? (
                <View style={styles.backlinksContainer}>
                  <Text style={styles.backlinksHeader}>
                    {t("thoughts.editor.mentionedByThoughts", "被以下想法提及 ({{count}})", {
                      count: backlinks.length,
                    })}
                  </Text>
                  {backlinks.map((link) => (
                    <Bounceable
                      key={link.id}
                      style={styles.backlinkItem}
                      onPress={() =>
                        navigation.push("BioDetail", {
                          bioItem: { ...link, type: link.type || "thought" },
                          onSave: null,
                          onDelete: null,
                        })
                      }
                    >
                      <Ionicons
                        name="link-outline"
                        size={16}
                        color="#666"
                        style={styles.backlinkIcon}
                      />
                      <View style={styles.flex1}>
                        <Text style={styles.backlinkTitle} numberOfLines={1}>
                          {link.title || t("common.untitled", "无题")}
                        </Text>
                        <Text style={styles.backlinkDate}>{link.date}</Text>
                      </View>
                    </Bounceable>
                  ))}
                </View>
              ) : null}

              {hasActionMoments ? (
                <ActionMomentList momentDate={momentDate} />
              ) : null}
            </View>
          </>
        ) : null}
      </ScrollView>

      <View style={styles.bottomContainer}>
        {!readOnly ? (
          <View
            style={styles.markdownAccessoryHost}
            onLayout={handleMarkdownToolbarLayout}
          >
            <KeyboardMarkdownAccessory
              enabled={true}
              keyboardVisible={keyboardVisible}
              value={content}
              selection={contentSelection}
              onChangeText={handleTextChange}
              onSelectionUpdate={handleSelectionUpdate}
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={canUndo}
              canRedo={canRedo}
              onPickImage={pickInlineImage}
              onPickBottomImage={pickImages}
              commandTargetRef={methodsRef}
            />
          </View>
        ) : null}
      </View>

      {!readOnly && showMentionAssistPanel && (
        <View pointerEvents="box-none" style={mentionAssistOverlayStyle}>
          <View
            style={styles.mentionAssistHost}
            onLayout={handleMentionPanelLayout}
          >
            <MentionAssistPanel
              mentionState={mentionState}
              toolbarContent={toolbarContent}
              onSelectSuggestion={handleSelectSuggestion}
              onCreateNewThought={handleCreateNewThought}
              onCreateNewEntity={handleCreateNewEntity}
              onJumpToEntity={handleJumpToEntity}
            />
            <View style={styles.mentionAccessoryGap} pointerEvents="none" />
          </View>
        </View>
      )}
    </View>
  );
}

const localStyles = StyleSheet.create({
  actionMomentsContainer: {
    marginTop: 12,
  },
  actionMomentsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  actionMomentsHeaderText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.secondaryText,
    marginLeft: 6,
  },
  actionMomentCard: {
    backgroundColor: "rgba(0,0,0,0.03)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 6,
  },
  actionMomentActionTitle: {
    fontSize: 13,
    fontWeight: "500",
    color: COLORS.secondaryText,
    marginBottom: 2,
  },
  actionMomentText: {
    fontSize: 15,
    color: "#2C2C2E",
    lineHeight: 22,
  },
});

export default memo(BioDetailBody);

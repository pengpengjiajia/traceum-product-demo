import React, { memo, useCallback, useMemo } from "react";
import { View, Text, TextInput, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";

import Bounceable from "@shared/components/ui/Bounceable";
import KeyboardMarkdownAccessory from "@shared/components/ui/KeyboardMarkdownAccessory";
import { TYPE_CONFIG } from "@engines/thought-template/AutocompleteInput";
import { getThoughtTagAttribute } from "@shared/theme/constants";
import { formatLocalDate } from "@shared/utils/date";
import BioDetailBlockEditor from "./BioDetailBlockEditor";

import styles, { COLORS } from "../../screens/BioDetailScreen.styles";

const BottomImageThumb = memo(function BottomImageThumb({
  uri,
  index,
  onPreview,
  onRemove,
}) {
  const handlePreview = useCallback(() => {
    onPreview(uri, index);
  }, [index, onPreview, uri]);

  const handleRemove = useCallback(() => {
    onRemove(index);
  }, [index, onRemove]);

  return (
    <View style={styles.previewImageWrapper}>
      <Bounceable onPress={handlePreview} style={styles.previewImagePress}>
        <Image source={uri} style={styles.previewImage} contentFit="cover" />
      </Bounceable>
      <Bounceable style={styles.removeImageBtn} onPress={handleRemove}>
        <Ionicons name="close" size={14} color="#FFF" />
      </Bounceable>
    </View>
  );
});

function BioDetailBody({
  navigation,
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
  iterationLogs,
  setSelectedIterationLog,
  plantedPlans,
  backlinks,
  onSave,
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
}) {
  const tagAttribute = useMemo(
    () => getThoughtTagAttribute(thoughtTagLabel, thoughtColor),
    [thoughtColor, thoughtTagLabel],
  );

  const handleOpenColorPicker = useCallback(
    () => setShowColorPicker(true),
    [setShowColorPicker],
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
        uri,
        ...(imageMeta || {}),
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
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollPadTop}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <TextInput
          style={styles.titleInput}
          placeholder="标题"
          placeholderTextColor="#C7C7CC"
          value={title}
          onChangeText={setTitle}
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
            placeholder="点击此处开始编写..."
            placeholderTextColor="#C7C7CC"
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
              />
            ))}
          </ScrollView>
        ) : null}

        {iterationLogs.length > 0 && (
          <View style={styles.iterationContainer}>
            <View style={styles.iterationHeader}>
              <Ionicons name="time-outline" size={16} color={COLORS.secondaryText} />
              <Text style={styles.iterationHeaderText}>
                迭代历史 ({iterationLogs.length})
              </Text>
            </View>
            {iterationLogs.map((log, index) => (
              <View key={log.id} style={styles.iterationCard}>
                <View style={styles.timelineTrack}>
                  <View style={styles.timelineDot} />
                  {index < iterationLogs.length - 1 && (
                    <View style={styles.timelineLine} />
                  )}
                </View>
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
                          source={uri}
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
            <Text style={styles.plantedHeader}>🌱 已种植为</Text>
            {plantedPlans.map((plan) => {
              const typeMap = {
                habit: "⚡ 行动",
                project: "📋 项目",
                goal: "🎯 目标",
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

        {backlinks.length > 0 && (
          <View style={styles.backlinksContainer}>
            <Text style={styles.backlinksHeader}>
              被以下想法提及 ({backlinks.length})
            </Text>
            {backlinks.map((link) => (
              <Bounceable
                key={link.id}
                style={styles.backlinkItem}
                onPress={() =>
                  navigation.push("BioDetail", {
                    bioItem: link,
                    onSave,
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
                    {link.title || "无题"}
                  </Text>
                  <Text style={styles.backlinkDate}>{link.date}</Text>
                </View>
              </Bounceable>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomContainer}>
        {mentionState?.showSuggestions && (
          <View style={styles.suggestionsContainer}>
            <ScrollView
              style={styles.suggestionsScroll}
              keyboardShouldPersistTaps="always"
            >
              {Object.entries(mentionState.groupedSuggestions || {}).map(
                ([type, items]) => {
                  const config = TYPE_CONFIG[type] || {
                    icon: "help-circle-outline",
                    label: type,
                    color: "#666",
                  };
                  return (
                    <View key={type}>
                      <View style={styles.groupHeader}>
                        <Ionicons name={config.icon} size={14} color={config.color} />
                        <Text style={[styles.groupTitle, { color: config.color }]}>
                          {config.label}
                        </Text>
                      </View>
                      {items.map((item) => (
                        <Bounceable
                          key={item.id}
                          style={styles.suggestionItem}
                          onPress={() => handleSelectSuggestion(item)}
                        >
                          <Text style={styles.suggestionText}>{item.title}</Text>
                        </Bounceable>
                      ))}
                    </View>
                  );
                },
              )}
            </ScrollView>
          </View>
        )}

        {toolbarContent && (
          <View style={styles.keyboardToolbar}>
            {toolbarContent.type === "create" ? (
              <View style={styles.toolbarCreateRow}>
                <Bounceable
                  style={styles.keyboardToolbarBtn}
                  onPress={handleCreateNewThought}
                >
                  <Ionicons name="add-circle" size={18} color="#3C3C43" />
                  <Text style={styles.keyboardToolbarText} numberOfLines={1}>
                    新建想法: "{toolbarContent.query}"
                  </Text>
                </Bounceable>
                <View style={styles.toolbarDivider} />
                <Bounceable
                  style={styles.keyboardToolbarBtn}
                  onPress={handleCreateNewEntity}
                >
                  <Ionicons name="add-circle" size={18} color="#3C3C43" />
                  <Text style={styles.keyboardToolbarText} numberOfLines={1}>
                    新建实体: "{toolbarContent.query}"
                  </Text>
                </Bounceable>
              </View>
            ) : toolbarContent.type === "jump" ? (
              <View style={styles.toolbarCreateRow}>
                <Bounceable
                  style={styles.keyboardToolbarBtn}
                  onPress={() => handleJumpToEntity(toolbarContent.query)}
                >
                  <Ionicons name="arrow-forward-circle" size={18} color="#3C3C43" />
                  <Text style={styles.keyboardToolbarText}>
                    跳转到: "{toolbarContent.query}"
                  </Text>
                </Bounceable>
              </View>
            ) : null}
          </View>
        )}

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
        />
      </View>
    </View>
  );
}

export default memo(BioDetailBody);

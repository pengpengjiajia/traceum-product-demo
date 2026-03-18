import React, { useEffect, useCallback } from "react";
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  Image, ScrollView, Alert, Dimensions, Keyboard,
  KeyboardAvoidingView, Platform, Modal, InputAccessoryView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Markdown from "react-native-markdown-display";
import AutocompleteInput, { TYPE_CONFIG } from "@shared/components/ui/AutocompleteInput";
import MarkdownToolbar from "@shared/components/ui/MarkdownToolbar";
import { SOUL_COLORS, CUSTOM_PALETTE_OPTIONS, getSoulAttribute } from "@shared/theme/constants";
import { addColorLabel, deleteColorLabel } from "@shared/database";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import GraphView from "@shared/components/charts/GraphView";
import styles, { COLORS, markdownStyles } from "./BioDetailScreen.styles";
import useBioEditor from "../hooks/useBioEditor";

const { width } = Dimensions.get("window");

export default function BioDetailScreen({ route, navigation }) {
  const {
    bioItem, onSave, onDelete, linkedEntity,
    defaultTitle, defaultContent,
  } = route.params || {};

  const {
    // State
    date, setDate, title, setTitle, content, setContent,
    images, setImages, backlinks, iterationLogs,
    plantedPlans, showPlantMenu, setShowPlantMenu,
    thoughtColor, setThoughtColor,
    showColorPicker, setShowColorPicker,
    customColorInput, setCustomColorInput,
    customLabelInput, setCustomLabelInput,
    userLabels, showAddSection, setShowAddSection,
    mentionState, setMentionState,
    keyboardVisible, setKeyboardVisible,
    contentSelection, setContentSelection,
    isEditMode, setIsEditMode,
    methodsRef,
    previewImage, setPreviewImage,
    isCalendarVisible, setIsCalendarVisible,
    isMiniGraphVisible, setIsMiniGraphVisible,
    miniGraphData,
    selectedIterationLog, setSelectedIterationLog,
    isStageThought, toolbarContent,
    // Handlers
    handleTextChange, handleUndo, handleRedo,
    canUndo, canRedo,
    undoStackRef, redoStackRef,
    handleIterate, plantAs, handleDeleteLog,
    handleGoBack, saveNowRef,
    pickImages, removeImage, handleDelete,
    handleChangeDate, handleJumpToEntity,
    handleCreateNewThought, handleCreateNewEntity,
    handleSelectSuggestion, handleOpenMiniGraph,
    loadUserLabels,
  } = useBioEditor({
    bioItem, onSave, onDelete, linkedEntity,
    defaultTitle, defaultContent, navigation,
  });

  // 监听键盘显示/隐藏
  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
    });
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);

  // ── beforeRemove：页面被移除时自动保存（覆盖右滑返回、goBack 等所有场景）──
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', () => {
      // 立即保存（取消 debounce timer）
      saveNowRef.current();
    });
    return unsubscribe;
  }, [navigation, saveNowRef]);


  return (
    <SafeAreaView style={styles.container}>


      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollPadBottom}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
        >
          {/* Title Input */}
          <TextInput
            style={styles.titleInput}
            placeholder="标题"
            placeholderTextColor="#C7C7CC"
            value={title}
            onChangeText={setTitle}
          />

          {/* 颜色标签 — 仅在已设置时显示 */}
          {thoughtColor ? (
            <TouchableOpacity
              onPress={() => setShowColorPicker(true)}
              style={styles.colorLabelRow}
            >
              {(() => {
                const attr = getSoulAttribute(thoughtColor);
                return (
                  <View style={[styles.colorLabelPill, { backgroundColor: attr.color + '18', borderColor: attr.color + '40' }]}>
                    <View style={[styles.colorLabelDot, { backgroundColor: attr.color }]} />
                    <Text style={[styles.colorLabelText, { color: attr.color }]}>
                      {attr.label}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color={attr.color} style={styles.colorLabelChevron} />
                  </View>
                );
              })()}
            </TouchableOpacity>
          ) : null}

          {/* ===== Unified Editor ===== */}
          <View style={styles.editorContainer}>
            {isEditMode ? (
              <AutocompleteInput
                style={styles.editorInput}
                multiline
                placeholder="点击此处开始编写..."
                placeholderTextColor="#C7C7CC"
                value={content}
                onChangeText={handleTextChange}
                textAlignVertical="top"
                onMentionStateChange={setMentionState}
                onSelectionStateChange={setContentSelection}
                methodsRef={methodsRef}
                scrollEnabled={false}
                autoFocus={true}
                inputAccessoryViewID={undefined}
              />
            ) : (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setIsEditMode(true)}
                style={styles.minHeight120}
              >
                <Markdown style={markdownStyles}>
                  {(content || '').replace(/@([^\s@]+)/g, '[@$1](#mention)')}
                </Markdown>
              </TouchableOpacity>
            )}
          </View>

          {/* Image Preview */}
          {Array.isArray(images) && images.length > 0 && (
            <ScrollView
              horizontal
              style={styles.imagePreview}
              showsHorizontalScrollIndicator={false}
            >
              {images.map((uri, index) => (
                <View key={index} style={styles.previewImageWrapper}>
                  {/* 点击打开全屏预览，长按删除 */}
                  <TouchableOpacity
                    onPress={() => setPreviewImage(uri)}
                    onLongPress={() => {
                      Alert.alert("删除图片", "确定要删除这张图片吗？", [
                        { text: "取消", style: "cancel" },
                        {
                          text: "删除",
                          style: "destructive",
                          onPress: () => removeImage(index),
                        },
                      ]);
                    }}
                    delayLongPress={500}
                  >
                    <Image
                      source={{ uri: uri }}
                      style={styles.previewImage}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}

          {/* 迭代历史时间线 */}
          {iterationLogs.length > 0 && (
            <View style={styles.iterationContainer}>
              <View style={styles.iterationHeader}>
                <Ionicons
                  name="time-outline"
                  size={16}
                  color={COLORS.secondaryText}
                />
                <Text style={styles.iterationHeaderText}>
                  迭代历史 ({iterationLogs.length})
                </Text>
              </View>
              {iterationLogs.map((log, index) => (
                <View key={log.id} style={styles.iterationCard}>
                  {/* 时间线连接线 */}
                  <View style={styles.timelineTrack}>
                    <View style={styles.timelineDot} />
                    {index < iterationLogs.length - 1 && (
                      <View style={styles.timelineLine} />
                    )}
                  </View>
                  {/* 卡片内容 - 点击查看详情 */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setSelectedIterationLog(log)}
                    style={styles.iterationContent}
                  >
                    <View style={styles.iterationMeta}>
                      <Text style={styles.iterationDate}>
                        {log.date ||
                          new Date(log.created_at).toISOString().split("T")[0]}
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
                    {/* 归档图片缩略图 */}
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
                          />
                        ))}
                      </ScrollView>
                    )}
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* 已种植标记 */}
          {plantedPlans.length > 0 && (
            <View style={styles.plantedContainer}>
              <Text style={styles.plantedHeader}>🌱 已种植为</Text>
              {plantedPlans.map((plan) => {
                const typeMap = { habit: '⚡ 行动', project: '📋 项目', goal: '🎯 目标' };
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

          {/* Backlinks Section */}
          {backlinks.length > 0 && (
            <View style={styles.backlinksContainer}>
              <Text style={styles.backlinksHeader}>
                被以下想法提及 ({backlinks.length})
              </Text>
              {backlinks.map((link) => (
                <TouchableOpacity
                  key={link.id}
                  style={styles.backlinkItem}
                  onPress={() =>
                    navigation.push("BioDetail", {
                      bioItem: link,
                      onSave: onSave,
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
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        {/* 底部工具栏 + 键盘上方工具栏 */}
        <View style={styles.bottomContainer}>
          {/* 建议列表 - 在键盘上方 */}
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
                          <Ionicons
                            name={config.icon}
                            size={14}
                            color={config.color}
                          />
                          <Text
                            style={[styles.groupTitle, { color: config.color }]}
                          >
                            {config.label}
                          </Text>
                        </View>
                        {items.map((item) => (
                          <TouchableOpacity
                            key={item.id}
                            style={styles.suggestionItem}
                            onPress={() => handleSelectSuggestion(item)}
                          >
                            <Text style={styles.suggestionText}>
                              {item.title}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    );
                  },
                )}

                {mentionState.suggestions?.length === 0 &&
                  mentionState.query?.length > 0 && (
                    <View style={styles.emptyHint}>
                      <Text style={styles.emptyText}>没有找到匹配的内容</Text>
                    </View>
                  )}
              </ScrollView>
            </View>
          )}

          {/* 键盘工具栏：新建想法/实体 或 跳转 */}
          {toolbarContent && (
            <View style={styles.keyboardToolbar}>
              {toolbarContent.type === "create" ? (
                <View style={styles.toolbarCreateRow}>
                  {/* 新建想法按钮 */}
                  <TouchableOpacity
                    style={[
                      styles.keyboardToolbarBtn,
                      { flex: 1, marginRight: 8 },
                    ]}
                    onPress={handleCreateNewThought}
                  >
                    <Ionicons name="add-circle" size={20} color="#FF9500" />
                    <Text
                      style={[styles.keyboardToolbarText, { color: "#FF9500" }]}
                      numberOfLines={1}
                    >
                      新建想法: "{toolbarContent.query}"
                    </Text>
                  </TouchableOpacity>
                  {/* 新建实体按钮 */}
                  <TouchableOpacity
                    style={[styles.keyboardToolbarBtn, { flex: 1 }]}
                    onPress={handleCreateNewEntity}
                  >
                    <Ionicons name="add-circle" size={20} color="#5856D6" />
                    <Text
                      style={[styles.keyboardToolbarText, { color: "#5856D6" }]}
                      numberOfLines={1}
                    >
                      新建实体: "{toolbarContent.query}"
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : toolbarContent.type === "jump" ? (
                <TouchableOpacity
                  style={styles.keyboardToolbarBtn}
                  onPress={() => handleJumpToEntity(toolbarContent.query)}
                >
                  <Ionicons
                    name="arrow-forward-circle"
                    size={22}
                    color="#34C759"
                  />
                  <Text
                    style={[styles.keyboardToolbarText, { color: "#34C759" }]}
                  >
                    跳转到: "{toolbarContent.query}"
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}



          {/* Markdown 工具栏 — 键盘可见时显示在底部工具栏上方 */}
          {keyboardVisible && (
            <MarkdownToolbar
              value={content}
              selection={contentSelection}
              onChangeText={handleTextChange}
              onSelectionUpdate={(newSel) => {
                setContentSelection(newSel);
                if (methodsRef.current?.setSelection) {
                  methodsRef.current.setSelection(newSel);
                }
                if (methodsRef.current?.focus) {
                  methodsRef.current.focus();
                }
              }}
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={canUndo}
              canRedo={canRedo}
            />
          )}

          {/* 底部普通工具栏 */}
          <View style={styles.toolbar}>
            <TouchableOpacity onPress={pickImages} style={styles.toolBtn}>
              <Ionicons
                name="image-outline"
                size={24}
                color={COLORS.primaryText}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleChangeDate}
              style={styles.dateToolBtn}
            >
              <Ionicons
                name="calendar-outline"
                size={20}
                color={COLORS.primaryText}
              />
              <Text style={styles.dateText}>
                {date === new Date().toISOString().split("T")[0]
                  ? "今天"
                  : date}
              </Text>
            </TouchableOpacity>

            {/* 迭代按钮 - 仅在编辑已有内容时显示 */}
            {bioItem?.id && (
              <TouchableOpacity onPress={handleIterate} style={styles.toolBtn}>
                <Ionicons name="layers-outline" size={22} color="#FF9500" />
              </TouchableOpacity>
            )}

            {/* 种植按钮 - 将想法种植为行动/项目/目标 */}
            {bioItem?.id && (
              <TouchableOpacity onPress={() => setShowPlantMenu(true)} style={styles.toolBtn}>
                <Ionicons name="leaf-outline" size={22} color="#4CAF50" />
              </TouchableOpacity>
            )}

            {/* 颜色标签按钮 */}
            <TouchableOpacity
              onPress={() => setShowColorPicker(true)}
              style={styles.toolBtn}
            >
              {thoughtColor ? (
                <View style={[styles.colorToolDot, { backgroundColor: getSoulAttribute(thoughtColor).color, shadowColor: getSoulAttribute(thoughtColor).color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.4, shadowRadius: 4 }]} />
              ) : (
                <Ionicons name="color-palette-outline" size={22} color={COLORS.primaryText} />
              )}
            </TouchableOpacity>

            {/* 关系图谱按钮 */}
            <TouchableOpacity
              onPress={handleOpenMiniGraph}
              style={styles.toolBtn}
            >
              <Ionicons
                name="git-network-outline"
                size={22}
                color={COLORS.accent}
              />
            </TouchableOpacity>



            <View style={styles.toolBarSpacer} />

            {bioItem && (
              <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
                <Ionicons name="trash-outline" size={22} color="#FF3B30" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>



      {/* 全屏图片预览 Modal */}
      <Modal
        visible={!!previewImage}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}
      >
        <View style={styles.imageModalContainer}>
          <TouchableOpacity
            style={styles.imageModalCloseArea}
            activeOpacity={1}
            onPress={() => setPreviewImage(null)}
          >
            <Image
              source={{ uri: previewImage }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.imageModalCloseBtn}
            onPress={() => setPreviewImage(null)}
          >
            <Ionicons name="close-circle" size={36} color="#FFF" />
          </TouchableOpacity>
        </View>
      </Modal>

      {/* Custom Calendar Modal */}
      <CustomCalendarModal
        visible={isCalendarVisible}
        onClose={() => setIsCalendarVisible(false)}
        selectedDate={date}
        onDateSelect={(day) => {
          setDate(day); // CustomCalendarModal returns date string directly as 'YYYY-MM-DD'
          setIsCalendarVisible(false);
        }}
        title="选择日期"
      />

      {/* 迷你图谱 Modal */}
      <Modal
        visible={isMiniGraphVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsMiniGraphVisible(false)}
      >
        <SafeAreaView style={styles.miniGraphContainer}>
          <View style={styles.miniGraphHeader}>
            <Text style={styles.miniGraphTitle}>关系图谱</Text>
            <TouchableOpacity onPress={() => setIsMiniGraphVisible(false)}>
              <Ionicons name="close" size={28} color={COLORS.primaryText} />
            </TouchableOpacity>
          </View>
          <View style={styles.flex1}>
            {miniGraphData.nodes.length > 0 ? (
              <GraphView
                nodes={miniGraphData.nodes}
                links={miniGraphData.links}
                onNodePress={(node) => {
                  // 点击节点时的操作（可选：跳转到该节点）

                }}
              />
            ) : (
              <View style={styles.emptyGraphContainer}>
                <Ionicons name="git-network-outline" size={48} color="#CCC" />
                <Text style={styles.emptyGraphText}>暂无关联节点</Text>
                <Text style={styles.emptyGraphHint}>
                  使用 @ 关联其他想法或实体
                </Text>
              </View>
            )}
          </View>
        </SafeAreaView>
      </Modal>

      {/* 迭代详情 Modal */}
      <Modal
        visible={!!selectedIterationLog}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedIterationLog(null)}
      >
        <SafeAreaView style={styles.iterationDetailContainer}>
          {/* 头部 */}
          <View style={styles.iterationDetailHeader}>
            <TouchableOpacity onPress={() => setSelectedIterationLog(null)}>
              <Ionicons
                name="chevron-back"
                size={28}
                color={COLORS.primaryText}
              />
            </TouchableOpacity>
            <View style={styles.iterationDetailBadge}>
              <Text style={styles.iterationDetailBadgeText}>
                {selectedIterationLog?.date || ""}
              </Text>
            </View>
            <TouchableOpacity onPress={handleDeleteLog}>
              <Ionicons name="trash-outline" size={24} color="#FF3B30" />
            </TouchableOpacity>
          </View>

          {/* 内容区域 */}
          <ScrollView
            style={styles.iterationDetailScroll}
            showsVerticalScrollIndicator={false}
          >
            {/* 标题 */}
            {selectedIterationLog?.title ? (
              <Text style={styles.iterationDetailTitle}>
                {selectedIterationLog.title}
              </Text>
            ) : null}

            {/* 正文 */}
            {selectedIterationLog?.content ? (
              <Text style={styles.iterationDetailText}>
                {selectedIterationLog.content}
              </Text>
            ) : (
              <Text style={styles.iterationDetailEmpty}>
                （此版本无文字内容）
              </Text>
            )}

            {/* 图片 */}
            {Array.isArray(selectedIterationLog?.images) &&
              selectedIterationLog.images.length > 0 && (
                <View style={styles.iterationDetailImages}>
                  {selectedIterationLog.images.map((uri, imgIdx) => (
                    <TouchableOpacity
                      key={imgIdx}
                      onPress={() => setPreviewImage(uri)}
                      style={styles.iterationDetailImageWrap}
                    >
                      <Image
                        source={{ uri }}
                        style={styles.iterationDetailImage}
                        resizeMode="cover"
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

            <View style={styles.heightSpacer40} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* 颜色标签选择器 Modal */}
      <Modal
        visible={showColorPicker}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowColorPicker(false)}
      >
        <TouchableOpacity
          style={styles.cpOverlay}
          activeOpacity={1}
          onPress={() => setShowColorPicker(false)}
        >
          <View style={styles.cpSheet}>
            <Text style={styles.cpTitle}>🎨 选择颜色标签</Text>

            {/* 预设 + 用户自定义标签 */}
            <Text style={styles.cpSectionLabel}>标签（长按删除自定义标签）</Text>
            <View style={styles.cpTagGrid}>
              {Object.entries(SOUL_COLORS).map(([key, val]) => (
                <TouchableOpacity
                  key={key}
                  onPress={() => { setThoughtColor(key); setShowColorPicker(false); }}
                  style={[styles.cpTag, {
                    backgroundColor: thoughtColor === key ? val.color + '20' : '#F5F5F5',
                    borderWidth: thoughtColor === key ? 1.5 : 0,
                    borderColor: val.color,
                  }]}
                >
                  <View style={[styles.cpTagDot, { backgroundColor: val.color }]} />
                  <Text style={styles.cpTagText}>{val.label}</Text>
                </TouchableOpacity>
              ))}
              {userLabels.map(ul => {
                const ulKey = `custom|${ul.color}|${ul.label}`;
                return (
                  <TouchableOpacity
                    key={ul.key}
                    onPress={() => { setThoughtColor(ulKey); setShowColorPicker(false); }}
                    onLongPress={() => {
                      Alert.alert('删除标签', `确定删除「${ul.label}」？`, [
                        { text: '取消', style: 'cancel' },
                        {
                          text: '删除', style: 'destructive', onPress: async () => {
                            await deleteColorLabel(ul.key);
                            loadUserLabels();
                          }
                        },
                      ]);
                    }}
                    style={[styles.cpTag, {
                      backgroundColor: thoughtColor === ulKey ? ul.color + '20' : '#F5F5F5',
                      borderWidth: thoughtColor === ulKey ? 1.5 : 0,
                      borderColor: ul.color,
                    }]}
                  >
                    <View style={[styles.cpTagDot, { backgroundColor: ul.color }]} />
                    <Text style={styles.cpTagText}>{ul.label}</Text>
                  </TouchableOpacity>
                );
              })}
              {/* + 添加 按钮 */}
              <TouchableOpacity
                onPress={() => { setShowAddSection(!showAddSection); setCustomColorInput(''); }}
                style={styles.cpAddBtn}
              >
                <Ionicons name="add" size={16} color="#999" />
                <Text style={styles.cpAddText}>添加</Text>
              </TouchableOpacity>
            </View>

            {showAddSection && (
              <View>
                <View style={styles.cpPaletteGrid}>
                  {CUSTOM_PALETTE_OPTIONS.map((c) => (
                    <TouchableOpacity
                      key={c}
                      onPress={() => { setCustomColorInput(c); setCustomLabelInput(''); }}
                      style={[styles.cpPaletteSwatch, {
                        backgroundColor: c,
                        borderWidth: customColorInput === c ? 3 : 0, borderColor: '#1C1C1E',
                      }]}
                    />
                  ))}
                </View>

                {customColorInput ? (
                  <View style={styles.cpCustomRow}>
                    <View style={[styles.cpCustomDot, { backgroundColor: customColorInput }]} />
                    <TextInput
                      style={styles.cpCustomInput}
                      placeholder="输入标签名称…"
                      placeholderTextColor="#C7C7CC"
                      value={customLabelInput}
                      onChangeText={setCustomLabelInput}
                      returnKeyType="done"
                      onSubmitEditing={async () => {
                        if (customLabelInput.trim()) {
                          const labelName = customLabelInput.trim();
                          const key = `ul_${Date.now()}`;
                          await addColorLabel(key, customColorInput, labelName);
                          await loadUserLabels();
                          setThoughtColor(`custom|${customColorInput}|${labelName}`);
                          setShowColorPicker(false);
                          setCustomColorInput(''); setCustomLabelInput('');
                        }
                      }}
                    />
                    <TouchableOpacity
                      onPress={() => {
                        if (customLabelInput.trim()) {
                          const labelName = customLabelInput.trim();
                          const key = `ul_${Date.now()}`;
                          addColorLabel(key, customColorInput, labelName).then(async () => {
                            await loadUserLabels();
                            setThoughtColor(`custom|${customColorInput}|${labelName}`);
                            setShowColorPicker(false);
                            setCustomColorInput(''); setCustomLabelInput('');
                          });
                        }
                      }}
                      style={[styles.cpCustomSaveBtn, { backgroundColor: customColorInput }]}
                    >
                      <Text style={styles.cpCustomSaveText}>添加</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            )}

            {/* 清除颜色 */}
            {thoughtColor && (
              <TouchableOpacity
                onPress={() => { setThoughtColor(null); setShowColorPicker(false); }}
                style={styles.cpClearBtn}
              >
                <Text style={styles.cpClearText}>清除颜色标签</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={() => setShowColorPicker(false)}
              style={styles.cpCancelBtn}
            >
              <Text style={styles.cpCancelText}>取消</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 种植菜单 Modal */}
      <Modal
        visible={showPlantMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPlantMenu(false)}
      >
        <TouchableOpacity
          style={styles.cpOverlay}
          activeOpacity={1}
          onPress={() => setShowPlantMenu(false)}
        >
          <View style={styles.cpSheet}>
            <Text style={styles.pmTitle}>🌱 种植为...</Text>
            <TouchableOpacity
              style={styles.pmRow}
              onPress={() => plantAs('habit')}
            >
              <Ionicons name="flash-outline" size={22} color="#FF9800" />
              <Text style={styles.pmLabel}>⚡ 行动</Text>
              <Text style={styles.pmHint}>每日可打卡的习惯</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.pmRow}
              onPress={() => plantAs('project')}
            >
              <Ionicons name="briefcase-outline" size={22} color="#2196F3" />
              <Text style={styles.pmLabel}>📋 项目</Text>
              <Text style={styles.pmHint}>有明确目标的任务</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.pmRowLast}
              onPress={() => plantAs('goal')}
            >
              <Ionicons name="flag-outline" size={22} color="#9C27B0" />
              <Text style={styles.pmLabel}>🎯 目标</Text>
              <Text style={styles.pmHint}>长期愿景</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.pmCancelBtn}
              onPress={() => setShowPlantMenu(false)}
            >
              <Text style={styles.pmCancelText}>取消</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

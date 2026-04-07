import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View, Text, TextInput, StyleSheet,
  ScrollView, Alert, Dimensions, Keyboard,
  KeyboardAvoidingView, Platform, Modal, InputAccessoryView, Animated,
} from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import { Image } from 'expo-image';
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import Markdown from "react-native-markdown-display";
import AutocompleteInput, { TYPE_CONFIG } from "@engines/thought-template/AutocompleteInput";
import LiveMarkdownEditor from "@engines/thought-template/LiveMarkdownEditor";
import MarkdownToolbar from "@engines/thought-template/MarkdownToolbar";
import { getSoulAttribute } from "@shared/theme/constants";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import GraphView from "@shared/components/charts/GraphView";
import styles, { COLORS, markdownStyles } from "./BioDetailScreen.styles";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import useBioEditor from "@engines/thought-template/useBioEditor";

const { width } = Dimensions.get("window");

export default function BioDetailScreen({ route, navigation }) {
  const {
    bioItem, onSave, onDelete, linkedEntity,
    defaultTitle, defaultContent, defaultParentId,
  } = route.params || {};

  const ac = useAdaptiveColors();
  const isDark = ac.isDark;

  const {
    // State
    date, setDate, title, setTitle, content, setContent,
    images, setImages, backlinks, iterationLogs,
    plantedPlans, showPlantMenu, setShowPlantMenu,
    thoughtColor, setThoughtColor,
    showColorPicker, setShowColorPicker,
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
    pickImages, pickInlineImage, removeImage, handleDelete,
    handleChangeDate, handleJumpToEntity,
    handleCreateNewThought, handleCreateNewEntity,
    handleSelectSuggestion, handleOpenMiniGraph,
  } = useBioEditor({
    bioItem, onSave, onDelete, linkedEntity,
    defaultTitle, defaultContent, defaultParentId, navigation,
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

  // ── 检测是否全屏：formSheet 在部分 detent 时 top inset = 0（sheet 未贴状态栏）
  // 拉到全屏时 top inset 变为实际安全区高度（44~59px），是最可靠的原生信号
  // ── 检测是否拉到了最大全屏（利用 onLayout 高度变化，比 SafeArea insets 更稳健）
  const [isFullScreen, setIsFullScreen] = useState(false);
  const { height: screenHeight } = Dimensions.get("window");

  const handleRootLayout = useCallback((e) => {
    const { height } = e.nativeEvent.layout;
    // 如果页面高度大于屏幕高度的 85%，说明拉到了 1.0 detent（全屏），
    // 如果是 0.75 初始状态，高度只有 ~75%
    setIsFullScreen(height > screenHeight * 0.85);
  }, [screenHeight]);

  // ── 滑动 vs 点击隔离（Markdown 预览区域） ──
  const tapTrackRef = useRef(null);

  // 胶囊条渐入渐出动画
  const toolbarOpacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(toolbarOpacity, {
      toValue: isFullScreen ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [isFullScreen]);

  return (
    <SafeAreaView style={styles.container} onLayout={handleRootLayout}>
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        {/* 内联 Navigation Header — 日记半屏模式下系统抓手已足够，隐藏 header */}
        {!isFullScreen && (
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16, paddingVertical: 10,
            overflow: 'visible',
          }}>
            <Bounceable onPress={() => navigation.goBack()} style={{ padding: 8 }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="arrow-back" size={24} color="#1C1C1E" />
            </Bounceable>
            <Text style={{ fontSize: 17, fontWeight: '600', color: '#1C1C1E' }}>编辑想法</Text>
            {/* 右侧占位以居中标题 */}
            <View style={{ width: 40 }} />
          </View>
        )}

        {/* ── 主体：ScrollView + 浮动毛玻璃条 ── */}
        <View style={styles.flex1}>
          <ScrollView
            style={styles.scrollContainer}
            contentContainerStyle={isFullScreen ? styles.scrollPadBottomBar : styles.scrollPadBottom}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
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
              <Bounceable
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
            </Bounceable>
          ) : null}

          {/* ===== Unified Editor ===== */}
          <View style={styles.editorContainer}>
            {isEditMode ? (
              /* Obsidian 风格：始终使用 LiveMarkdownEditor，![](uri) 实时渲染为图片 */
              <LiveMarkdownEditor
                style={styles.editorInput}
                value={content}
                onChangeText={handleTextChange}
                onMentionStateChange={setMentionState}
                onSelectionStateChange={setContentSelection}
                methodsRef={methodsRef}
                onPreviewImage={setPreviewImage}
                placeholder="点击此处开始编写..."
                placeholderTextColor="#C7C7CC"
                autoFocus={true}
              />
            ) : (
              <ScrollView
                scrollEnabled={false}
              >
                {/* 滑动 vs 点击隔离：追踪手指移动距离，只有真正的点击（移动＜5px）才进入编辑 */}
                <View
                  onStartShouldSetResponder={() => true}
                  onResponderGrant={(e) => {
                    tapTrackRef.current = {
                      x: e.nativeEvent.pageX,
                      y: e.nativeEvent.pageY,
                      isTap: true,
                    };
                  }}
                  onResponderMove={(e) => {
                    if (!tapTrackRef.current) return;
                    const dx = Math.abs(e.nativeEvent.pageX - tapTrackRef.current.x);
                    const dy = Math.abs(e.nativeEvent.pageY - tapTrackRef.current.y);
                    if (dx > 5 || dy > 5) {
                      tapTrackRef.current.isTap = false;
                    }
                  }}
                  onResponderRelease={() => {
                    if (tapTrackRef.current?.isTap) {
                      setIsEditMode(true);
                    }
                    tapTrackRef.current = null;
                  }}
                  style={styles.minHeight120}
                >
                <Markdown
                  style={markdownStyles}
                  rules={{
                    image: (node, children, parent, mdStyles) => {
                      const src = node.attributes?.src;
                      if (!src) return null;
                      return (
                        <Bounceable
                          key={node.key}
                          onPress={() => setPreviewImage(src)}
                         
                        >
                          <Image
                            source={src}
                            style={{
                              width: width - 40,
                              height: 220,
                              borderRadius: 20,
                              marginVertical: 8,
                            }}
                            contentFit="cover"
                          />
                        </Bounceable>
                      );
                    },
                  }}
                >
                  {(content || '').replace(/@([^\s@]+)/g, '[@$1](#mention)')}
                </Markdown>
                </View>
              </ScrollView>
            )}
          </View>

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
                  <Bounceable
                   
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
                <Bounceable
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
                </Bounceable>
              ))}
            </View>
          )}
          </ScrollView>
        </View>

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
                          <Bounceable
                            key={item.id}
                            style={styles.suggestionItem}
                            onPress={() => handleSelectSuggestion(item)}
                          >
                            <Text style={styles.suggestionText}>
                              {item.title}
                            </Text>
                          </Bounceable>
                        ))}
                      </View>
                    );
                  },
                )}


              </ScrollView>
            </View>
          )}

          {/* 键盘工具栏：新建想法/实体 或 跳转 — 无颜色，统一行布局 */}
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
              onPickImage={pickInlineImage}
            />
          )}
        </View>
      </KeyboardAvoidingView>

      {/* ━━ 浮动毛玻璃胶囊条（全屏时渐入） ━━ */}
      <Animated.View
        pointerEvents={isFullScreen ? 'auto' : 'none'}
        style={{ opacity: toolbarOpacity, position: 'absolute', left: 14, right: 14, bottom: 24, zIndex: 100 }}
      >
        {/* 第3层：氛围光 */}
        <View style={{ borderRadius: 30, borderCurve: 'continuous',
          shadowColor: '#000000', shadowOffset: {width: 0, height: 0},
          shadowOpacity: 0.06 * 0.3, shadowRadius: 3 * 2.5 }}>
          {/* 第2层：弥散光 */}
          <View style={{ borderRadius: 30, borderCurve: 'continuous',
            shadowColor: '#000000', shadowOffset: {width: 0, height: 0},
            shadowOpacity: 0.06 * 0.4, shadowRadius: 3 * 1.2 }}>
            {/* 第1层：本影 */}
            <View style={{ borderRadius: 30, borderCurve: 'continuous',
              shadowColor: '#000000', shadowOffset: {width: 0, height: 0},
              shadowOpacity: 0.06, shadowRadius: 3, elevation: 8 }}>
              <View style={[styles.floatingBar, { 
                borderRadius: 30, borderCurve: 'continuous', overflow: 'hidden',
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(150,150,150,0.12)',
                borderBottomColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.04)'
              }]}>
                <BlurView
                  intensity={isDark ? 40 : 60}
                  tint={isDark ? "light" : "systemChromeMaterialLight"}
                  style={StyleSheet.absoluteFill}
                />
                <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.15)' }]} />
                <View
                  style={[StyleSheet.absoluteFill, {
                    borderRadius: 30, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth,
                    borderTopWidth: StyleSheet.hairlineWidth * 2,
                    borderTopColor: isDark ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.7)',
                    borderBottomColor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)',
                    borderLeftColor: 'transparent', borderRightColor: 'transparent',
                  }]}
                  pointerEvents="none"
                />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.floatingBarContent}
                  keyboardShouldPersistTaps="always"
                >
            <Bounceable onPress={handleChangeDate} style={styles.fbBtn}>
              <Ionicons name="calendar-outline" size={24} color={isDark ? "#FFFFFF" : "#1C1C1E"} />
            </Bounceable>

            {bioItem?.id && (
              <Bounceable onPress={handleIterate} style={styles.fbBtn}>
                <Ionicons name="layers-outline" size={24} color={isDark ? "#FFFFFF" : "#1C1C1E"} />
              </Bounceable>
            )}

            {bioItem?.id && (
              <Bounceable onPress={() => setShowPlantMenu(true)} style={styles.fbBtn}>
                <Ionicons name="leaf-outline" size={24} color={isDark ? "#FFFFFF" : "#1C1C1E"} />
              </Bounceable>
            )}

            <Bounceable onPress={() => setShowColorPicker(true)} style={styles.fbBtn}>
              {thoughtColor ? (
                <View style={[styles.fbDot, { backgroundColor: getSoulAttribute(thoughtColor).color }]} />
              ) : (
                <Ionicons name="color-palette-outline" size={24} color={isDark ? "#FFFFFF" : "#1C1C1E"} />
              )}
            </Bounceable>

            <Bounceable onPress={handleOpenMiniGraph} style={styles.fbBtn}>
              <Ionicons name="git-network-outline" size={24} color={isDark ? "#FFFFFF" : "#1C1C1E"} />
            </Bounceable>

            {bioItem && (
              <Bounceable onPress={handleDelete} style={styles.fbBtn}>
                <Ionicons name="trash-outline" size={24} color={isDark ? "#FFFFFF" : "#1C1C1E"} />
              </Bounceable>
            )}
          </ScrollView>
              </View>
            </View>
          </View>
        </View>
      </Animated.View>



      {/* 全屏图片预览 Modal */}
      <Modal
        visible={!!previewImage}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}
      >
        <View style={styles.imageModalContainer}>
          <Bounceable
            style={styles.imageModalCloseArea}
           
           
            onPress={() => setPreviewImage(null)}
          >
            <Image
              source={previewImage}
              style={styles.fullScreenImage}
              contentFit="contain"
            />
          </Bounceable>
          <Bounceable
            style={styles.imageModalCloseBtn}
            onPress={() => setPreviewImage(null)}
          >
            <Ionicons name="close-circle" size={36} color="#FFF" />
          </Bounceable>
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
            <Bounceable onPress={() => setIsMiniGraphVisible(false)}>
              <Ionicons name="close" size={28} color={COLORS.primaryText} />
            </Bounceable>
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
            <Bounceable onPress={() => setSelectedIterationLog(null)}>
              <Ionicons
                name="chevron-back"
                size={28}
                color={COLORS.primaryText}
              />
            </Bounceable>
            <View style={styles.iterationDetailBadge}>
              <Text style={styles.iterationDetailBadgeText}>
                {selectedIterationLog?.date || ""}
              </Text>
            </View>
            <Bounceable onPress={handleDeleteLog}>
              <Ionicons name="trash-outline" size={24} color="#FF3B30" />
            </Bounceable>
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
                    <Bounceable
                      key={imgIdx}
                      onPress={() => setPreviewImage(uri)}
                      style={styles.iterationDetailImageWrap}
                    >
                      <Image
                        source={uri}
                        style={styles.iterationDetailImage}
                        contentFit="cover"
                      />
                    </Bounceable>
                  ))}
                </View>
              )}

            <View style={styles.heightSpacer40} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* 颜色标签选择器 */}
      <ColorLabelPicker
        visible={showColorPicker}
        onClose={() => setShowColorPicker(false)}
        currentColorType={thoughtColor}
        isCreateMode={true}
        showClear={true}
        onSelect={(newType) => setThoughtColor(newType)}
        onClear={() => setThoughtColor(null)}
      />

      {/* 种植菜单 Modal */}
      <Modal
        visible={showPlantMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPlantMenu(false)}
      >
        <Bounceable
          style={styles.cpOverlay}
         
          onPress={() => setShowPlantMenu(false)}
        >
          <View style={styles.cpSheet}>
            <Text style={styles.pmTitle}>🌱 种植为...</Text>
            <Bounceable
              style={styles.pmRow}
              onPress={() => plantAs('habit')}
            >
              <Ionicons name="flash-outline" size={22} color="#FF9800" />
              <Text style={styles.pmLabel}>⚡ 行动</Text>
              <Text style={styles.pmHint}>每日可打卡的习惯</Text>
            </Bounceable>
            <Bounceable
              style={styles.pmRow}
              onPress={() => plantAs('project')}
            >
              <Ionicons name="briefcase-outline" size={22} color="#2196F3" />
              <Text style={styles.pmLabel}>📋 项目</Text>
              <Text style={styles.pmHint}>有明确目标的任务</Text>
            </Bounceable>
            <Bounceable
              style={styles.pmRowLast}
              onPress={() => plantAs('goal')}
            >
              <Ionicons name="flag-outline" size={22} color="#9C27B0" />
              <Text style={styles.pmLabel}>🎯 目标</Text>
              <Text style={styles.pmHint}>长期愿景</Text>
            </Bounceable>
            <Bounceable
              style={styles.pmCancelBtn}
              onPress={() => setShowPlantMenu(false)}
            >
              <Text style={styles.pmCancelText}>取消</Text>
            </Bounceable>
          </View>
        </Bounceable>
      </Modal>
    </SafeAreaView>
  );
}

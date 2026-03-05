import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import Markdown from "react-native-markdown-display";
import AutocompleteInput, { TYPE_CONFIG } from "@shared/components/ui/AutocompleteInput";
import MarkdownToolbar from "@shared/components/ui/MarkdownToolbar";
import {
  getBacklinks,
  getOrCreateNode,
  searchNodes,
  getNodeWithConnections,
  addThoughtLog,
  getThoughtLogs,
  deleteThoughtLog,
  insertPlan,
  createLink,
  getLinkedPlansForThought,
  getCustomColorLabels,
  addColorLabel,
  deleteColorLabel,
} from "@shared/database";
import { SOUL_COLORS, CUSTOM_PALETTE_OPTIONS, getSoulAttribute } from "@shared/theme/constants";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import GraphView from "@shared/components/charts/GraphView";
import styles, { COLORS, markdownStyles } from "./BioDetailScreen.styles";

const { width } = Dimensions.get("window");


export default function BioDetailScreen({ route, navigation }) {
  const {
    bioItem,
    onSave,
    onDelete,
    linkedEntity,
    defaultTitle,
    defaultContent,
  } = route.params || {};

  // 状态 - 支持默认值（用于阶段想法）
  const [date, setDate] = useState(
    bioItem?.date || new Date().toISOString().split("T")[0],
  );
  const [title, setTitle] = useState(bioItem?.title || defaultTitle || "");
  const [content, setContent] = useState(
    bioItem?.content || defaultContent || "",
  );
  const [images, setImages] = useState(() => {
    let imgs = bioItem?.images;
    if (typeof imgs === "string") {
      try {
        imgs = JSON.parse(imgs);
      } catch (e) {
        imgs = [];
      }
    }
    if (!Array.isArray(imgs)) {
      imgs = bioItem?.image ? [bioItem.image] : [];
    }
    return imgs;
  });
  const [backlinks, setBacklinks] = useState([]);
  // 迭代历史记录
  const [iterationLogs, setIterationLogs] = useState([]);
  // 种植相关状态
  const [plantedPlans, setPlantedPlans] = useState([]);
  const [showPlantMenu, setShowPlantMenu] = useState(false);

  // 颜色标签状态
  const [thoughtColor, setThoughtColor] = useState(bioItem?.color || null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [customColorInput, setCustomColorInput] = useState('');
  const [customLabelInput, setCustomLabelInput] = useState('');
  const [userLabels, setUserLabels] = useState([]);
  const [showAddSection, setShowAddSection] = useState(false);

  const loadUserLabels = async () => {
    const rows = await getCustomColorLabels();
    setUserLabels(rows || []);
  };
  useEffect(() => { loadUserLabels(); }, []);

  // 是否为阶段想法（标题只读）
  const isStageThought = !!linkedEntity && linkedEntity.type === "stage";

  // @提及状态
  const [mentionState, setMentionState] = useState(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  // ========== 统一编辑器状态 ==========
  const [contentSelection, setContentSelection] = useState({
    start: 0,
    end: 0,
  });
  const [isEditMode, setIsEditMode] = useState(!content || !content.trim()); // 默认：如果没有内容就直接进入编辑模式
  const methodsRef = useRef(null);

  // 全局撤销/重做堆栈
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const isUndoRedoActionRef = useRef(false);

  // 图片预览状态
  const [previewImage, setPreviewImage] = useState(null);
  // 日历 Modal 状态
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  // 迷你图谱 Modal 状态
  const [isMiniGraphVisible, setIsMiniGraphVisible] = useState(false);
  const [miniGraphData, setMiniGraphData] = useState({ nodes: [], links: [] });
  // 迭代详情 Modal 状态
  const [selectedIterationLog, setSelectedIterationLog] = useState(null);

  // 监听键盘显示/隐藏
  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboardVisible(true),
    );
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
      setIsEditMode(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // 加载反向链接
  useEffect(() => {
    if (bioItem?.id) {
      getBacklinks(bioItem.id).then((links) => setBacklinks(links));
    }
  }, [bioItem?.id]);

  // 加载迭代历史
  useEffect(() => {
    if (bioItem?.id) {
      getThoughtLogs(bioItem.id).then((logs) => setIterationLogs(logs));
    }
  }, [bioItem?.id]);

  // 加载已种植的规划
  useEffect(() => {
    if (bioItem?.id) {
      getLinkedPlansForThought(bioItem.id).then((plans) => setPlantedPlans(plans || []));
    }
  }, [bioItem?.id]);

  // ========== 编辑器处理逻辑 ==========

  const handleTextChange = useCallback(
    (newText) => {
      if (!isUndoRedoActionRef.current) {
        undoStackRef.current.push(content);
        redoStackRef.current = [];
        if (undoStackRef.current.length > 200) undoStackRef.current.shift();
      }
      setContent(newText);
      isUndoRedoActionRef.current = false;
    },
    [content],
  );

  const handleUndo = useCallback(() => {
    if (undoStackRef.current.length > 0) {
      const prev = undoStackRef.current.pop();
      redoStackRef.current.push(content);
      isUndoRedoActionRef.current = true;
      setContent(prev);
    }
  }, [content]);

  const handleRedo = useCallback(() => {
    if (redoStackRef.current.length > 0) {
      const next = redoStackRef.current.pop();
      undoStackRef.current.push(content);
      isUndoRedoActionRef.current = true;
      setContent(next);
    }
  }, [content]);

  const handleIterate = async () => {
    if (!bioItem?.id) {
      Alert.alert("提示", "请先保存后再进行迭代");
      return;
    }
    // 直接使用 content 状态变量（getCurrentContent 不存在）
    if (!content.trim() && images.length === 0) {
      Alert.alert("提示", "当前没有内容可以迭代");
      return;
    }

    Alert.alert(
      "确认迭代",
      "当前内容将被归档为历史版本，编辑区会清空以便你撰写新版本。",
      [
        { text: "取消", style: "cancel" },
        {
          text: "迭代",
          onPress: async () => {
            const log = await addThoughtLog(
              bioItem.id,
              title,
              content,
              date,
              images,
            );
            if (log) {
              setIterationLogs((prev) => [log, ...prev]);
              setContent("");
              setImages([]);
            }
          },
        },
      ],
    );
  };

  // 种植想法为行动/项目/目标
  const plantAs = async (type) => {
    setShowPlantMenu(false);
    if (!bioItem?.id) {
      Alert.alert('提示', '请先保存想法后再种植');
      return;
    }
    try {
      // 创建新规划，标题和内容继承自想法
      const today = new Date().toISOString().split('T')[0];
      const newPlan = await insertPlan(
        type,    // 'habit' / 'project' / 'goal'
        title || '未命名想法',
        content,
        today,   // startDate
        null,    // endDate
      );
      if (!newPlan) {
        Alert.alert('失败', '创建规划失败');
        return;
      }
      // 建立想法 → 规划的链接
      await createLink(String(bioItem.id), 'thought', String(newPlan.id), 'plan');
      // 刷新已种植列表
      setPlantedPlans((prev) => [...prev, newPlan]);
      const typeNames = { habit: '行动', project: '项目', goal: '目标' };
      Alert.alert('🌱 种植成功', `已种植为${typeNames[type] || type}：${newPlan.title}`);
    } catch (e) {
      console.error('[plantAs] Error:', e);
      Alert.alert('失败', '种植失败，请重试');
    }
  };

  // 删除迭代记录
  const handleDeleteLog = () => {
    if (!selectedIterationLog) return;
    Alert.alert("删除历史版本", "确定要删除这条迭代记录吗？", [
      { text: "取消", style: "cancel" },
      {
        text: "删除",
        style: "destructive",
        onPress: async () => {
          const success = await deleteThoughtLog(selectedIterationLog.id);
          if (success) {
            setIterationLogs((prev) =>
              prev.filter((log) => log.id !== selectedIterationLog.id),
            );
            setSelectedIterationLog(null);
          } else {
            Alert.alert("删除失败", "请稍后重试");
          }
        },
      },
    ]);
  };

  // 发布保存
  const handlePublish = async () => {
    try {
      const finalContent = content;
      if (finalContent.trim() || images.length > 0 || title.trim()) {
        const newBioItem = {
          id: bioItem?.id || null,
          title: title,
          date: date,
          content: finalContent,
          images: images,
          image: images[0] || null,
          color: thoughtColor,
        };
        // 等待保存完成后再返回
        if (onSave) {
          await onSave(newBioItem);
        }
      }
      navigation.goBack();
    } catch (error) {
      console.error("[handlePublish] Error:", error);
      Alert.alert("保存失败", error.message || "请重试");
    }
  };

  const handleCancel = () => navigation.goBack();

  const pickImages = async () => {
    if (images.length >= 20) {
      Alert.alert("提示", "最多只能上传20张照片哦");
      return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 1,
      allowsMultipleSelection: true,
      selectionLimit: 20 - images.length,
    });
    if (!result.canceled) {
      const newUris = result.assets.map((asset) => asset.uri);
      setImages((prev) => [...prev, ...newUris]);
    }
  };

  const removeImage = (indexToRemove) => {
    setImages((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleDelete = () => {
    Alert.alert("删除回忆", "确定要删除这条记录吗？", [
      { text: "取消", style: "cancel" },
      {
        text: "删除",
        style: "destructive",
        onPress: () => {
          if (onDelete && bioItem) onDelete(bioItem.id);
          navigation.goBack();
        },
      },
    ]);
  };

  const handleChangeDate = () => {
    setIsCalendarVisible(true);
  };

  // 跳转到实体
  const handleJumpToEntity = async (entityTitle) => {
    const results = await searchNodes(entityTitle);
    const exactMatch = results.find((r) => r.title === entityTitle);

    if (exactMatch) {
      if (exactMatch.type === "thought") {
        navigation.push("BioDetail", {
          bioItem: { id: exactMatch.id, title: exactMatch.title },
          onSave: onSave,
        });
      } else if (exactMatch.type === "item") {
        navigation.navigate("AddItem", { itemId: exactMatch.id });
      } else if (exactMatch.type === "plan") {
        Alert.alert("跳转", `即将跳转到: ${entityTitle}`);
      }
    } else {
      Alert.alert("未找到", `没有找到名为"${entityTitle}"的内容`);
    }
  };

  // 创建新想法
  const handleCreateNewThought = async () => {
    if (!mentionState?.query) return;
    const newNode = await getOrCreateNode(mentionState.query, "thought");
    if (newNode && methodsRef.current) {
      methodsRef.current.selectNode(newNode);
    }
  };

  // 创建新实体
  const handleCreateNewEntity = async () => {
    if (!mentionState?.query) return;
    const newNode = await getOrCreateNode(mentionState.query, "item");
    if (newNode && methodsRef.current) {
      methodsRef.current.selectNode(newNode);
    }
  };

  // 选择已有实体
  const handleSelectSuggestion = (item) => {
    if (methodsRef.current) {
      methodsRef.current.selectNode(item);
    }
  };

  // 计算工具栏状态
  const getToolbarContent = () => {
    if (mentionState?.activeLink) {
      return { type: "jump", query: mentionState.activeLink };
    } else if (mentionState?.showSuggestions && mentionState?.query) {
      return { type: "create", query: mentionState.query };
    }
    return null;
  };

  const toolbarContent = getToolbarContent();

  // 打开迷你图谱
  const handleOpenMiniGraph = async () => {
    if (!bioItem?.id) {
      Alert.alert("提示", "请先保存想法后再查看关系图谱");
      return;
    }
    const graphData = await getNodeWithConnections(
      String(bioItem.id),
      "thought",
    );
    setMiniGraphData(graphData);
    setIsMiniGraphVisible(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleCancel}>
          <Text style={styles.headerCancel}>取消</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}></Text>
        <TouchableOpacity onPress={handlePublish}>
          <Text style={styles.headerPublish}>发布</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          style={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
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
              style={{
                flexDirection: 'row', alignItems: 'center',
                marginBottom: 12, paddingVertical: 6,
              }}
            >
              {(() => {
                const attr = getSoulAttribute(thoughtColor);
                return (
                  <View style={{
                    flexDirection: 'row', alignItems: 'center',
                    backgroundColor: attr.color + '18',
                    paddingHorizontal: 12, paddingVertical: 6,
                    borderRadius: 14, borderWidth: 1, borderColor: attr.color + '40',
                  }}>
                    <View style={{
                      width: 10, height: 10, borderRadius: 5,
                      backgroundColor: attr.color, marginRight: 6,
                    }} />
                    <Text style={{ fontSize: 13, color: attr.color, fontWeight: '500' }}>
                      {attr.label}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color={attr.color} style={{ marginLeft: 4 }} />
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
                scrollEnabled={false} // Let the outer ScrollView handle scrolling to ensure it resizes smoothly
                autoFocus={true}
              />
            ) : (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setIsEditMode(true)}
                style={{ minHeight: 120 }}
              >
                <Markdown style={markdownStyles}>{content}</Markdown>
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
            <View style={{ marginHorizontal: 16, marginTop: 16, padding: 12, backgroundColor: '#F0FFF4', borderRadius: 10 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#2E7D32', marginBottom: 8 }}>🌱 已种植为</Text>
              {plantedPlans.map((plan) => {
                const typeMap = { habit: '⚡ 行动', project: '📋 项目', goal: '🎯 目标' };
                return (
                  <View key={plan.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
                    <Text style={{ fontSize: 13, color: '#4A4A4A' }}>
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
                    style={{ marginRight: 8 }}
                  />
                  <View style={{ flex: 1 }}>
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
                style={{ maxHeight: 180 }}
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
                <View style={{ flexDirection: "row", flex: 1 }}>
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

          {/* Markdown toolbar */}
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
              canUndo={undoStackRef.current.length > 0}
              canRedo={redoStackRef.current.length > 0}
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
                <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: getSoulAttribute(thoughtColor).color, borderWidth: 2, borderColor: '#FFF', shadowColor: getSoulAttribute(thoughtColor).color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.4, shadowRadius: 4 }} />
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



            <View style={{ flex: 1 }} />

            {bioItem && (
              <TouchableOpacity onPress={handleDelete} style={{ padding: 8 }}>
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
          <View style={{ flex: 1 }}>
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

            <View style={{ height: 40 }} />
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
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}
          activeOpacity={1}
          onPress={() => setShowColorPicker(false)}
        >
          <View style={{ backgroundColor: '#FFF', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 34, paddingTop: 20, paddingHorizontal: 20 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: '#1C1C1E', marginBottom: 16, textAlign: 'center' }}>🎨 选择颜色标签</Text>

            {/* 预设 + 用户自定义标签 */}
            <Text style={{ fontSize: 13, color: '#999', marginBottom: 10 }}>标签（长按删除自定义标签）</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              {Object.entries(SOUL_COLORS).map(([key, val]) => (
                <TouchableOpacity
                  key={key}
                  onPress={() => { setThoughtColor(key); setShowColorPicker(false); }}
                  style={{
                    flexDirection: 'row', alignItems: 'center',
                    paddingHorizontal: 12, paddingVertical: 8,
                    borderRadius: 20,
                    backgroundColor: thoughtColor === key ? val.color + '20' : '#F5F5F5',
                    borderWidth: thoughtColor === key ? 1.5 : 0,
                    borderColor: val.color,
                  }}
                >
                  <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: val.color, marginRight: 6 }} />
                  <Text style={{ fontSize: 13, color: '#4A4A4A' }}>{val.label}</Text>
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
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      paddingHorizontal: 12, paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: thoughtColor === ulKey ? ul.color + '20' : '#F5F5F5',
                      borderWidth: thoughtColor === ulKey ? 1.5 : 0,
                      borderColor: ul.color,
                    }}
                  >
                    <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: ul.color, marginRight: 6 }} />
                    <Text style={{ fontSize: 13, color: '#4A4A4A' }}>{ul.label}</Text>
                  </TouchableOpacity>
                );
              })}
              {/* + 添加 按钮 */}
              <TouchableOpacity
                onPress={() => { setShowAddSection(!showAddSection); setCustomColorInput(''); }}
                style={{
                  flexDirection: 'row', alignItems: 'center',
                  paddingHorizontal: 12, paddingVertical: 8,
                  borderRadius: 20,
                  backgroundColor: '#F5F5F5',
                  borderWidth: 1, borderColor: '#E0E0E0', borderStyle: 'dashed',
                }}
              >
                <Ionicons name="add" size={16} color="#999" />
                <Text style={{ fontSize: 13, color: '#999', marginLeft: 2 }}>添加</Text>
              </TouchableOpacity>
            </View>

            {showAddSection && (
              <View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                  {CUSTOM_PALETTE_OPTIONS.map((c) => (
                    <TouchableOpacity
                      key={c}
                      onPress={() => { setCustomColorInput(c); setCustomLabelInput(''); }}
                      style={{
                        width: 32, height: 32, borderRadius: 16, backgroundColor: c,
                        borderWidth: customColorInput === c ? 3 : 0, borderColor: '#1C1C1E',
                      }}
                    />
                  ))}
                </View>

                {customColorInput ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: customColorInput, marginRight: 10 }} />
                    <TextInput
                      style={{ flex: 1, height: 40, borderRadius: 10, backgroundColor: '#F5F5F5', paddingHorizontal: 12, fontSize: 14, color: '#1C1C1E' }}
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
                      onPress={async () => {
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
                      style={{ marginLeft: 8, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: customColorInput, borderRadius: 8 }}
                    >
                      <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '600' }}>添加</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            )}

            {/* 清除颜色 */}
            {thoughtColor && (
              <TouchableOpacity
                onPress={() => { setThoughtColor(null); setShowColorPicker(false); }}
                style={{ paddingVertical: 12, alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 10, marginBottom: 8 }}
              >
                <Text style={{ fontSize: 15, color: '#FF3B30' }}>清除颜色标签</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={() => setShowColorPicker(false)}
              style={{ paddingVertical: 12, alignItems: 'center' }}
            >
              <Text style={{ fontSize: 15, color: '#999' }}>取消</Text>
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
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}
          activeOpacity={1}
          onPress={() => setShowPlantMenu(false)}
        >
          <View style={{ backgroundColor: '#FFF', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 34, paddingTop: 20, paddingHorizontal: 20 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: '#2E7D32', marginBottom: 16, textAlign: 'center' }}>🌱 种植为...</Text>
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#EEE' }}
              onPress={() => plantAs('habit')}
            >
              <Ionicons name="flash-outline" size={22} color="#FF9800" />
              <Text style={{ fontSize: 16, color: '#4A4A4A', marginLeft: 12 }}>⚡ 行动</Text>
              <Text style={{ fontSize: 13, color: '#999', marginLeft: 'auto' }}>每日可打卡的习惯</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#EEE' }}
              onPress={() => plantAs('project')}
            >
              <Ionicons name="briefcase-outline" size={22} color="#2196F3" />
              <Text style={{ fontSize: 16, color: '#4A4A4A', marginLeft: 12 }}>📋 项目</Text>
              <Text style={{ fontSize: 13, color: '#999', marginLeft: 'auto' }}>有明确目标的任务</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}
              onPress={() => plantAs('goal')}
            >
              <Ionicons name="flag-outline" size={22} color="#9C27B0" />
              <Text style={{ fontSize: 16, color: '#4A4A4A', marginLeft: 12 }}>🎯 目标</Text>
              <Text style={{ fontSize: 13, color: '#999', marginLeft: 'auto' }}>长期愿景</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{ marginTop: 12, paddingVertical: 12, alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 10 }}
              onPress={() => setShowPlantMenu(false)}
            >
              <Text style={{ fontSize: 16, color: '#999' }}>取消</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

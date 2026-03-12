import React, { useState, useEffect, useRef, useCallback } from "react";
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
  KeyboardAvoidingView,
  Platform,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import {
  getThoughtLogs,
  addThoughtLog,
  updateThoughtStatus,
  deleteThought,
  getThought,
  insertPlan,
  createLink,
  getLinkedPlansForThought,
} from "@shared/database";

const { width } = Dimensions.get("window");

// ==========================================
// 颜色常量
// ==========================================
const COLORS = {
  background: "#F5F7FA",
  card: "#FFFFFF",
  primaryText: "#1A1A1A",
  secondaryText: "#8E8E93",
  accent: "#007AFF",
  seed: "#81C784",
  sprouting: "#4DB6AC",
  mature: "#FFD54F",
  completed: "#90A4AE",
  inputBg: "#F2F2F7",
  plant: "#66BB6A", // 种植功能专用绿色
};

// ==========================================
// 想法阶段配置
// ==========================================
const STATUS_CONFIG = {
  seed: { label: "萌芽", icon: "leaf-outline", color: COLORS.seed },
  sprouting: {
    label: "探索",
    icon: "telescope-outline",
    color: COLORS.sprouting,
  },
  mature: { label: "成熟", icon: "flower-outline", color: COLORS.mature },
  completed: {
    label: "归档",
    icon: "checkmark-circle-outline",
    color: COLORS.completed,
  },
};

// 种植类型配置：想法可以种植为三种规划类型
const PLANT_TYPES = {
  habit: { label: "行动", icon: "flash-outline", color: "#FF9800" },
  project: { label: "项目", icon: "briefcase-outline", color: "#2196F3" },
  goal: { label: "目标", icon: "flag-outline", color: "#9C27B0" },
};

export default function ThoughtDetailScreen({ route, navigation }) {
  const { thoughtId, initialTitle } = route.params || {};

  const [thought, setThought] = useState(null);
  const [logs, setLogs] = useState([]);
  const [inputText, setInputText] = useState("");
  const [selectedImages, setSelectedImages] = useState([]);
  const [loading, setLoading] = useState(true);

  // 已种植的规划列表（行动/项目/目标）
  const [plantedPlans, setPlantedPlans] = useState([]);

  // Action Mode State（从日历页面传入的一次性行动创建模式）
  const { mode, initialTime, initialDate, onSave } = route.params || {};
  const [actionDuration, setActionDuration] = useState(30);
  const [actionStartTime, setActionStartTime] = useState(
    initialTime || "09:00",
  );

  useEffect(() => {
    if (initialTime) setActionStartTime(initialTime);
  }, [initialTime]);

  // ==========================================
  // 数据加载
  // ==========================================
  const loadData = useCallback(async () => {
    if (thoughtId) {
      const t = await getThought(thoughtId);
      const l = await getThoughtLogs(thoughtId);
      // 加载已种植的规划
      const linked = await getLinkedPlansForThought(thoughtId);
      setThought(t);
      setLogs(l);
      setPlantedPlans(linked);
    }
    setLoading(false);
  }, [thoughtId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ==========================================
  // 发送新记录（想法迭代 or 创建一次性行动）
  // ==========================================
  const handleSend = async () => {
    if (!inputText.trim() && selectedImages.length === 0) return;

    if (mode === "action") {
      // 创建一次性行动（从日历页面进入时的模式）
      try {
        const startDateStr =
          initialDate || new Date().toISOString().split("T")[0];
        const startDateTimeStr = `${startDateStr}T${actionStartTime}:00`;
        const startObj = new Date(startDateTimeStr);

        const endObj = new Date(startObj.getTime() + actionDuration * 60000);
        const endDateStr = endObj.toISOString().split("T")[0];
        const endTimeStr = endObj.toTimeString().slice(0, 5);

        await insertPlan(
          "habit",
          inputText,
          "",
          startDateStr,
          endDateStr,
          null,
          0,
          "pure",
          null,
          "one_time",
          null,
          actionStartTime,
          endTimeStr,
        );

        if (onSave) onSave();
        navigation.goBack();
      } catch (error) {
        console.error("Failed to create action:", error);
        Alert.alert("错误", "无法创建行动");
      }
      return;
    }

    // 默认模式：添加想法迭代日志
    await addThoughtLog(
      thoughtId,
      inputText,
      new Date().toISOString().split("T")[0],
      selectedImages,
    );
    setInputText("");
    setSelectedImages([]);
    loadData();
  };

  // ==========================================
  // 想法阶段切换
  // ==========================================
  const handleStatusChange = () => {
    const statuses = Object.keys(STATUS_CONFIG);

    Alert.alert(
      "切换阶段",
      "当前想法处于哪个阶段？",
      statuses
        .map((key) => ({
          text: STATUS_CONFIG[key].label,
          onPress: async () => {
            await updateThoughtStatus(thoughtId, key);
            loadData();
          },
          style: "default",
        }))
        .concat([{ text: "取消", style: "cancel" }]),
    );
  };

  // ==========================================
  // 🌱 种植功能：将想法转化为行动/项目/目标
  // ==========================================
  const handlePlant = () => {
    Alert.alert(
      "🌱 种植",
      "将这个想法种植为...",
      [
        {
          text: "⚡ 行动",
          onPress: () => plantAs("habit"),
        },
        {
          text: "📋 项目",
          onPress: () => plantAs("project"),
        },
        {
          text: "🎯 目标",
          onPress: () => plantAs("goal"),
        },
        { text: "取消", style: "cancel" },
      ],
    );
  };

  // 执行种植：创建规划 + 建立关联
  const plantAs = async (type) => {
    try {
      const today = new Date().toISOString().split("T")[0];

      // 1. 创建对应类型的规划（标题和内容复用想法）
      const newPlan = await insertPlan(
        type,                           // 种植类型
        thought.title,                  // 标题复用想法标题
        thought.content || "",          // 内容复用想法内容
        today,                          // 开始日期
        null,                           // 结束日期（用户后续再设）
        null,                           // parentId（用户后续再关联）
        0,                              // targetValue
        "pure",                         // colorType
        null,                           // unitTemplate
        type === "habit" ? "daily" : null, // 行动默认每日
        null,                           // freqValue
        null,                           // startTime
        null,                           // endTime
      );

      if (!newPlan?.id) {
        Alert.alert("错误", "创建失败");
        return;
      }

      // 2. 建立想法 → 规划的关联（种植关系）
      await createLink(thoughtId, "thought", newPlan.id, "plan");

      // 3. 刷新已种植列表
      await loadData();

      const typeLabel = PLANT_TYPES[type].label;
      Alert.alert("🌱 种植成功", `已种植为「${typeLabel}」：${thought.title}`);
    } catch (error) {
      console.error("Plant failed:", error);
      Alert.alert("错误", "种植失败");
    }
  };

  // ==========================================
  // 图片选择
  // ==========================================
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImages((prev) => [...prev, result.assets[0].uri]);
    }
  };

  const removeImage = (index) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
  };

  // ==========================================
  // 删除想法
  // ==========================================
  const handleDeleteThought = () => {
    Alert.alert("删除想法", "确定要删除这个想法及其所有记录吗？无法恢复。", [
      { text: "取消", style: "cancel" },
      {
        text: "删除",
        style: "destructive",
        onPress: async () => {
          await deleteThought(thoughtId);
          navigation.goBack();
        },
      },
    ]);
  };

  if (loading) return <View style={styles.container} />;

  const currentStatus = STATUS_CONFIG[thought?.status || "seed"];

  // ==========================================
  // 渲染：已种植标记区域
  // ==========================================
  const renderPlantedBadges = () => {
    if (plantedPlans.length === 0) return null;

    return (
      <View style={styles.plantedSection}>
        <Text style={styles.plantedLabel}>🌱 已种植</Text>
        <View style={styles.plantedBadges}>
          {plantedPlans.map((plan) => {
            const config = PLANT_TYPES[plan.type] || PLANT_TYPES.habit;
            return (
              <View
                key={plan.id}
                style={[
                  styles.plantedBadge,
                  { backgroundColor: config.color + "15" },
                ]}
              >
                <Ionicons
                  name={config.icon}
                  size={12}
                  color={config.color}
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={[styles.plantedBadgeText, { color: config.color }]}
                  numberOfLines={1}
                >
                  {config.label}·{plan.title}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 头部：标题 + 状态 + 删除 */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.primaryText} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>
            {thought?.title || initialTitle}
          </Text>
          <TouchableOpacity
            style={[
              styles.statusBadge,
              { backgroundColor: currentStatus.color + "20" },
            ]}
            onPress={handleStatusChange}
          >
            <Ionicons
              name={currentStatus.icon}
              size={12}
              color={currentStatus.color}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.statusText, { color: currentStatus.color }]}>
              {currentStatus.label}
            </Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={handleDeleteThought}>
          <Ionicons
            name="trash-outline"
            size={20}
            color={COLORS.secondaryText}
          />
        </TouchableOpacity>
      </View>

      {/* 已种植标记（如果有的话） */}
      {renderPlantedBadges()}

      {/* 迭代时间线 */}
      <FlatList
        data={logs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        initialNumToRender={10}
        maxToRenderPerBatch={5}
        windowSize={5}
        renderItem={({ item, index }) => (
          <View style={styles.logItem}>
            {/* 时间线连接器 */}
            <View style={styles.timelineLeft}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: index === 0 ? COLORS.accent : "#D1D1D6" },
                ]}
              />
              {index !== logs.length - 1 && <View style={styles.line} />}
            </View>

            <View style={styles.logContent}>
              <Text style={styles.logDate}>{item.date}</Text>
              {item.content ? (
                <Text style={styles.logText}>{item.content}</Text>
              ) : null}

              {item.images &&
                Array.isArray(item.images) &&
                item.images.length > 0 && (
                  <View style={styles.logImages}>
                    {item.images.map((uri, idx) => (
                      <Image
                        key={idx}
                        source={{ uri }}
                        style={styles.logImage}
                      />
                    ))}
                  </View>
                )}
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              种子已种下，开始记录它的生长吧...
            </Text>
          </View>
        }
      />

      {/* 底部输入区 */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        style={styles.inputWrapper}
      >
        {/* 一次性行动模式的设置区域 */}
        {mode === "action" && (
          <View style={styles.actionSettingsContainer}>
            <View style={styles.actionSettingItem}>
              <Ionicons
                name="time-outline"
                size={16}
                color={COLORS.secondaryText}
              />
              <Text style={styles.actionSettingLabel}>
                开始: {actionStartTime}
              </Text>
            </View>
            <View style={styles.actionSettingItem}>
              <Ionicons
                name="hourglass-outline"
                size={16}
                color={COLORS.secondaryText}
              />
              <Text style={styles.actionSettingLabel}>
                时长: {actionDuration}分钟
              </Text>
              <View style={{ flexDirection: "row", marginLeft: 8 }}>
                <TouchableOpacity
                  onPress={() =>
                    setActionDuration(Math.max(5, actionDuration - 5))
                  }
                  style={styles.durationBtn}
                >
                  <Text style={styles.durationBtnText}>-</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setActionDuration(actionDuration + 5)}
                  style={styles.durationBtn}
                >
                  <Text style={styles.durationBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
        {selectedImages.length > 0 && (
          <ScrollView horizontal style={styles.imagePreviewContainer}>
            {selectedImages.map((img, index) => (
              <View key={index} style={styles.previewImageWrapper}>
                <Image source={{ uri: img }} style={styles.previewImage} />
                <TouchableOpacity
                  style={styles.removeImageBtn}
                  onPress={() => removeImage(index)}
                >
                  <Ionicons name="close" size={12} color="#FFF" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}

        <View style={styles.inputContainer}>
          {/* 图片按钮 */}
          <TouchableOpacity style={styles.attachBtn} onPress={pickImage}>
            <Ionicons
              name="image-outline"
              size={24}
              color={COLORS.secondaryText}
            />
          </TouchableOpacity>

          {/* 🌱 种植按钮（仅在普通想法详情模式下显示，不在 action mode 显示） */}
          {mode !== "action" && thoughtId && (
            <TouchableOpacity style={styles.attachBtn} onPress={handlePlant}>
              <Ionicons name="leaf-outline" size={24} color={COLORS.plant} />
            </TouchableOpacity>
          )}

          <TextInput
            style={styles.input}
            placeholder={
              mode === "action" ? "输入行动名称..." : "记录新的想法..."
            }
            placeholderTextColor="#A0A0A0"
            value={inputText}
            onChangeText={setInputText}
            multiline
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              !inputText.trim() &&
              selectedImages.length === 0 &&
              styles.sendBtnDisabled,
            ]}
            onPress={handleSend}
          >
            <Ionicons name="arrow-up" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ==========================================
// 样式定义
// ==========================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5EA",
  },
  backBtn: {
    padding: 4,
    marginRight: 8,
  },
  headerTitleContainer: {
    flex: 1,
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: COLORS.primaryText,
    marginBottom: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "bold",
  },
  // 已种植区域样式
  plantedSection: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5EA",
  },
  plantedLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginRight: 8,
  },
  plantedBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    flex: 1,
    gap: 6,
  },
  plantedBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  plantedBadgeText: {
    fontSize: 11,
    fontWeight: "500",
    maxWidth: 120,
  },
  // 时间线样式
  listContent: {
    padding: 20,
    paddingBottom: 100,
  },
  logItem: {
    flexDirection: "row",
    marginBottom: 20,
  },
  timelineLeft: {
    alignItems: "center",
    width: 20,
    marginRight: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#D1D1D6",
    zIndex: 1,
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: "#E5E5EA",
    marginTop: -2,
    marginBottom: -20,
  },
  logContent: {
    flex: 1,
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  logDate: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginBottom: 6,
  },
  logText: {
    fontSize: 15,
    color: COLORS.primaryText,
    lineHeight: 22,
  },
  logImages: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  logImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: "#F0F0F0",
  },
  emptyContainer: {
    alignItems: "center",
    marginTop: 50,
  },
  emptyText: {
    color: COLORS.secondaryText,
    fontSize: 14,
    fontStyle: "italic",
  },
  // 底部输入区样式
  inputWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderTopWidth: 1,
    borderTopColor: "#E5E5EA",
  },
  inputContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "flex-end",
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.inputBg,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    fontSize: 16,
    maxHeight: 100,
    marginHorizontal: 10,
  },
  attachBtn: {
    padding: 6,
    marginBottom: 2,
  },
  sendBtn: {
    backgroundColor: COLORS.accent,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 1,
  },
  sendBtnDisabled: {
    backgroundColor: "#D1D1D6",
  },
  imagePreviewContainer: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  previewImageWrapper: {
    marginRight: 10,
    marginBottom: 5,
  },
  previewImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
  },
  removeImageBtn: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: "#FF3B30",
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  // 一次性行动模式样式
  actionSettingsContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 16,
  },
  actionSettingItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F2F2F7",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  actionSettingLabel: {
    fontSize: 13,
    color: COLORS.primaryText,
    marginLeft: 6,
  },
  durationBtn: {
    backgroundColor: "#FFF",
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 4,
    borderWidth: 1,
    borderColor: "#DDD",
  },
  durationBtnText: {
    fontSize: 12,
    color: "#666",
    lineHeight: 14,
  },
});

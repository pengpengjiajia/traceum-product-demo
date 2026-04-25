/**
 * ColorLabelPicker — 策展色板选择器
 *
 * 上层：预设模板浮卡（复用 DraggablePillRow 三层聚光灯 + BlurView 样式）
 * 下层（+添加展开）：三色系标签切换 + 10 色一行方块
 */
import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  Alert,
  ScrollView,
  StyleSheet,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SOUL_COLORS } from "@shared/theme/constants";
import {
  getCustomColorLabels,
  addColorLabel,
  deleteColorLabel,
  updatePlanColorType,
} from "@shared/database";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import Bounceable from "@shared/components/ui/Bounceable";
import { PILL, getFlatPillChrome } from "@shared/theme";

// ── 三色系色卡（各 10 色，全色相覆盖）──
const COLOR_SYSTEMS = [
  {
    label: "莫兰迪",
    desc: "灰调蒙尘",
    colors: [
      "#C48B9F",
      "#CC9B7A",
      "#C4A882",
      "#7BAF9E",
      "#6FA3A3",
      "#7E9BB7",
      "#9B8EC4",
      "#B8A9C9",
      "#A3B18A",
      "#8E9AAF",
    ],
  },
  {
    label: "大地",
    desc: "暖棕深沉",
    colors: [
      "#A0524A",
      "#B87333",
      "#C49A4C",
      "#6B7F4A",
      "#4A7A6F",
      "#4A6A82",
      "#6B5278",
      "#8B5E6B",
      "#8B7355",
      "#6B5D50",
    ],
  },
  {
    label: "柔光",
    desc: "轻盈柔焦",
    colors: [
      "#E8B4B8",
      "#E8C4A0",
      "#E8D8A0",
      "#A8D4B8",
      "#A0CCD0",
      "#A8C4E0",
      "#C4B4D8",
      "#D8B0C8",
      "#B8D0A8",
      "#C8CCD0",
    ],
  },
];

const CHIP_H = 36;

// ── 标签芯片（中性灰，无颜色）──
const SpotlightChip = ({ label, isSelected, isDark, onPress, onLongPress }) => {
  const chrome = getFlatPillChrome({
    isDark,
    state: isSelected ? "selected" : "inactive",
  });

  return (
    <Bounceable onPress={onPress} onLongPress={onLongPress}>
      <View
        style={[
          styles.chip,
          {
            backgroundColor: chrome.backgroundColor,
            borderColor: chrome.borderColor,
            borderTopColor: chrome.borderColor,
            borderBottomColor: chrome.borderBottomColor,
          },
        ]}
      >
        {isSelected && (
          <Ionicons
            name="checkmark"
            size={13}
            color={isDark ? "#F4F5F9" : "#3C3C43"}
            style={{ marginRight: 4 }}
          />
        )}
        <Text
          style={[
            styles.chipText,
            {
              color: isDark ? "#F4F5F9" : "#3C3C43",
              fontWeight: isSelected ? "600" : "500",
            },
          ]}
        >
          {label}
        </Text>
      </View>
    </Bounceable>
  );
};

const ColorLabelPicker = ({
  visible,
  onClose,
  currentColorType,
  currentLabel,
  planId,
  isCreateMode = false,
  showClear = false,
  mode = "colorLabel",
  onSelect,
  onClear,
}) => {
  const [userLabels, setUserLabels] = useState([]);
  const [showAddSection, setShowAddSection] = useState(false);
  const [activePalette, setActivePalette] = useState("莫兰迪");
  const [customColorInput, setCustomColorInput] = useState("");
  const [customLabelInput, setCustomLabelInput] = useState("");
  const scrollRef = useRef(null);
  const ac = useAdaptiveColors("schedule");
  const isThoughtTagMode = mode === "thoughtTag";

  const loadUserLabels = useCallback(async () => {
    try {
      const rows = await getCustomColorLabels();
      setUserLabels(rows || []);
    } catch (e) {
      console.error("[ColorLabelPicker] loadUserLabels failed:", e);
      Alert.alert("加载失败", "颜色标签加载失败，请稍后重试。");
    }
  }, []);

  useEffect(() => {
    loadUserLabels();
  }, [loadUserLabels]);

  const handleSelectPreset = async (key) => {
    try {
      if (!isCreateMode && planId) {
        await updatePlanColorType(planId, key);
      }
      onSelect?.(key, {
        key,
        color: SOUL_COLORS[key]?.color || null,
        label: SOUL_COLORS[key]?.label || key,
        source: "preset",
      });
      onClose();
    } catch (e) {
      console.error("[ColorLabelPicker] handleSelectPreset failed:", e);
      Alert.alert("保存失败", "颜色标签保存失败，请稍后重试。");
    }
  };

  const handleSelectCustom = async (ulKey) => {
    try {
      const labelRow = userLabels.find(
        (ul) => `custom|${ul.color}|${ul.label}` === ulKey,
      );
      if (!isCreateMode && planId) {
        await updatePlanColorType(planId, ulKey);
      }
      onSelect?.(ulKey, {
        key: labelRow?.key || ulKey,
        color: labelRow?.color || null,
        label: labelRow?.label || null,
        source: "custom",
      });
      onClose();
    } catch (e) {
      console.error("[ColorLabelPicker] handleSelectCustom failed:", e);
      Alert.alert("保存失败", "颜色标签保存失败，请稍后重试。");
    }
  };

  const handleAddCustom = async () => {
    if (!customLabelInput.trim() || !customColorInput) return;
    try {
      const labelName = customLabelInput.trim();
      const key = `ul_${Date.now()}`;
      await addColorLabel(key, customColorInput, labelName);
      await loadUserLabels();
      const val = `custom|${customColorInput}|${labelName}`;
      if (!isCreateMode && planId) {
        await updatePlanColorType(planId, val);
      }
      onSelect?.(val, {
        key,
        color: customColorInput,
        label: labelName,
        source: "custom",
      });
      setCustomColorInput("");
      setCustomLabelInput("");
      setShowAddSection(false);
      onClose();
    } catch (e) {
      console.error("[ColorLabelPicker] handleAddCustom failed:", e);
      Alert.alert("创建失败", "自定义颜色标签创建失败，请稍后重试。");
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      transparent={true}
    >
      {/* 半透明背景，点击收起 */}
      <Pressable style={styles.backdrop} onPress={onClose} />

      {/* 紧凑底部卡片 */}
      <View
        style={[styles.sheetCard, { backgroundColor: ac.isDark ? "#1C1C1E" : "#FFFFFF" }]}
      >
        {/* 拖杆 */}
        <View style={styles.handleBar} />
        {isThoughtTagMode ? (
          <Text style={[styles.sheetTitle, { color: ac.text1 }]}>选择想法标签</Text>
        ) : null}

        {/* 标签行 */}
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 8 }}
        >
          <View style={styles.chipWrap}>
            {!isThoughtTagMode
              ? Object.entries(SOUL_COLORS).map(([key, val]) => (
                  <SpotlightChip
                    key={key}
                    label={val.label}
                    isSelected={currentColorType === key}
                    isDark={ac.isDark}
                    onPress={() => handleSelectPreset(key)}
                  />
                ))
              : null}
            {userLabels.map((ul) => {
              const ulKey = `custom|${ul.color}|${ul.label}`;
              const isSelected = isThoughtTagMode
                ? currentLabel === ul.label && currentColorType === ul.color
                : currentColorType === ulKey;
              return (
                <SpotlightChip
                  key={ul.key}
                  label={ul.label}
                  isSelected={isSelected}
                  isDark={ac.isDark}
                  onPress={() => handleSelectCustom(ulKey)}
                  onLongPress={() => {
                    Alert.alert("删除标签", `确定删除「${ul.label}」？`, [
                      { text: "取消", style: "cancel" },
                      {
                        text: "删除",
                        style: "destructive",
                        onPress: async () => {
                          try {
                            await deleteColorLabel(ul.key);
                            await loadUserLabels();
                          } catch (e) {
                            console.error("[ColorLabelPicker] deleteColorLabel failed:", e);
                            Alert.alert("删除失败", "颜色标签删除失败，请稍后重试。");
                          }
                        },
                      },
                    ]);
                  }}
                />
              );
            })}
            {isThoughtTagMode && userLabels.length === 0 && !showAddSection ? (
              <Text style={[styles.emptyHint, { color: ac.text3 }]}>
                先添加一个标签，并为它选择颜色
              </Text>
            ) : null}
            {/* + 添加 */}
            <Pressable
              onPress={() => {
                setShowAddSection(!showAddSection);
                setCustomColorInput("");
                setCustomLabelInput("");
              }}
            >
              <View
                style={[
                  styles.chip,
                  {
                    borderStyle: "dashed",
                    borderColor: ac.isDark
                      ? "rgba(255,255,255,0.3)"
                      : "rgba(150,150,150,0.3)",
                    backgroundColor: ac.isDark
                      ? "rgba(255,255,255,0.05)"
                      : "rgba(0,0,0,0.02)",
                  },
                ]}
              >
                <Ionicons name="add" size={16} color={ac.text3} />
                <Text style={{ fontSize: 13, color: ac.text3, marginLeft: 2 }}>
                  {isThoughtTagMode ? "添加标签" : "添加"}
                </Text>
              </View>
            </Pressable>
          </View>

          {/* 添加自定义展开区 */}
          {showAddSection && (
            <View style={styles.addSection}>
              <View style={styles.paletteTabs}>
                {COLOR_SYSTEMS.map((sys) => {
                  const isActive = activePalette === sys.label;
                  const chrome = getFlatPillChrome({
                    isDark: ac.isDark,
                    state: isActive ? "selected" : "inactive",
                  });

                  return (
                    <Pressable
                      key={sys.label}
                      onPress={() => setActivePalette(sys.label)}
                      style={[
                        styles.paletteTab,
                        {
                          backgroundColor: chrome.backgroundColor,
                          borderColor: chrome.borderColor,
                          borderTopColor: chrome.borderColor,
                          borderBottomColor: chrome.borderBottomColor,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          color: isActive ? ac.text1 : ac.text3,
                          fontWeight: isActive ? "600" : "500",
                        }}
                      >
                        {sys.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.paletteRow}>
                {COLOR_SYSTEMS.find((s) => s.label === activePalette)?.colors.map(
                  (hex) => {
                    const isSel = customColorInput === hex;
                    return (
                      <Pressable
                        key={hex}
                        onPress={() => {
                          setCustomColorInput(hex);
                          setCustomLabelInput("");
                        }}
                        style={[
                          styles.paletteBlock,
                          { backgroundColor: hex },
                          isSel && {
                            borderWidth: 2.5,
                            borderColor: "#FFF",
                            shadowColor: hex,
                            shadowOpacity: 0.35,
                            shadowRadius: 10,
                            shadowOffset: { width: 0, height: 0 },
                          },
                        ]}
                      />
                    );
                  },
                )}
              </View>
              {customColorInput ? (
                <View style={styles.inputRow}>
                  <View
                    style={[styles.colorPreview, { backgroundColor: customColorInput }]}
                  />
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: ac.isDark ? "rgba(255,255,255,0.06)" : "#F4F5F9",
                        color: ac.text1,
                      },
                    ]}
                    placeholder="输入标签名称…"
                    placeholderTextColor={ac.isDark ? "#8E8E93" : "#C7C7CC"}
                    value={customLabelInput}
                    onChangeText={setCustomLabelInput}
                    returnKeyType="done"
                    onSubmitEditing={handleAddCustom}
                  />
                  <Pressable
                    onPress={handleAddCustom}
                    style={[styles.addBtn, { backgroundColor: customColorInput }]}
                  >
                    <Text style={{ color: "#FFF", fontSize: 15, fontWeight: "600" }}>
                      添加
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          )}

          {/* 清除标签 */}
          {showClear && currentColorType && (
            <Pressable
              onPress={() => {
                onClear?.();
                onClose();
              }}
              style={styles.clearBtn}
            >
              <Text style={styles.clearText}>清除标签</Text>
            </Pressable>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  // \u5e95\u90e8\u5c0f\u5361\u7247\u5e03\u5c40
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  sheetCard: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderCurve: "continuous",
    paddingHorizontal: 20,
    paddingBottom: 34, // \u5b89\u5168\u533a
    maxHeight: "60%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 20,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(60,60,67,0.25)",
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
    marginTop: -4,
    marginBottom: 16,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
    overflow: "visible",
  },
  chip: {
    height: CHIP_H,
    flexDirection: "row",
    paddingHorizontal: 18,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: CHIP_H / 2,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: PILL.inactiveBorderLight,
    borderBottomColor: PILL.inactiveBorderBottomLight,
  },
  chipText: { fontSize: 15 },
  emptyHint: {
    width: "100%",
    fontSize: 14,
    lineHeight: 20,
    paddingVertical: 4,
  },
  addSection: { marginBottom: 16 },
  paletteTabs: { flexDirection: "row", gap: 8, marginBottom: 12 },
  paletteTab: {
    height: PILL.height,
    paddingHorizontal: 12,
    borderRadius: PILL.radius,
    justifyContent: "center",
    borderWidth: 1,
    borderCurve: "continuous",
  },
  paletteRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 14 },
  paletteBlock: { width: 31, height: 31, borderRadius: 7 },
  inputRow: { flexDirection: "row", alignItems: "center" },
  colorPreview: { width: 24, height: 24, borderRadius: 12, marginRight: 10 },
  input: { flex: 1, height: 40, borderRadius: 8, paddingHorizontal: 12, fontSize: 15 },
  addBtn: { marginLeft: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  clearBtn: { alignItems: "center", paddingVertical: 12, marginTop: 8 },
  clearText: { fontSize: 15, color: "#FF3B30", fontWeight: "600" },
});

export default React.memo(ColorLabelPicker);

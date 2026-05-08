/**
 * ColorLabelPicker — 策展色板选择器
 *
 * 标签与色板分组统一复用 SelectionPill 的平面选择胶囊。
 * 选择器位于 BottomSheet 顶部，选中态必须保留 SelectionPill 的白色浮起阴影。
 * 下层（+添加展开）：三色系标签切换 + 10 色一行方块
 */
import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Alert,
  ScrollView,
  StyleSheet,
  Pressable,
} from "react-native";
import { SOUL_COLORS, getSoulAttribute } from "@shared/theme/constants";
import {
  getCustomColorLabels,
  addColorLabel,
  deleteColorLabel,
  updatePlanColorType,
} from "@shared/database";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import SelectionPill from "@shared/components/ui/SelectionPill";
import BottomSheet from "@shared/components/ui/BottomSheet";
import { useLanguage } from "@shared/i18n";
import { getSoulDisplayLabel } from "@shared/i18n/domainLabels";

// ── 三色系色卡（各 10 色，全色相覆盖）──
const COLOR_SYSTEMS = [
  {
    key: "morandi",
    labelKey: "planning.detail.paletteMorandi",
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
    key: "earth",
    labelKey: "planning.detail.paletteEarth",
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
    key: "softLight",
    labelKey: "planning.detail.paletteSoftLight",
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

const CHIP_EDGE_GUARD = 16;

const getCustomColorTypeValue = (row) => `custom|${row.color}|${row.label}`;

const isRegisteredCustomColorType = (value, rows) => {
  if (typeof value !== "string" || !value.startsWith("custom|")) {
    return true;
  }

  return rows.some((row) => getCustomColorTypeValue(row) === value);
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
  const [activePalette, setActivePalette] = useState("morandi");
  const [customColorInput, setCustomColorInput] = useState("");
  const [customLabelInput, setCustomLabelInput] = useState("");
  const [labelsLoaded, setLabelsLoaded] = useState(false);
  const scrollRef = useRef(null);
  const ac = useAdaptiveColors("schedule");
  const { t } = useLanguage();
  const isThoughtTagMode = mode === "thoughtTag";

  const loadUserLabels = useCallback(async () => {
    try {
      const rows = await getCustomColorLabels();
      setUserLabels(rows || []);
      setLabelsLoaded(true);
    } catch (e) {
      console.error("[ColorLabelPicker] loadUserLabels failed:", e);
      setLabelsLoaded(false);
      Alert.alert(
        t("common.loadingFailed", "加载失败"),
        t("planning.detail.colorLabelsLoadFailed", "颜色标签暂时无法读取，请稍后再试。"),
      );
    }
  }, [t]);

  useEffect(() => {
    loadUserLabels();
  }, [loadUserLabels]);

  useEffect(() => {
    if (
      !visible ||
      isThoughtTagMode ||
      !labelsLoaded ||
      isRegisteredCustomColorType(currentColorType, userLabels)
    ) {
      return;
    }

    let cancelled = false;
    const fallback = getSoulAttribute("pure");

    const clearOrphanCustomLabel = async () => {
      try {
        if (!isCreateMode && planId) {
          await updatePlanColorType(planId, "pure");
        }
        if (!cancelled) {
          onSelect?.("pure", {
            key: "pure",
            color: fallback.color,
            label: getSoulDisplayLabel("pure", fallback.label, t),
            source: "fallback",
          });
        }
      } catch (e) {
        console.error("[ColorLabelPicker] clearOrphanCustomLabel failed:", e);
      }
    };

    void clearOrphanCustomLabel();

    return () => {
      cancelled = true;
    };
  }, [
    currentColorType,
    isCreateMode,
    isThoughtTagMode,
    labelsLoaded,
    onSelect,
    planId,
    t,
    userLabels,
    visible,
  ]);

  const handleSelectPreset = async (key) => {
    try {
      if (!isCreateMode && planId) {
        await updatePlanColorType(planId, key);
      }
      onSelect?.(key, {
        key,
        color: SOUL_COLORS[key]?.color || null,
        label: getSoulDisplayLabel(key, SOUL_COLORS[key]?.label || key, t),
        source: "preset",
      });
      setShowAddSection(false);
      setCustomColorInput("");
      setCustomLabelInput("");
    } catch (e) {
      console.error("[ColorLabelPicker] handleSelectPreset failed:", e);
      Alert.alert(
        t("common.saveFailed", "保存失败"),
        t("planning.detail.colorLabelSaveFailed", "颜色标签保存失败，请稍后重试。"),
      );
    }
  };

  const handleSelectCustom = async (ulKey) => {
    try {
      const labelRow = userLabels.find(
        (ul) => getCustomColorTypeValue(ul) === ulKey,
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
      setShowAddSection(false);
      setCustomColorInput("");
      setCustomLabelInput("");
    } catch (e) {
      console.error("[ColorLabelPicker] handleSelectCustom failed:", e);
      Alert.alert(
        t("common.saveFailed", "保存失败"),
        t("planning.detail.colorLabelSaveFailed", "颜色标签保存失败，请稍后重试。"),
      );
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
    } catch (e) {
      console.error("[ColorLabelPicker] handleAddCustom failed:", e);
      Alert.alert(
        t("common.createFailed", "创建失败"),
        t("planning.detail.colorLabelCreateFailed", "自定义颜色标签创建失败，请稍后重试。"),
      );
    }
  };

  if (!visible) return null;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      height={0.48}
      showGrabber
      elevated={false}
      surfaceColor={ac.isDark ? "#1C1C1E" : "#FFFFFF"}
    >
      <View style={styles.sheetContent}>
        {isThoughtTagMode ? (
          <Text style={[styles.sheetTitle, { color: ac.text1 }]}>
            {t("planning.detail.selectThoughtTag", "选择想法标签")}
          </Text>
        ) : null}

        {/* 标签行 */}
        <ScrollView
          ref={scrollRef}
          style={styles.scrollFrame}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.chipWrap}>
            {!isThoughtTagMode
              ? Object.entries(SOUL_COLORS).map(([key, val]) => (
                  <SelectionPill
                    key={key}
                    label={getSoulDisplayLabel(key, val.label, t)}
                    selected={!showAddSection && currentColorType === key}
                    isDark={ac.isDark}
                    onPress={() => handleSelectPreset(key)}
                  />
                ))
              : null}
            {userLabels.map((ul) => {
              const ulKey = getCustomColorTypeValue(ul);
              const isSelected = isThoughtTagMode
                ? currentLabel === ul.label && currentColorType === ul.color
                : currentColorType === ulKey;
              return (
                <SelectionPill
                  key={ul.key}
                  label={ul.label}
                  selected={!showAddSection && isSelected}
                  isDark={ac.isDark}
                  onPress={() => handleSelectCustom(ulKey)}
                  onLongPress={() => {
                    Alert.alert(
                      t("warehouse.detail.deleteTag", "删除标签"),
                      t("warehouse.detail.deleteTagConfirm", "确定要删除标签\"{{tag}}\"吗？", {
                        tag: ul.label,
                      }),
                      [
                        { text: t("common.cancel", "取消"), style: "cancel" },
                        {
                          text: t("common.delete", "删除"),
                          style: "destructive",
                          onPress: async () => {
                            try {
                              await deleteColorLabel(ul.key);
                              await loadUserLabels();
                            } catch (e) {
                              console.error("[ColorLabelPicker] deleteColorLabel failed:", e);
                              Alert.alert(
                                t("common.deleteFailed", "删除失败"),
                                t("planning.detail.colorLabelDeleteFailed", "颜色标签删除失败，请稍后重试。"),
                              );
                            }
                          },
                        },
                      ],
                    );
                  }}
                />
              );
            })}
            {isThoughtTagMode && userLabels.length === 0 && !showAddSection ? (
              <Text style={[styles.emptyHint, { color: ac.text3 }]}>
                {t("planning.detail.addFirstTagHint", "先添加一个标签，并为它选择颜色")}
              </Text>
            ) : null}
            {/* + 添加 */}
            <SelectionPill
              label={isThoughtTagMode
                ? t("planning.detail.addTag", "添加标签")
                : t("common.add", "添加")}
              prefix="+"
              selected={showAddSection}
              isDark={ac.isDark}
              onPress={() => {
                setShowAddSection(!showAddSection);
                setCustomColorInput("");
                setCustomLabelInput("");
              }}
              surfaceStyle={!showAddSection ? styles.addPillSurface : null}
            />
          </View>

          {/* 添加自定义展开区 */}
          {showAddSection && (
            <View style={styles.addSection}>
              <View style={styles.paletteTabs}>
                {COLOR_SYSTEMS.map((sys) => {
                  const isActive = activePalette === sys.key;

                  return (
                    <SelectionPill
                      key={sys.key}
                      label={t(sys.labelKey, sys.label)}
                      selected={isActive}
                      isDark={ac.isDark}
                      onPress={() => setActivePalette(sys.key)}
                    />
                  );
                })}
              </View>
              <View style={styles.paletteRow}>
                {COLOR_SYSTEMS.find((s) => s.key === activePalette)?.colors.map(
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
                    value={customLabelInput}
                    placeholder={t("warehouse.detail.enterTagName", "请输入标签名称")}
                    placeholderTextColor={ac.text3}
                    onChangeText={setCustomLabelInput}
                    returnKeyType="done"
                    onSubmitEditing={handleAddCustom}
                  />
                  <Pressable
                    onPress={handleAddCustom}
                    style={[styles.addBtn, { backgroundColor: customColorInput }]}
                  >
                    <Text style={{ color: "#FFF", fontSize: 15, fontWeight: "600" }}>
                      {t("common.add", "添加")}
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
                setShowAddSection(false);
                setCustomColorInput("");
                setCustomLabelInput("");
              }}
              style={styles.clearBtn}
            >
              <Text style={styles.clearText}>
                {t("planning.detail.clearTag", "清除标签")}
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  sheetContent: {
    paddingHorizontal: 20,
  },
  scrollFrame: {
    marginHorizontal: -CHIP_EDGE_GUARD,
  },
  scrollContent: {
    paddingTop: CHIP_EDGE_GUARD,
    paddingHorizontal: CHIP_EDGE_GUARD,
    paddingBottom: 12 + CHIP_EDGE_GUARD,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 16,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
    overflow: "visible",
  },
  addPillSurface: {
    borderStyle: "dashed",
  },
  emptyHint: {
    width: "100%",
    fontSize: 14,
    lineHeight: 20,
    paddingVertical: 4,
  },
  addSection: { marginBottom: 16 },
  paletteTabs: { flexDirection: "row", gap: 8, marginBottom: 12 },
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

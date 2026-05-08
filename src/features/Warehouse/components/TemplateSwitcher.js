import React, { useRef } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { prompt } from "@shared/services/platformDialogs";
import { PILL, getFlatPillChrome } from "@shared/theme";
import { CUSTOM_DETAIL_MODE } from "../constants/detailTemplate";
import { ENTITY_DETAIL_SPACING } from "../screens/AddItemScreen.styles";
import { getWarehouseDetailLabel } from "../utils/displayLabels";

const COLORS = {
  secondaryText: "#8E8E93",
};

const PILL_H = PILL.height;
const CUSTOM_MODE_PILL = { id: CUSTOM_DETAIL_MODE, name: "自定义" };
const DATE_LABEL = "日期";
const PRICE_LABEL = "价格";
const HISTORICAL_DATE_LABEL = "历史日期";
const HISTORICAL_PRICE_LABEL = "历史价格";
const LEGACY_DATE_LABELS = new Set(["开始日期", "开始使用"]);
const LIFECYCLE_INFO_LABELS = new Set(["开始落灰", "告别日期"]);

const genPropertyId = () =>
  "prop_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);

const genFieldId = () =>
  "field_" + Date.now() + Math.random().toString(36).substring(2, 6);

const normalizeInfoLabel = (label, type) => {
  const trimmedLabel = typeof label === "string" ? label.trim() : "";
  if (type === "date" && LEGACY_DATE_LABELS.has(trimmedLabel)) {
    return DATE_LABEL;
  }
  return trimmedLabel;
};

const isLifecycleInfoField = (field) =>
  LIFECYCLE_INFO_LABELS.has(normalizeInfoLabel(field?.label, field?.type || "text"));

const getHistoricalTextLabel = (label, type) => {
  if (type === "date" && (label === DATE_LABEL || LEGACY_DATE_LABELS.has(label))) {
    return HISTORICAL_DATE_LABEL;
  }
  if (type === "price" && label === PRICE_LABEL) {
    return HISTORICAL_PRICE_LABEL;
  }
  return label;
};

const normalizeInfoFields = (fields = []) => {
  let hasCoreDate = false;
  let hasPrice = false;

  return fields
    .filter((field) => !isLifecycleInfoField(field))
    .map((field) => {
      const originalType = field.type || "text";
      const originalLabel = normalizeInfoLabel(field.label, originalType);
      let type = originalType;
      let label = originalLabel;

      if (originalType === "date") {
        if (!hasCoreDate) {
          hasCoreDate = true;
          label = DATE_LABEL;
        } else {
          type = "text";
          label = getHistoricalTextLabel(originalLabel, originalType);
        }
      }

      if (originalType === "price") {
        if (!hasPrice) {
          hasPrice = true;
          label = PRICE_LABEL;
        } else {
          type = "text";
          label = getHistoricalTextLabel(originalLabel, originalType);
        }
      }

      return { label, type };
    })
    .filter((field) => field.label);
};

const getPropertyValuesByLabel = (properties = []) => {
  const valuesByLabel = {};
  properties.forEach((property) => {
    const type = property.type || "text";
    const label =
      type === "date" && !isLifecycleInfoField(property)
        ? DATE_LABEL
        : type === "price"
          ? PRICE_LABEL
        : normalizeInfoLabel(property.label, type);
    if (label && property.value !== null && property.value !== undefined) {
      const existing = valuesByLabel[label];
      const shouldPreferCurrentValue = !existing || (existing.type === "text" && type !== "text");
      if (!shouldPreferCurrentValue) {
        return;
      }

      valuesByLabel[label] = {
        value: property.value,
        type,
      };
    }
  });
  return valuesByLabel;
};

const buildPropertiesFromFields = (fields, valuesByLabel) =>
  normalizeInfoFields(fields).map((field) => ({
    id: genPropertyId(),
    label: field.label,
    value: valuesByLabel[field.label]?.value ?? "",
    type: field.type || valuesByLabel[field.label]?.type || "text",
  }));

const getFilledBlockDataByTitle = (fields = []) => {
  const dataByTitle = {};
  fields.forEach((field) => {
    if (field.title && (field.content || (field.tags && field.tags.length > 0))) {
      dataByTitle[field.title] = {
        content: field.content,
        tags: field.tags || [],
      };
    }
  });
  return dataByTitle;
};

const buildBlocksFromTemplate = (blocks = [], dataByTitle) =>
  blocks
    .filter((block) => block.title)
    .map((block) => ({
      id: genFieldId(),
      title: block.title,
      content: dataByTitle[block.title]?.content || "",
      tags: dataByTitle[block.title]?.tags || [],
    }));

// 模板切换只允许普通 selected 态，不允许进入 spotlight 高光态
const ModePill = ({ label, isActive, onPress, onLongPress }) => {
  const ac = useAdaptiveColors("warehouse");
  const isDark = ac.isDark;
  const chrome = getFlatPillChrome({
    isDark,
    state: isActive ? "selected" : "inactive",
  });

  return (
    <Bounceable
      contentStyle={{ borderRadius: PILL_H / 2, overflow: "visible" }}
      onPress={onPress}
      onLongPress={onLongPress}
    >
      <View
        style={{
          borderRadius: PILL_H / 2,
          borderCurve: "continuous",
          ...chrome.shadowStyle,
        }}
      >
        <View
          style={{
            height: PILL_H,
            paddingHorizontal: 18,
            borderRadius: PILL_H / 2,
            overflow: "hidden",
            backgroundColor: chrome.backgroundColor,
            borderWidth: 1,
            borderColor: chrome.borderColor,
            borderTopColor: chrome.borderColor,
            borderBottomColor: chrome.borderBottomColor,
            borderCurve: "continuous",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: PILL.textSize,
              color: chrome.textColor,
              fontWeight: chrome.textWeight,
            }}
          >
            {label}
          </Text>
        </View>
      </View>
    </Bounceable>
  );
};

/**
 * TemplateSwitcher
 * 详情模板选择器：横向滚动显示「自定义模式」+ 所有真实模板 + 「新增模板」按钮。
 * 自定义不是模板；切换到右侧真实模板时才替换结构，字段完全来自模板 infoFields / customBlocks，
 * 当前实体已有的同名值只保存在状态里，编辑模式不展示具体数据内容。
 *
 * 视觉铁律：TemplateSwitcher 属于平面切换胶囊，不接入 BlurView / Inner Bevel；
 * 否则浅色主题会出现“顶部像没填满”的伪玻璃感。
 *
 * ⚠️ 滚动保护锁：Bounceable 在水平 ScrollView 内时，拖动滚动不能触发 onPress。
 * 用 isScrollingRef 追踪滚动状态，在 onPress 中提前 return。
 */
export default function TemplateSwitcher({
  detailTemplates,
  activeTemplateId,
  setActiveTemplateId,
  basicProperties,
  setBasicProperties,
  customFields,
  setCustomFields,
  fieldTemplates,
  setDetailTemplates,
  setFieldTemplates,
  getDetailTemplates,
  insertDetailTemplate,
  deleteDetailTemplate,
  insertFieldTemplate,
  getFieldTemplates,
  onTemplateStructureChange,
}) {
  const { t } = useLanguage();

  // ── 滚动保护锁（防止滑动时触发 onPress）──────────────────────────────
  const isScrollingRef = useRef(false);
  const isSavingTemplateRef = useRef(false);

  const handleSelectTemplate = (tpl) => {
    // 如果正在滚动，忽略本次 press（手指还在屏幕上）
    if (isScrollingRef.current) return;

    if (activeTemplateId === tpl.id) return;

    const currentPropValues = getPropertyValuesByLabel(basicProperties);
    const currentBlockData = getFilledBlockDataByTitle(customFields);

    setActiveTemplateId(tpl.id);
    setBasicProperties(buildPropertiesFromFields(tpl.infoFields || [], currentPropValues));
    setCustomFields(buildBlocksFromTemplate(tpl.customBlocks || [], currentBlockData));
    onTemplateStructureChange?.();

    (tpl.customBlocks || []).forEach((block) => {
      const existing = fieldTemplates.find((ft) => ft.title === block.title);
      if (!existing) {
        insertFieldTemplate(block.title, block.presetTags || []).then(() => {
          getFieldTemplates().then((tpls) => setFieldTemplates(tpls));
        });
      }
    });
  };

  const handleSelectCustomTemplate = () => {
    if (isScrollingRef.current) return;
    if (activeTemplateId === CUSTOM_DETAIL_MODE) return;
    setActiveTemplateId(CUSTOM_DETAIL_MODE);
    onTemplateStructureChange?.();
  };

  const handleDeleteTemplate = (tpl) => {
    const displayName = getWarehouseDetailLabel(tpl.name, t);
    Alert.alert(
      t("warehouse.detail.deleteTemplate", "删除模板"),
      t("warehouse.detail.deleteTemplateConfirm", "确定要删除\"{{name}}\"模板吗？", {
        name: displayName,
      }),
      [
      { text: t("common.cancel", "取消"), style: "cancel" },
      {
        text: t("common.delete", "删除"),
        style: "destructive",
        onPress: () => {
          deleteDetailTemplate(tpl.id).then(() => {
            getDetailTemplates().then((tpls) => setDetailTemplates(tpls));
            if (activeTemplateId === tpl.id) {
              setActiveTemplateId(CUSTOM_DETAIL_MODE);
              onTemplateStructureChange?.();
            }
          });
        },
      },
      ],
    );
  };

  const handleSubmitTemplateName = async (inputValue) => {
    const templateName = (inputValue || "").trim();
    if (!templateName || isSavingTemplateRef.current) return;

    const isDuplicate = detailTemplates.some((tpl) => tpl.name === templateName);
    if (isDuplicate) {
      Alert.alert(
        t("warehouse.detail.templateExistsTitle", "模板已存在"),
        t("warehouse.detail.templateExistsMessage", "请换一个名称。"),
      );
      return;
    }

    const currentInfoFields = normalizeInfoFields(basicProperties);
    const currentBlocks = customFields.map((f) => ({
      title: f.title,
      presetTags: fieldTemplates.find((ft) => ft.title === f.title)?.presetTags || [],
    }));

    try {
      isSavingTemplateRef.current = true;
      const createdTemplateId = await insertDetailTemplate(
        templateName,
        currentInfoFields,
        currentBlocks,
      );
      const templates = await getDetailTemplates();
      setDetailTemplates(templates);
      setActiveTemplateId(createdTemplateId);
      onTemplateStructureChange?.();
    } catch (error) {
      console.error("Failed to save detail template", error);
      Alert.alert(
        t("warehouse.detail.saveFailedTitle", "保存失败"),
        t("warehouse.detail.templateSaveFailed", "模板保存失败，请重试。"),
      );
    } finally {
      isSavingTemplateRef.current = false;
    }
  };

  const handleAddTemplate = () => {
    if (isScrollingRef.current) return;
    prompt(
      t("warehouse.detail.newTemplate", "新增模板"),
      t("warehouse.detail.enterTemplateName", "输入模板名称"),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        { text: t("common.save", "保存"), onPress: handleSubmitTemplateName },
      ],
      "plain-text",
      "",
    );
  };

  return (
    <View style={styles.templateSwitcher}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.templateScroll}
        contentContainerStyle={styles.templateRow}
        // ── 滚动保护锁 ──
        onScrollBeginDrag={() => {
          isScrollingRef.current = true;
        }}
        onScrollEndDrag={() => {
          // 延迟重置，确保 onPress 在手指抬起后被忽略
          setTimeout(() => {
            isScrollingRef.current = false;
          }, 150);
        }}
        onMomentumScrollEnd={() => {
          isScrollingRef.current = false;
        }}
      >
        <ModePill
          key={CUSTOM_MODE_PILL.id}
          label={t("warehouse.detail.custom", CUSTOM_MODE_PILL.name)}
          isActive={activeTemplateId === CUSTOM_DETAIL_MODE}
          onPress={handleSelectCustomTemplate}
        />

        {detailTemplates.map((tpl) => {
          const isActive = activeTemplateId === tpl.id;
          return (
            <ModePill
              key={tpl.id}
              label={getWarehouseDetailLabel(tpl.name, t)}
              isActive={isActive}
              onPress={() => handleSelectTemplate(tpl)}
              onLongPress={() => handleDeleteTemplate(tpl)}
            />
          );
        })}

        {/* 新增模板按钮 */}
        <Bounceable
          style={styles.addTemplateButton}
          onPress={handleAddTemplate}
        >
          <View style={styles.addTemplateContent}>
            <Ionicons name="add" size={14} color={COLORS.secondaryText} />
            <Text style={styles.addTemplateText}>
              {t("warehouse.detail.newTemplate", "新增模板")}
            </Text>
          </View>
        </Bounceable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  templateSwitcher: {
    marginBottom: ENTITY_DETAIL_SPACING.templateRowBottom,
    overflow: "visible",
  },
  templateScroll: {
    marginHorizontal: -5,
    overflow: "visible",
  },
  templateRow: {
    paddingHorizontal: 25,
    gap: 12,
    paddingVertical: ENTITY_DETAIL_SPACING.templateRowY,
  },
  addTemplateButton: {
    height: PILL_H,
    paddingHorizontal: 20,
    borderRadius: PILL.radius,
    backgroundColor: "#FFFFFF",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#D1D1D6",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
  },
  addTemplateContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  addTemplateText: {
    fontSize: 13,
    color: COLORS.secondaryText,
    marginLeft: 4,
    fontWeight: "500",
  },
});

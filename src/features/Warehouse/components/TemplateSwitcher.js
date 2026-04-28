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
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { prompt } from "@shared/services/platformDialogs";
import { PILL, getFlatPillChrome } from "@shared/theme";

const COLORS = {
  secondaryText: "#8E8E93",
};

const PILL_H = PILL.height;
const CURRENT_TEMPLATE_NAME = "当前模板";
const START_DATE_LABEL = "开始日期";
const LEGACY_START_DATE_LABEL = "开始使用";
const DEFAULT_INFO_FIELDS = [{ label: START_DATE_LABEL, type: "date" }];

const genPropertyId = () =>
  "prop_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);

const genFieldId = () =>
  "field_" + Date.now() + Math.random().toString(36).substring(2, 6);

const normalizeInfoLabel = (label, type) => {
  const trimmedLabel = typeof label === "string" ? label.trim() : "";
  if (type === "date" && trimmedLabel === LEGACY_START_DATE_LABEL) {
    return START_DATE_LABEL;
  }
  return trimmedLabel;
};

const normalizeInfoFields = (fields = []) =>
  fields
    .map((field) => {
      const type = field.type || "text";
      return {
        label: normalizeInfoLabel(field.label, type),
        type,
      };
    })
    .filter((field) => field.label);

const getPropertyValuesByLabel = (properties = []) => {
  const valuesByLabel = {};
  properties.forEach((property) => {
    const label = normalizeInfoLabel(property.label, property.type);
    if (label && property.value) {
      valuesByLabel[label] = {
        value: property.value,
        type: property.type || "text",
      };
    }
  });
  return valuesByLabel;
};

const buildPropertiesFromFields = (fields, valuesByLabel) =>
  normalizeInfoFields(fields).map((field) => ({
    id: genPropertyId(),
    label: field.label,
    value: valuesByLabel[field.label]?.value || "",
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

const getFilledBlocks = (fields = [], dataByTitle) =>
  fields.filter((field) => field.title && dataByTitle[field.title]);

// 模板切换只允许普通 selected 态，不允许进入 spotlight 高光态
const TemplatePill = ({ tpl, isActive, onPress, onLongPress }) => {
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
            {tpl.name}
          </Text>
        </View>
      </View>
    </Bounceable>
  );
};

/**
 * TemplateSwitcher
 * 详情模板选择器：横向滚动显示所有预设模板 + 「新增模板」按钮。
 * 切换模板时只替换结构：字段完全来自模板 infoFields / customBlocks，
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
  activeTemplateName,
  setActiveTemplateName,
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
}) {
  // ── 滚动保护锁（防止滑动时触发 onPress）──────────────────────────────
  const isScrollingRef = useRef(false);
  const isSavingTemplateRef = useRef(false);

  const handleSelectTemplate = (tpl) => {
    // 如果正在滚动，忽略本次 press（手指还在屏幕上）
    if (isScrollingRef.current) return;

    const currentPropValues = getPropertyValuesByLabel(basicProperties);
    const currentBlockData = getFilledBlockDataByTitle(customFields);

    if (activeTemplateName === tpl.name) {
      setActiveTemplateName(CURRENT_TEMPLATE_NAME);
      setBasicProperties(buildPropertiesFromFields(DEFAULT_INFO_FIELDS, currentPropValues));
      setCustomFields(getFilledBlocks(customFields, currentBlockData));
      return;
    }

    setActiveTemplateName(tpl.name);
    setBasicProperties(buildPropertiesFromFields(tpl.infoFields || [], currentPropValues));
    setCustomFields(buildBlocksFromTemplate(tpl.customBlocks || [], currentBlockData));

    (tpl.customBlocks || []).forEach((block) => {
      const existing = fieldTemplates.find((ft) => ft.title === block.title);
      if (!existing) {
        insertFieldTemplate(block.title, block.presetTags || []).then(() => {
          getFieldTemplates().then((tpls) => setFieldTemplates(tpls));
        });
      }
    });
  };

  const handleDeleteTemplate = (tpl) => {
    Alert.alert("删除模板", `确定要删除"${tpl.name}"模板吗？`, [
      { text: "取消", style: "cancel" },
      {
        text: "删除",
        style: "destructive",
        onPress: () => {
          deleteDetailTemplate(tpl.id).then(() => {
            getDetailTemplates().then((tpls) => setDetailTemplates(tpls));
            if (activeTemplateName === tpl.name) {
              setActiveTemplateName(CURRENT_TEMPLATE_NAME);
            }
          });
        },
      },
    ]);
  };

  const handleSubmitTemplateName = async (inputValue) => {
    const templateName = (inputValue || "").trim();
    if (!templateName || isSavingTemplateRef.current) return;

    const isDuplicate = detailTemplates.some((tpl) => tpl.name === templateName);
    if (isDuplicate) {
      Alert.alert("模板已存在", "请换一个名称。");
      return;
    }

    const currentInfoFields = normalizeInfoFields(basicProperties);
    const currentBlocks = customFields.map((f) => ({
      title: f.title,
      presetTags: fieldTemplates.find((ft) => ft.title === f.title)?.presetTags || [],
    }));

    try {
      isSavingTemplateRef.current = true;
      await insertDetailTemplate(templateName, currentInfoFields, currentBlocks);
      const templates = await getDetailTemplates();
      setDetailTemplates(templates);
      setActiveTemplateName(templateName);
    } catch (error) {
      console.error("Failed to save detail template", error);
      Alert.alert("保存失败", "模板保存失败，请重试。");
    } finally {
      isSavingTemplateRef.current = false;
    }
  };

  const handleAddTemplate = () => {
    if (isScrollingRef.current) return;
    prompt(
      "新增模板",
      "输入模板名称",
      [
        { text: "取消", style: "cancel" },
        { text: "保存", onPress: handleSubmitTemplateName },
      ],
      "plain-text",
      "",
    );
  };

  return (
    <View style={{ marginBottom: 15, overflow: "visible" }}>
      {/* 模版标识 */}
      <View
        style={{
          paddingHorizontal: 20,
          marginBottom: 4,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <Text
          style={{
            fontSize: 13,
            color: "#8E8E93",
            fontWeight: "600",
            letterSpacing: 0.5,
          }}
        >
          模版
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -5, overflow: "visible" }}
        contentContainerStyle={{ paddingHorizontal: 25, gap: 12, paddingVertical: 10 }}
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
        {detailTemplates.map((tpl) => {
          const isActive = activeTemplateName === tpl.name;
          return (
            <TemplatePill
              key={tpl.id}
              tpl={tpl}
              isActive={isActive}
              onPress={() => handleSelectTemplate(tpl)}
              onLongPress={() => handleDeleteTemplate(tpl)}
            />
          );
        })}

        {/* 新增模板按钮 */}
        <Bounceable
          style={{
            height: PILL_H,
            paddingHorizontal: 20,
            borderRadius: PILL.radius,
            backgroundColor: "#FFFFFF",
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: "#D1D1D6",
            borderStyle: "dashed",
            justifyContent: "center",
            alignItems: "center",
          }}
          onPress={handleAddTemplate}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="add" size={14} color={COLORS.secondaryText} />
            <Text
              style={{
                fontSize: 13,
                color: COLORS.secondaryText,
                marginLeft: 4,
                fontWeight: "500",
              }}
            >
              新增模版
            </Text>
          </View>
        </Bounceable>
      </ScrollView>
    </View>
  );
}

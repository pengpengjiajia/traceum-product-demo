import React from "react";
import { Alert, StyleSheet, View, Text, TextInput } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import InlineCreateAction from "@shared/components/ui/InlineCreateAction";
import { useLanguage } from "@shared/i18n";
import { prompt } from "@shared/services/platformDialogs";
import { FONT } from "@shared/theme";
import { getWarehouseDetailLabel } from "../utils/displayLabels";

const COLORS = {
  primaryText: "#1C1C1E",
  secondaryText: "#8E8E93",
};

const LABEL_ROW_HEIGHT = 20;
const LABEL_VALUE_GAP = 2;
const VALUE_ROW_HEIGHT = 26;
const VALUE_FONT_SIZE = 15;
const VALUE_LINE_HEIGHT = 21;
const VALUE_FONT_WEIGHT = "600";
const PROPERTY_ITEM_HEIGHT = LABEL_ROW_HEIGHT + LABEL_VALUE_GAP + VALUE_ROW_HEIGHT;
const PROPERTY_ITEM_MARGIN_BOTTOM = 10;
const DATE_LABEL = "日期";
const PRICE_LABEL = "价格";
const LEGACY_DATE_LABELS = new Set(["开始日期", "开始使用"]);
const LIFECYCLE_INFO_LABELS = new Set(["开始落灰", "告别日期"]);

const normalizeLabel = (label, type) => {
  const trimmedLabel = typeof label === "string" ? label.trim() : "";
  if (type === "date" && LEGACY_DATE_LABELS.has(trimmedLabel)) {
    return DATE_LABEL;
  }
  return trimmedLabel;
};

const isLifecycleLabel = (label, type = "text") =>
  LIFECYCLE_INFO_LABELS.has(normalizeLabel(label, type));

const isCoreDateProperty = (prop) =>
  prop?.type === "date" && !isLifecycleLabel(prop.label, prop.type);

const isReservedDataLabel = (label) =>
  label === DATE_LABEL || label === PRICE_LABEL || LEGACY_DATE_LABELS.has(label);

/**
 * PropertyGrid
 * 渲染 basicProperties 属性网格（日期 / 价格 / 自定义文本；兼容历史数字类型），
 * 以及「添加数据项」按钮（仅在编辑模式下显示）。
 */
export default function PropertyGrid({
  basicProperties,
  setBasicProperties,
  isBasicInfoEditing,
  onOpenCalendar,
  openPicker,
  onStructureChange,
  onValueChange,
}) {
  const { t } = useLanguage();
  const genId = () =>
    "prop_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);

  const addProperty = (label, type, insertAfterDate = false) => {
    const nextLabel = normalizeLabel(label, type);
    if (!nextLabel) return;
    if (isLifecycleLabel(nextLabel, type)) {
      Alert.alert(
        t("warehouse.detail.systemFieldTitle", "系统字段"),
        t(
          "warehouse.detail.lifecycleFieldReadonly",
          "开始落灰和告别日期由实体状态自动生成，不能手动添加。",
        ),
      );
      return;
    }
    if (type === "text" && isReservedDataLabel(nextLabel)) {
      Alert.alert(
        t("warehouse.detail.fixedFieldTitle", "固定字段"),
        t(
          "warehouse.detail.reservedDataName",
          "日期和价格请通过对应的数据项添加，不能作为自定义名称。",
        ),
      );
      return;
    }
    if (type === "date" && basicProperties.some(isCoreDateProperty)) {
      return;
    }
    if (type === "price" && basicProperties.some((prop) => prop.type === "price")) {
      return;
    }

    const nextProp = {
      id: genId(),
      label: type === "date" ? DATE_LABEL : type === "price" ? PRICE_LABEL : nextLabel,
      value: "",
      type,
    };
    const nextProperties = [...basicProperties];

    if (insertAfterDate) {
      const dateIdx = nextProperties.findIndex(isCoreDateProperty);
      nextProperties.splice(dateIdx >= 0 ? dateIdx + 1 : 0, 0, nextProp);
    } else {
      nextProperties.push(nextProp);
    }

    setBasicProperties(nextProperties);
    onStructureChange?.(nextProperties);
  };

  const openNamePrompt = ({ title, subtitle, type, insertAfterDate = false }) => {
    openPicker({
      title,
      subtitle,
      showInput: true,
      options: [],
      inputPlaceholder: t("warehouse.detail.enterName", "请输入名称"),
      inputSubmitLabel: t("warehouse.detail.addTag", "添加"),
      onInputSubmit: (label) => addProperty(label, type, insertAfterDate),
    });
  };

  const handleAddProperty = () => {
    openPicker({
      title: t("warehouse.detail.addDataItem", "添加数据项"),
      subtitle: t("warehouse.detail.chooseDataItemType", "请选择数据项的类型"),
      showInput: false,
      options: [
        {
          label: t("warehouse.detail.date", "日期"),
          onPress: () => {
            if (basicProperties.some(isCoreDateProperty)) {
              return;
            }

            addProperty(DATE_LABEL, "date");
          },
        },
        {
          label: t("warehouse.detail.price", "价格"),
          onPress: () => {
            const hasPriceProp = basicProperties.some((prop) => prop.type === "price");
            if (hasPriceProp) {
              return;
            }

            addProperty(PRICE_LABEL, "price", true);
          },
        },
        {
          label: t("warehouse.detail.custom", "自定义"),
          onPress: () =>
            openNamePrompt({
              title: t("warehouse.detail.addCustomItem", "添加自定义项"),
              subtitle: t("warehouse.detail.customItemExamples", "如：品牌、材质、尺码、容量"),
              type: "text",
            }),
        },
      ],
    });
  };

  const renameProperty = (index, label) => {
    const currentProp = basicProperties[index];
    const currentType = currentProp?.type || "text";
    if (isCoreDateProperty(currentProp)) {
      return;
    }
    if (currentProp?.type === "price") {
      return;
    }
    if (isLifecycleLabel(currentProp?.label, currentType)) {
      Alert.alert(
        t("warehouse.detail.systemFieldTitle", "系统字段"),
        t(
          "warehouse.detail.lifecycleFieldRenameReadonly",
          "开始落灰和告别日期由实体状态自动生成，不能手动重命名。",
        ),
      );
      return;
    }
    const nextLabel = normalizeLabel(label, currentType);
    if (!nextLabel) return;
    if (isLifecycleLabel(nextLabel, currentType)) {
      Alert.alert(
        t("warehouse.detail.systemFieldTitle", "系统字段"),
        t(
          "warehouse.detail.lifecycleFieldNameReadonly",
          "开始落灰和告别日期由实体状态自动生成，不能手动命名。",
        ),
      );
      return;
    }
    if (currentType === "text" && isReservedDataLabel(nextLabel)) {
      Alert.alert(
        t("warehouse.detail.fixedFieldTitle", "固定字段"),
        t(
          "warehouse.detail.reservedDataName",
          "日期和价格请通过对应的数据项添加，不能作为自定义名称。",
        ),
      );
      return;
    }
    const nextProperties = basicProperties.map((prop, propIndex) =>
      propIndex === index
        ? {
            ...prop,
            label: nextLabel,
          }
        : prop,
    );
    setBasicProperties(nextProperties);
    onStructureChange?.(nextProperties);
  };

  const updatePropertyValue = (index, value) => {
    setBasicProperties((prev) =>
      prev.map((prop, propIndex) =>
        propIndex === index ? { ...prop, value } : prop,
      ),
    );
    onValueChange?.();
  };

  const removeProperty = (index) => {
    const nextProperties = basicProperties.filter((_, propIndex) => propIndex !== index);
    setBasicProperties(nextProperties);
    onStructureChange?.(nextProperties);
  };

  const getInputValue = (prop) => {
    return prop.value === null || prop.value === undefined ? "" : String(prop.value);
  };

  const normalizeInputValue = (prop, text) => {
    if (prop.type === "price") {
      return text.replace(/[¥￥\s]/g, "");
    }
    return text;
  };

  const renderValue = (prop, index) => {
    if (prop.type === "date") {
      const hasValue = Boolean(prop.value);
      return (
        <Bounceable
          onPress={() => onOpenCalendar(index)}
          style={styles.valueRow}
        >
          <Text
            style={[
              styles.valueText,
              hasValue ? styles.valueFilled : styles.valueEmpty,
            ]}
          >
            {hasValue ? prop.value.replace(/-/g, ".") : t("warehouse.detail.selectDate", "选择日期")}
          </Text>
        </Bounceable>
      );
    }

    if (prop.type === "price") {
      const value = getInputValue(prop);
      return (
        <View style={[styles.valueRow, styles.priceValueRow]}>
          <TextInput
            style={[styles.valueInput, styles.priceHiddenInput]}
            placeholder=""
            keyboardType="numeric"
            value={value}
            caretHidden
            selectionColor="transparent"
            onChangeText={(text) =>
              updatePropertyValue(index, normalizeInputValue(prop, text))
            }
          />
          <Text
            pointerEvents="none"
            style={[
              styles.valueText,
              value ? styles.valueFilled : styles.valueEmpty,
            ]}
          >
            {value || "0.00"}
          </Text>
        </View>
      );
    }

    if (prop.type === "number") {
      return (
        <View style={styles.valueRow}>
          <TextInput
            style={[
              styles.valueInput,
              styles.textInputBaseline,
              styles.numericValueInput,
              styles.numericInput,
            ]}
            placeholder="0"
            placeholderTextColor={COLORS.secondaryText}
            keyboardType="numeric"
            value={getInputValue(prop)}
            onChangeText={(text) =>
              updatePropertyValue(index, normalizeInputValue(prop, text))
            }
          />
        </View>
      );
    }

    return (
      <View style={styles.valueRow}>
        <TextInput
          style={[styles.valueInput, styles.textInputBaseline, styles.textInput]}
          placeholder="——"
          placeholderTextColor={COLORS.secondaryText}
          value={prop.value}
          onChangeText={(text) => updatePropertyValue(index, text)}
        />
      </View>
    );
  };

  return (
    <View style={styles.grid}>
      {basicProperties.map((prop, index) => (
        <View key={prop.id} style={styles.propertyGridItem}>
          <View
            style={[
              styles.labelRow,
              isBasicInfoEditing && styles.labelRowEditing,
            ]}
          >
            <Bounceable
              disabled={!isBasicInfoEditing}
              style={styles.labelButton}
              onPress={() => {
                if (isCoreDateProperty(prop)) {
                  return;
                }
                if (prop.type === "price") {
                  return;
                }
                if (isLifecycleLabel(prop.label, prop.type || "text")) {
                  Alert.alert(
                    t("warehouse.detail.systemFieldTitle", "系统字段"),
                    t(
                      "warehouse.detail.lifecycleFieldRenameReadonly",
                      "开始落灰和告别日期由实体状态自动生成，不能手动重命名。",
                    ),
                  );
                  return;
                }
                prompt(
                  t("warehouse.detail.renameInfo", "重命名信息"),
                  t("warehouse.detail.renameInfoMessage", "请输入新的信息名称（如品牌、尺码等）"),
                  [
                    { text: t("common.cancel", "取消"), style: "cancel" },
                    { text: t("common.confirm", "确定"), onPress: (newLabel) => renameProperty(index, newLabel) },
                  ],
                  "plain-text",
                  prop.label,
                );
              }}
            >
              <Text style={styles.labelText} numberOfLines={1}>
                {getWarehouseDetailLabel(prop.label, t)}
              </Text>
            </Bounceable>

            {isBasicInfoEditing && (
              <InlineIconButton
                style={styles.deleteButton}
                onPress={() => removeProperty(index)}
                icon="close-circle"
                size={20}
                iconSize={14}
                color="#FF6B6B"
              />
            )}
          </View>

          {!isBasicInfoEditing && renderValue(prop, index)}
        </View>
      ))}

      {isBasicInfoEditing && (
        <View style={[styles.propertyGridItem, styles.editPropertyGridItem]}>
          <InlineCreateAction
            onPress={handleAddProperty}
            label={t("warehouse.detail.addDataItem", "添加数据项")}
            icon="add-circle-outline"
            color={COLORS.secondaryText}
            style={styles.addPropertyAction}
            textStyle={styles.addPropertyText}
            iconSize={15}
            numberOfLines={1}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingLeft: 8,
  },
  propertyGridItem: {
    width: "48%",
    height: PROPERTY_ITEM_HEIGHT,
    marginBottom: PROPERTY_ITEM_MARGIN_BOTTOM,
  },
  editPropertyGridItem: {
    height: LABEL_ROW_HEIGHT,
  },
  labelRow: {
    height: LABEL_ROW_HEIGHT,
    marginBottom: LABEL_VALUE_GAP,
    flexDirection: "row",
    alignItems: "center",
  },
  labelRowEditing: {
    marginBottom: 0,
  },
  labelButton: {
    flexShrink: 1,
    minWidth: 0,
  },
  labelText: {
    fontSize: FONT.caption,
    lineHeight: 18,
    color: "#666",
  },
  deleteButton: {
    marginLeft: 4,
  },
  valueRow: {
    height: VALUE_ROW_HEIGHT,
    justifyContent: "center",
  },
  priceValueRow: {
    position: "relative",
  },
  valueText: {
    letterSpacing: 0,
    includeFontPadding: false,
  },
  valueFilled: {
    fontSize: VALUE_FONT_SIZE,
    lineHeight: VALUE_LINE_HEIGHT,
    fontWeight: VALUE_FONT_WEIGHT,
    color: COLORS.primaryText,
  },
  valueEmpty: {
    fontSize: VALUE_FONT_SIZE,
    lineHeight: VALUE_LINE_HEIGHT,
    fontWeight: "500",
    color: COLORS.secondaryText,
  },
  valueInput: {
    height: VALUE_ROW_HEIGHT,
    padding: 0,
    margin: 0,
    minHeight: 0,
    fontSize: VALUE_FONT_SIZE,
    lineHeight: VALUE_LINE_HEIGHT,
    fontWeight: VALUE_FONT_WEIGHT,
    color: COLORS.primaryText,
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  textInputBaseline: {
    transform: [{ translateY: -1 }],
  },
  priceHiddenInput: {
    ...StyleSheet.absoluteFillObject,
    color: "transparent",
  },
  numericInput: {
    flex: 1,
  },
  numericValueInput: {
    fontSize: VALUE_FONT_SIZE + 1,
    lineHeight: VALUE_LINE_HEIGHT + 1,
  },
  textInput: {
    width: "100%",
  },
  addPropertyAction: {
    width: "100%",
    height: LABEL_ROW_HEIGHT,
    justifyContent: "flex-start",
    alignItems: "center",
    flexWrap: "nowrap",
  },
  addPropertyText: {
    fontSize: FONT.caption,
    lineHeight: 18,
    flexShrink: 0,
  },
});

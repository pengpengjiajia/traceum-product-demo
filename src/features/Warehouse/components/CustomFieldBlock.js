/**
 * CustomFieldBlock.js — 自定义字段区块组件
 *
 * 从 AddItemScreen.js 提取。包含标题 + 删除按钮 + 标签选择 + 文本输入。
 */

import React from "react";
import { View, Text, TextInput, Alert, StyleSheet } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import { useTheme } from "@shared/context/ThemeContext";
import { useLanguage } from "@shared/i18n";
import { prompt } from "@shared/services/platformDialogs";
import { getWarehouseDetailLabel } from "../utils/displayLabels";

const CustomFieldBlock = React.memo(
  ({ field, presetTags, onUpdate, onDelete, onDeleteTag, isEditing }) => {
    const { theme } = useTheme();
    const { t } = useLanguage();
    const colors = theme.colors;

    const visibleTags = React.useMemo(() => {
      const tags = [...presetTags];
      field.tags.forEach((tag) => {
        if (!tags.includes(tag)) tags.push(tag);
      });
      return tags;
    }, [presetTags, field.tags]);

    const displayTitle = getWarehouseDetailLabel(field.title, t);
    const displayTag = (tag) => getWarehouseDetailLabel(tag, t);

    const handleToggleTag = (tag) => {
      const isSelected = field.tags.includes(tag);
      const nextTags = isSelected
        ? field.tags.filter((value) => value !== tag)
        : [...field.tags, tag];
      onUpdate({ ...field, tags: nextTags });
    };

    const handleAddCustomTag = () => {
      prompt(
        t("warehouse.detail.newTag", "新建标签"),
        t("warehouse.detail.enterTagName", "请输入标签名称"),
        [
          { text: t("common.cancel", "取消"), style: "cancel" },
          {
            text: t("warehouse.detail.addTag", "添加"),
            onPress: (text) => {
              const newTag = text?.trim();
              if (!newTag) return;
              const formatted = newTag.startsWith("#") ? newTag : `#${newTag}`;
              onUpdate({ ...field, tags: [...field.tags, formatted] });
            },
          },
        ],
        "plain-text",
      );
    };

    const handleDelete = () => {
      Alert.alert(
        t("warehouse.detail.deleteBlock", "删除区块"),
        t("warehouse.detail.deleteBlockConfirm", "确定要删除\"{{title}}\"吗？", {
          title: displayTitle,
        }),
        [
          { text: t("common.cancel", "取消"), style: "cancel" },
          { text: t("common.delete", "删除"), style: "destructive", onPress: onDelete },
        ],
      );
    };

    const tagBorder = theme.dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)";
    const tagSelectedBg = theme.dark ? "rgba(255,255,255,0.06)" : "#FFFDF5";
    const addTagBorder = colors.primaryText;
    const inputBackground = colors.inputBg || colors.background;
    const quietText = colors.secondaryText;

    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: quietText }]}>{displayTitle}</Text>
          <View style={styles.headerActions}>
            {isEditing && (
              <InlineIconButton
                onPress={handleDelete}
                icon="close-circle"
                size={20}
                iconSize={18}
                color={quietText}
                style={styles.deleteBtn}
              />
            )}
          </View>
        </View>

        <View style={styles.tagContainer}>
          {visibleTags.map((tag) => {
            const isSelected = field.tags.includes(tag);

            return (
              <Bounceable
                key={tag}
                style={[
                  styles.tag,
                  {
                    backgroundColor: colors.card,
                    borderColor: isSelected ? colors.primaryText : tagBorder,
                  },
                  isSelected && { backgroundColor: tagSelectedBg },
                ]}
                onPress={() => handleToggleTag(tag)}
                onLongPress={() => {
                  if (!isEditing) return;
                  Alert.alert(
                    t("warehouse.detail.deleteTag", "删除标签"),
                    t("warehouse.detail.deleteTagConfirm", "确定要删除标签\"{{tag}}\"吗？", {
                      tag: displayTag(tag),
                    }),
                    [
                      { text: t("common.cancel", "取消"), style: "cancel" },
                      {
                        text: t("common.delete", "删除"),
                        style: "destructive",
                        onPress: () => {
                          if (onDeleteTag) onDeleteTag(tag);
                        },
                      },
                    ],
                  );
                }}
              >
                <Text
                  style={[
                    styles.tagText,
                    { color: isSelected ? colors.primaryText : quietText },
                    isSelected && styles.tagTextSelected,
                  ]}
                >
                  {displayTag(tag)}
                </Text>
              </Bounceable>
            );
          })}

          {isEditing && (
            <Bounceable
              style={[
                styles.tag,
                styles.addTag,
                {
                  backgroundColor: colors.card,
                  borderColor: addTagBorder,
                },
              ]}
              onPress={handleAddCustomTag}
            >
              <Text style={[styles.tagText, styles.addTagText, { color: addTagBorder }]}>
                + {t("warehouse.detail.addTag", "添加")}
              </Text>
            </Bounceable>
          )}
        </View>

        <TextInput
          style={[
            styles.input,
            {
              color: colors.primaryText,
              backgroundColor: inputBackground,
            },
          ]}
          placeholder={t("warehouse.detail.moreThoughtsPlaceholder", "补充更多想法...")}
          placeholderTextColor={`${quietText}80`}
          value={field.content}
          onChangeText={(text) => onUpdate({ ...field, content: text })}
          multiline
          numberOfLines={2}
        />
      </View>
    );
  },
);

CustomFieldBlock.displayName = "CustomFieldBlock";

const styles = StyleSheet.create({
  container: {
    marginBottom: 15,
    paddingBottom: 5,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    fontSize: 13,
    marginBottom: 8,
    fontWeight: "500",
  },
  deleteBtn: {
    marginRight: -2,
  },
  tagContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 10,
    gap: 8,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  addTag: {
    borderStyle: "dashed",
  },
  tagText: {
    fontSize: 13,
  },
  tagTextSelected: {
    fontWeight: "600",
  },
  addTagText: {
    fontWeight: "500",
  },
  input: {
    fontSize: 15,
    padding: 10,
    borderRadius: 20,
    textAlignVertical: "top",
    minHeight: 60,
  },
});

export default CustomFieldBlock;

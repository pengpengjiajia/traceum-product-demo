import React, { memo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
import { TYPE_CONFIG } from "./AutocompleteInput";

function MentionAssistPanel({
  mentionState,
  toolbarContent,
  onSelectSuggestion,
  onCreateNewThought,
  onCreateNewEntity,
  onJumpToEntity,
  variant = "default",
  style,
}) {
  const { t } = useLanguage();
  const isJumpMode = toolbarContent?.type === "jump";
  const showMentionSuggestions =
    Boolean(mentionState?.showSuggestions) && !isJumpMode;
  const showMentionAssistPanel = showMentionSuggestions || Boolean(toolbarContent);
  if (!showMentionAssistPanel) return null;

  const s = variant === "compact" ? compactStyles : defaultStyles;

  return (
    <View style={[s.suggestionsContainer, style]}>
      {showMentionSuggestions && (
        <ScrollView
          style={s.suggestionsScroll}
          keyboardShouldPersistTaps="always"
        >
          {Object.entries(mentionState.groupedSuggestions || {}).map(
            ([type, items]) => {
              const config = TYPE_CONFIG[type] || {
                icon: "help-circle-outline",
                label: type,
                color: "#666",
              };
              const groupLabel = config.labelKey
                ? t(config.labelKey, config.label || type)
                : config.label;
              return (
                <View key={type}>
                  <View style={s.groupHeader}>
                    <Ionicons name={config.icon} size={14} color={config.color} />
                    <Text style={[s.groupTitle, { color: config.color }]}>
                      {groupLabel}
                    </Text>
                  </View>
                  {items.map((item) => (
                    <Bounceable
                      key={item.id}
                      style={s.suggestionItem}
                      onPress={() => onSelectSuggestion(item)}
                    >
                      <Text style={s.suggestionText} numberOfLines={1}>
                        {item.title}
                      </Text>
                    </Bounceable>
                  ))}
                </View>
              );
            },
          )}
        </ScrollView>
      )}

      {toolbarContent && (
        <View style={s.mentionActionBar}>
          {toolbarContent.type === "create" ? (
            <View style={s.mentionActionRow}>
              <Bounceable
                style={s.mentionActionBtn}
                onPress={onCreateNewThought}
              >
                <Ionicons name="add-circle" size={18} color="#3C3C43" />
                <Text style={s.mentionActionText} numberOfLines={1}>
                  {t("thoughts.editor.createThought", "新建想法: \"{{query}}\"", {
                    query: toolbarContent.query,
                  })}
                </Text>
              </Bounceable>
              <View style={s.toolbarDivider} />
              <Bounceable
                style={s.mentionActionBtn}
                onPress={onCreateNewEntity}
              >
                <Ionicons name="add-circle" size={18} color="#3C3C43" />
                <Text style={s.mentionActionText} numberOfLines={1}>
                  {t("thoughts.editor.createEntity", "新建实体: \"{{query}}\"", {
                    query: toolbarContent.query,
                  })}
                </Text>
              </Bounceable>
            </View>
          ) : toolbarContent.type === "jump" ? (
            <View style={s.mentionActionRow}>
              <Bounceable
                style={s.mentionActionBtn}
                onPress={() => onJumpToEntity(toolbarContent.node || toolbarContent.query)}
              >
                <Ionicons name="arrow-forward-circle" size={18} color="#3C3C43" />
                <Text style={s.mentionActionText} numberOfLines={1}>
                  {t("thoughts.editor.jumpTo", "跳转到: \"{{query}}\"", {
                    query: toolbarContent.query,
                  })}
                </Text>
              </Bounceable>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

const baseStyles = {
  suggestionsContainer: {
    backgroundColor: "#FFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E5EA",
  },
  suggestionsScroll: {
    maxHeight: 180,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#F9F9FB",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 6,
  },
  suggestionItem: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#F0F0F0",
  },
  suggestionText: {
    fontSize: 15,
    color: "#333",
  },
  mentionActionBar: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingVertical: 5,
    paddingHorizontal: 16,
    backgroundColor: "#F7F7F5",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(60,60,67,0.10)",
  },
  mentionActionRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  toolbarDivider: {
    width: 0.5,
    height: 20,
    backgroundColor: "rgba(60,60,67,0.2)",
    marginHorizontal: 4,
  },
  mentionActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    gap: 6,
    paddingVertical: 6,
  },
  mentionActionText: {
    flexShrink: 1,
    minWidth: 0,
    fontSize: 13,
    color: "#3C3C43",
    fontWeight: "500",
  },
};

const defaultStyles = StyleSheet.create(baseStyles);

const compactStyles = StyleSheet.create({
  ...baseStyles,
  suggestionsContainer: {
    ...baseStyles.suggestionsContainer,
    borderTopColor: "rgba(60,60,67,0.08)",
  },
  suggestionsScroll: {
    maxHeight: 148,
  },
  groupHeader: {
    ...baseStyles.groupHeader,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: "#FAFAFB",
    borderBottomColor: "rgba(60,60,67,0.06)",
  },
  suggestionItem: {
    ...baseStyles.suggestionItem,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomColor: "rgba(60,60,67,0.06)",
  },
  suggestionText: {
    ...baseStyles.suggestionText,
    fontSize: 14,
  },
  mentionActionBar: {
    ...baseStyles.mentionActionBar,
    minHeight: 40,
    paddingHorizontal: 14,
    backgroundColor: "#FBFBFC",
  },
  mentionActionText: {
    ...baseStyles.mentionActionText,
    fontSize: 12,
  },
});

export default memo(MentionAssistPanel);

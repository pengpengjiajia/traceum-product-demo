import React, { memo } from "react";
import { View, Text, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import { TYPE_CONFIG } from "@engines/thought-template/AutocompleteInput";
import styles from "../../screens/BioDetailScreen.styles";

function MentionAssistPanel({
  mentionState,
  toolbarContent,
  onSelectSuggestion,
  onCreateNewThought,
  onCreateNewEntity,
  onJumpToEntity,
}) {
  const showMentionSuggestions = Boolean(mentionState?.showSuggestions);
  const showMentionAssistPanel = showMentionSuggestions || Boolean(toolbarContent);
  if (!showMentionAssistPanel) return null;

  return (
    <View style={styles.suggestionsContainer}>
      {showMentionSuggestions && (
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
                    <Ionicons name={config.icon} size={14} color={config.color} />
                    <Text style={[styles.groupTitle, { color: config.color }]}>
                      {config.label}
                    </Text>
                  </View>
                  {items.map((item) => (
                    <Bounceable
                      key={item.id}
                      style={styles.suggestionItem}
                      onPress={() => onSelectSuggestion(item)}
                    >
                      <Text style={styles.suggestionText}>{item.title}</Text>
                    </Bounceable>
                  ))}
                </View>
              );
            },
          )}
        </ScrollView>
      )}

      {toolbarContent && (
        <View style={styles.mentionActionBar}>
          {toolbarContent.type === "create" ? (
            <View style={styles.mentionActionRow}>
              <Bounceable
                style={styles.mentionActionBtn}
                onPress={onCreateNewThought}
              >
                <Ionicons name="add-circle" size={18} color="#3C3C43" />
                <Text style={styles.mentionActionText} numberOfLines={1}>
                  新建想法: "{toolbarContent.query}"
                </Text>
              </Bounceable>
              <View style={styles.toolbarDivider} />
              <Bounceable
                style={styles.mentionActionBtn}
                onPress={onCreateNewEntity}
              >
                <Ionicons name="add-circle" size={18} color="#3C3C43" />
                <Text style={styles.mentionActionText} numberOfLines={1}>
                  新建实体: "{toolbarContent.query}"
                </Text>
              </Bounceable>
            </View>
          ) : toolbarContent.type === "jump" ? (
            <View style={styles.mentionActionRow}>
              <Bounceable
                style={styles.mentionActionBtn}
                onPress={() => onJumpToEntity(toolbarContent.node || toolbarContent.query)}
              >
                <Ionicons name="arrow-forward-circle" size={18} color="#3C3C43" />
                <Text style={styles.mentionActionText} numberOfLines={1}>
                  跳转到: "{toolbarContent.query}"
                </Text>
              </Bounceable>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

export default memo(MentionAssistPanel);

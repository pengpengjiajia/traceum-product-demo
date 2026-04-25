import React from "react";
import { ScrollView, View, Text, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import { TOOLBAR_ICON } from "@shared/theme";

import s from "./dayRecordStyles";

const DayRecordThoughtsTab = React.memo(function DayRecordThoughtsTab({
  thoughtInputRef,
  quickThought,
  onChangeQuickThought,
  onAddThought,
  todayThoughts,
  onThoughtPress,
  ac,
  borderColor,
  canSubmitThought,
  autoFocus,
}) {
  return (
    <ScrollView
      style={s.thoughtsScroll}
      contentContainerStyle={{ paddingBottom: 8 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[s.quickInputRow, { borderColor }]}>
        <TextInput
          ref={thoughtInputRef}
          style={[s.quickInput, { color: ac?.text1 || "#1C1C1E" }]}
          placeholder="快速记一个想法…"
          placeholderTextColor={ac?.text3 || "#C7C7CC"}
          value={quickThought}
          onChangeText={onChangeQuickThought}
          multiline
          returnKeyType="default"
          onSubmitEditing={onAddThought}
          blurOnSubmit={false}
          autoFocus={autoFocus}
        />
        <Bounceable
          onPress={onAddThought}
          style={[s.addBtn, { opacity: canSubmitThought ? 1 : 0.35 }]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name="arrow-up-circle-outline"
            size={TOOLBAR_ICON.plain}
            color={ac?.text1 || "#1C1C1E"}
          />
        </Bounceable>
      </View>

      {todayThoughts.length === 0 ? (
        <Text style={[s.emptyHint, { color: ac?.text3 || "#AEAEB2" }]}>
          今日暂无想法，记下脑海中涌现的一切
        </Text>
      ) : (
        todayThoughts.map((thought) => (
          <Bounceable
            key={thought.id}
            onPress={() => onThoughtPress?.(thought)}
            style={[s.thoughtItem, { borderColor }]}
          >
            <Text
              style={[s.thoughtTitle, { color: ac?.text1 || "#1C1C1E" }]}
              numberOfLines={1}
            >
              {thought.title || thought.content?.split("\n")[0] || "无题"}
            </Text>
            {thought.content && thought.content !== thought.title ? (
              <Text
                style={[s.thoughtSnippet, { color: ac?.text3 || "#8E8E93" }]}
                numberOfLines={2}
              >
                {thought.content}
              </Text>
            ) : null}
          </Bounceable>
        ))
      )}
    </ScrollView>
  );
});

export default DayRecordThoughtsTab;

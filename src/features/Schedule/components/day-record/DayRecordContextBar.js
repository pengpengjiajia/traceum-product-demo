import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";

import s from "./dayRecordStyles";

const DayRecordContextBar = React.memo(function DayRecordContextBar({
  hasExtractableSelection,
  selectedDiaryText,
  onExtractThought,
  extractFeedback,
  showDiaryHint,
  diaryHintText,
  ac,
  borderColor,
}) {
  return (
    <View style={s.contextRow}>
      {hasExtractableSelection ? (
        <>
          <Text style={[s.contextMeta, { color: ac?.text3 || "#8E8E93" }]}>
            已选中 {selectedDiaryText.length} 字
          </Text>
          <Bounceable
            onPress={onExtractThought}
            style={[
              s.extractPill,
              {
                borderColor,
                backgroundColor: ac?.isDark
                  ? "rgba(255,255,255,0.06)"
                  : "rgba(0,0,0,0.035)",
              },
            ]}
          >
            <Ionicons
              name="leaf-outline"
              size={14}
              color={ac?.text1 || "#1C1C1E"}
            />
            <Text style={[s.extractPillText, { color: ac?.text1 || "#1C1C1E" }]}>
              摘成想法
            </Text>
          </Bounceable>
        </>
      ) : extractFeedback ? (
        <Text style={[s.contextMeta, { color: ac?.text3 || "#8E8E93" }]}>
          {extractFeedback}
        </Text>
      ) : showDiaryHint && diaryHintText ? (
        <Text style={[s.contextHint, { color: ac?.text3 || "#8E8E93" }]}>
          {diaryHintText}
        </Text>
      ) : (
        <View style={s.contextSpacer} />
      )}
    </View>
  );
});

export default DayRecordContextBar;

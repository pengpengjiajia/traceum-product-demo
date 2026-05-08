import React from "react";
import { View, Text } from "react-native";

import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { useLanguage } from "@shared/i18n";

import s from "./dayRecordStyles";

const DayRecordHeader = React.memo(function DayRecordHeader({
  hasDraftToCommit,
  onCommit,
  ac,
}) {
  const { t } = useLanguage();

  return (
    <View style={s.header}>
      <View style={s.tabRow}>
        <Text style={[s.tabText, { color: ac?.text1 || "#1C1C1E" }]}>
          {t("schedule.dayRecord.title", "日记")}
        </Text>
      </View>
      <ToolbarIconButton
        onPress={onCommit}
        icon="checkmark"
        color={hasDraftToCommit ? ac?.text1 || "#1C1C1E" : ac?.text2 || "#8E8E93"}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        haptic={hasDraftToCommit}
      />
    </View>
  );
});

export default DayRecordHeader;

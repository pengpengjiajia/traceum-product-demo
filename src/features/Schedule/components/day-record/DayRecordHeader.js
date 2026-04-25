import React from "react";
import { View, Text } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";

import s from "./dayRecordStyles";

const DayRecordHeader = React.memo(function DayRecordHeader({
  activeTab,
  onChangeTab,
  todayThoughtsCount,
  hasDraftToCommit,
  onCommit,
  ac,
}) {
  return (
    <View style={s.header}>
      <View style={s.tabRow}>
        <Bounceable
          onPress={() => onChangeTab("diary")}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text
            style={[
              s.tabText,
              {
                color:
                  activeTab === "diary"
                    ? ac?.text1 || "#1C1C1E"
                    : ac?.text3 || "#AEAEB2",
              },
            ]}
          >
            日记
          </Text>
        </Bounceable>
        <View style={[s.tabDot, { backgroundColor: ac?.text3 || "#AEAEB2" }]} />
        <Bounceable
          onPress={() => onChangeTab("thoughts")}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text
            style={[
              s.tabText,
              {
                color:
                  activeTab === "thoughts"
                    ? ac?.text1 || "#1C1C1E"
                    : ac?.text3 || "#AEAEB2",
              },
            ]}
          >
            想法{todayThoughtsCount > 0 ? ` · ${todayThoughtsCount}` : ""}
          </Text>
        </Bounceable>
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

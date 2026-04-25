import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import { updatePlanUnit } from "@shared/database";
import {
  prompt,
  showActionSheetWithOptions,
} from "@shared/services/platformDialogs";

const BUILTIN_UNITS = ["", "次", "km", "h", "min", "页"];

const ActionDetailSummarySection = ({ detail }) => {
  const {
    ac,
    styles,
    habit,
    onUpdate,
    isCreateMode,
    tempUnit,
    setTempUnit,
    totalHours,
    streak,
    calculateTotalTimes,
  } = detail;

  return (
    <View style={styles.detailBlock}>
      <Bounceable
        contentStyle={styles.detailRow}
        onPress={() => {
          showActionSheetWithOptions(
            {
              options: ["取消", "次", "km", "h", "min", "页", "自定义..."],
              cancelButtonIndex: 0,
            },
            async (index) => {
              if (index >= 1 && index <= 5) {
                const unit = BUILTIN_UNITS[index];
                setTempUnit(unit);
                if (!isCreateMode) {
                  await updatePlanUnit(habit.id, unit);
                  onUpdate?.();
                }
                return;
              }

              if (index !== 6) {
                return;
              }

              prompt(
                "自定义单位",
                "请输入打卡单位名称",
                [
                  { text: "取消", style: "cancel" },
                  {
                    text: "确定",
                    onPress: async (text) => {
                      if (text && text.trim()) {
                        setTempUnit(text.trim());
                        if (!isCreateMode) {
                          await updatePlanUnit(habit.id, text.trim());
                          onUpdate?.();
                        }
                      }
                    },
                  },
                ],
                "plain-text",
                "",
              );
            },
          );
        }}
      >
        <Ionicons
          name="speedometer-outline"
          size={18}
          color={ac.text3}
          style={styles.detailIcon}
        />
        <Text style={styles.detailLabel}>单位</Text>
        <Text style={styles.detailValue}>{tempUnit || "无 (仅打卡)"}</Text>
        <Ionicons
          name="chevron-forward"
          size={14}
          color={ac.text3}
          style={styles.detailChevron}
        />
      </Bounceable>

      <View style={styles.detailRow}>
        <Ionicons name="flag" size={16} color={ac.text2} style={styles.detailIcon} />
        <Text style={styles.detailLabel}>次数</Text>
        <Text style={styles.detailValueGreen}>{calculateTotalTimes()} 次</Text>
      </View>

      {!isCreateMode && totalHours > 0 && (
        <View style={styles.detailRow}>
          <Ionicons
            name="time-outline"
            size={18}
            color={ac.text3}
            style={styles.detailIcon}
          />
          <Text style={styles.detailLabel}>累计投入</Text>
          <Text style={styles.detailValueGreen}>{totalHours}h</Text>
        </View>
      )}

      {!isCreateMode && streak > 0 && (
        <View style={styles.detailRow}>
          <Ionicons
            name="flame-outline"
            size={18}
            color={ac.text2}
            style={styles.detailIcon}
          />
          <Text style={styles.detailLabel}>连续</Text>
          <Text style={styles.detailValueGreen}>{streak} 天</Text>
        </View>
      )}
    </View>
  );
};

export default React.memo(ActionDetailSummarySection);

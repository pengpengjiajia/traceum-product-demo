import React, { useMemo } from "react";
import { View, Text } from "react-native";
import { useLanguage } from "@shared/i18n";
import styles from "./DaseinView.styles";
import {
  getActionDurationMinutes,
  hasActionTimeAnchor,
} from "../utils/actionTime";

const formatMinutes = (mins) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0) return m > 0 ? `${h}h${m}m` : `${h}h`;
  return m > 0 ? `${m}m` : "";
};

const getActionMinutes = (action) => {
  return getActionDurationMinutes(action);
};

const TidalDaseinGroupsView = React.memo(function TidalDaseinGroupsView({
  daseinGroups,
  selectedActions,
  renderAction,
  ac,
}) {
  const { t } = useLanguage();
  const allMins = useMemo(
    () => selectedActions.reduce((sum, action) => sum + getActionMinutes(action), 0),
    [selectedActions],
  );

  return (
    <View>
      {daseinGroups.map((group, gi) => {
        const groupMins = group.actions.reduce(
          (sum, action) => sum + getActionMinutes(action),
          0,
        );
        const pct = allMins > 0 ? Math.round((groupMins / allMins) * 100) : 0;
        const timeStr = formatMinutes(groupMins);

        return (
          <View
            key={group.id}
            style={{ marginBottom: gi < daseinGroups.length - 1 ? 16 : 0 }}
          >
            <View style={styles.daseinGroupHeader}>
              <View
                style={[
                  styles.daseinGroupAccent,
                  {
                    backgroundColor:
                      group.id !== "__none__" ? group.soul?.color || "#8E9AAF" : "#E5E5EA",
                  },
                ]}
              />
              <Text
                style={[
                  styles.daseinGroupTitle,
                  {
                    color:
                      group.id !== "__none__"
                        ? ac?.text1 || "#1C1C1E"
                        : ac?.text3 || "#8E8E93",
                  },
                ]}
              >
                {group.id !== "__none__"
                  ? `→ ${group.title}`
                  : `→ ${t("schedule.direction.freeGrowth", "自由生长")}`}
              </Text>
            </View>

            {group.id !== "__none__" ? (
              timeStr !== "" && (
                <Text
                  style={[styles.daseinGroupMeta, { color: ac?.text3 || "#C7C7CC" }]}
                >
                  {t("schedule.direction.todayPresence", "今天 {{time}} · 占你 {{percent}}% 的存在", {
                    time: timeStr,
                    percent: pct,
                  })}
                </Text>
              )
            ) : (
              <Text
                style={[
                  styles.daseinGroupMeta,
                  styles.daseinGroupFreeMeta,
                  { color: ac?.text3 || "#C7C7CC" },
                ]}
              >
                {t(
                  "schedule.direction.freeGrowthHint",
                  "不急着命名，让方向从行动中自己长出来",
                )}
              </Text>
            )}

            {(() => {
              const timedIndexes = group.actions.reduce((indexes, action, index) => {
                if (hasActionTimeAnchor(action)) indexes.push(index);
                return indexes;
              }, []);
              const firstTimedIndex = timedIndexes[0] ?? -1;
              const lastTimedIndex = timedIndexes[timedIndexes.length - 1] ?? -1;

              return group.actions.map((action, index) => (
                <React.Fragment key={action.id}>
                  {index > 0 && <View style={styles.actionDivider} />}
                  {renderAction(action, {
                    showTimeAnchor: true,
                    isFirstTimeAnchor: index === firstTimedIndex,
                    isLastTimeAnchor: index === lastTimedIndex,
                  })}
                </React.Fragment>
              ));
            })()}
          </View>
        );
      })}
    </View>
  );
});

export default TidalDaseinGroupsView;

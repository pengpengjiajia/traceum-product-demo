import React from "react";
import { View, Text } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
import styles from "./DaseinView.styles";
import { hasActionTimeAnchor } from "../utils/actionTime";

const formatMinutes = (mins) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0) return m > 0 ? `${h}h${m}m` : `${h}h`;
  return m > 0 ? `${m}m` : "";
};

const TidalDaseinGroupsView = React.memo(function TidalDaseinGroupsView({
  daseinGroups,
  selectedActions,
  renderAction,
  ac,
  focusMinutesByPlan = {},
  onOpenPlanDetail,
}) {
  const { t } = useLanguage();

  return (
    <View>
      {daseinGroups.map((group, gi) => {
        return (
          <View
            key={group.id}
            style={{ marginBottom: gi < daseinGroups.length - 1 ? 16 : 0 }}
          >
            <Bounceable
              onPress={() => {
                if (group.id !== "__none__" && onOpenPlanDetail) {
                  onOpenPlanDetail({ id: group.id, title: group.title, type: "goal" });
                }
              }}
              contentStyle={styles.daseinGroupHeader}
              disabled={group.id === "__none__"}
            >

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
            </Bounceable>

            {group.id === "__none__" && (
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

              return group.actions.map((action, index) => {
                const focusMins = focusMinutesByPlan[action.id] || 0;
                const overrideDurationLabel = focusMins > 0 ? formatMinutes(focusMins) : "";
                return (
                  <React.Fragment key={action.id}>
                    {index > 0 && <View style={styles.actionDivider} />}
                    {renderAction(action, {
                      showTimeAnchor: true,
                      isFirstTimeAnchor: index === firstTimedIndex,
                      isLastTimeAnchor: index === lastTimedIndex,
                      overrideDurationLabel,
                    })}
                  </React.Fragment>
                );
              });
            })()}
          </View>
        );
      })}
    </View>
  );
});

export default TidalDaseinGroupsView;

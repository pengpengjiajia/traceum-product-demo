import React, { useMemo } from "react";
import { View, Text } from "react-native";
import { toMins } from "./breathing-timeline/BreathingTimeline.constants";

const formatMinutes = (mins) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0) return m > 0 ? `${h}h${m}m` : `${h}h`;
  return m > 0 ? `${m}m` : "";
};

const getActionMinutes = (action) => {
  if (!action.start_time || !action.end_time) return 0;
  return Math.max(0, toMins(action.end_time) - toMins(action.start_time));
};

const TidalDaseinGroupsView = React.memo(function TidalDaseinGroupsView({
  daseinGroups,
  selectedActions,
  renderAction,
  ac,
}) {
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
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 2,
                paddingHorizontal: 2,
              }}
            >
              <View
                style={{
                  width: 3,
                  height: 16,
                  borderRadius: 1.5,
                  backgroundColor:
                    group.id !== "__none__" ? group.soul?.color || "#007AFF" : "#E5E5EA",
                  marginRight: 8,
                }}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color:
                    group.id !== "__none__"
                      ? ac?.text1 || "#1C1C1E"
                      : ac?.text3 || "#8E8E93",
                  letterSpacing: -0.2,
                  flex: 1,
                }}
              >
                {group.id !== "__none__" ? `→ ${group.title}` : "→ 自由生长"}
              </Text>
              <View
                style={{
                  backgroundColor:
                    group.id !== "__none__"
                      ? `${group.soul?.color || "#007AFF"}15`
                      : ac?.isDark
                        ? "rgba(255,255,255,0.06)"
                        : "rgba(0,0,0,0.04)",
                  borderRadius: 8,
                  paddingHorizontal: 6,
                  paddingVertical: 1,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "600",
                    color:
                      group.id !== "__none__"
                        ? group.soul?.color || "#007AFF"
                        : ac?.text3 || "#8E8E93",
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {group.actions.length}
                </Text>
              </View>
            </View>

            {group.id !== "__none__" ? (
              timeStr !== "" && (
                <Text
                  style={{
                    fontSize: 10,
                    color: ac?.text3 || "#C7C7CC",
                    letterSpacing: 0.3,
                    paddingLeft: 13,
                    marginBottom: 6,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  今天 {timeStr} · 占你 {pct}% 的存在
                </Text>
              )
            ) : (
              <Text
                style={{
                  fontSize: 10,
                  color: ac?.text3 || "#C7C7CC",
                  letterSpacing: 0.3,
                  paddingLeft: 13,
                  marginBottom: 6,
                  fontStyle: "italic",
                }}
              >
                不急着命名，让方向从行动中自己长出来
              </Text>
            )}

            {group.actions.map((action) => renderAction(action))}
          </View>
        );
      })}
    </View>
  );
});

export default TidalDaseinGroupsView;

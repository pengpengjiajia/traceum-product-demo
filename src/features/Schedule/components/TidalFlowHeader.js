import React from "react";
import { View, Text, Animated } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import styles from "./DaseinView.styles";

const TidalFlowHeader = React.memo(function TidalFlowHeader({
  titleFade,
  displayedTitle,
  hasContextTitle,
  ac,
  toggleDaseinView,
  onStartFocus,
  isDaseinView,
  openDiaryTab,
  isDiaryView,
  diaryHintText,
  onNavigatePlanning,
}) {
  const modeLabel = isDaseinView ? "朝向" : "当下";
  const titleText = displayedTitle || modeLabel;

  return (
    <View style={[styles.sectionHeaderRow, { paddingHorizontal: 0, marginTop: 0, marginBottom: 6 }]}>
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          minHeight: 32,
        }}
      >
        {hasContextTitle ? (
          <Animated.Text
            style={{
              opacity: titleFade,
              fontSize: 15,
              lineHeight: 22,
              fontWeight: "600",
              color: ac?.text1 || "#1C1C1E",
              letterSpacing: 0,
            }}
            numberOfLines={1}
          >
            {titleText}
          </Animated.Text>
        ) : (
          <>
            <Bounceable
              onPress={toggleDaseinView}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 30 }}
            >
              <Animated.Text
                style={[
                  styles.sectionTitle,
                  {
                    opacity: titleFade,
                    color: ac?.text1 || "#1C1C1E",
                  },
                ]}
              >
                {titleText}
              </Animated.Text>
            </Bounceable>

            {isDaseinView ? (
              <Ionicons name="eye-outline" size={14} color="#AEAEB2" />
            ) : (
              <Bounceable
                onPress={onStartFocus}
                scaleTo={0.97}
                style={styles.focusTimerPill}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="hourglass-outline" size={14} color="#8E8E93" />
                <Text style={styles.focusTimerText}>00:00</Text>
              </Bounceable>
            )}
          </>
        )}
      </View>

      {!isDaseinView || hasContextTitle ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Bounceable
            onPress={openDiaryTab}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialCommunityIcons
              name={
                isDiaryView
                  ? "notebook-edit"
                  : diaryHintText && diaryHintText.trim().length > 0
                    ? "notebook-edit"
                    : "notebook-edit-outline"
              }
              size={22}
              color={isDiaryView ? ac.accent || ac.text1 : ac.text1}
            />
          </Bounceable>
        </View>
      ) : (
        <Bounceable
          onPress={onNavigatePlanning}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Ionicons name="compass-outline" size={22} color={ac.text2} />
            <Text style={{ fontSize: 13, color: ac.text3, letterSpacing: -0.2 }}>
              全景
            </Text>
          </View>
        </Bounceable>
      )}
    </View>
  );
});

export default TidalFlowHeader;

import React from "react";
import { View, Text, Animated } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import styles from "./DaseinView.styles";

const TidalFlowHeader = React.memo(function TidalFlowHeader({
  titleFade,
  displayedTitle,
  ac,
  toggleDaseinView,
  onStartFocus,
  isDaseinView,
  openDiaryTab,
  isDiaryView,
  diaryHintText,
  onNavigatePlanning,
}) {
  return (
    <View style={[styles.sectionHeaderRow, { paddingHorizontal: 0, marginTop: 0 }]}>
      <Animated.View
        style={{
          opacity: titleFade,
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          minHeight: 32,
        }}
      >
        {displayedTitle === "当下" ? (
          <>
            <Bounceable
              onPress={toggleDaseinView}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 30 }}
            >
              <Text style={[styles.sectionTitle, { color: ac?.text1 || "#1C1C1E" }]}>
                当下
              </Text>
            </Bounceable>
            <Bounceable
              onPress={onStartFocus}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="hourglass-outline" size={20} color="#AEAEB2" />
            </Bounceable>
          </>
        ) : displayedTitle === "朝向" ? (
          <>
            <Bounceable
              onPress={toggleDaseinView}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 30 }}
            >
              <Text style={[styles.sectionTitle, { color: ac?.text1 || "#1C1C1E" }]}>
                朝向
              </Text>
            </Bounceable>
            <Ionicons name="eye-outline" size={14} color="#AEAEB2" />
          </>
        ) : (
          <Text style={[styles.sectionTitle, { color: ac?.text1 || "#1C1C1E" }]}>
            {displayedTitle}
          </Text>
        )}
      </Animated.View>

      {!isDaseinView ? (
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

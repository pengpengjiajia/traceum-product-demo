import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import HabitLogsSection from "./HabitLogsSection";
import NotesList from "./NotesList";

export default function ItemNotesSection({
  status,
  headingStyle,
  accentColor,
  goToAddBio,
  habitDetails,
  showActionLogs,
  setShowActionLogs,
  expandedHabit,
  setExpandedHabit,
  combinedNotes,
  goToEditBio,
  mentionedDiaries,
  navigation,
}) {
  if (status === "待购买") {
    return null;
  }

  return (
    <View style={{ paddingHorizontal: 12, paddingTop: 6, paddingBottom: 20 }}>
      <SectionHeaderRow
        title={<Text style={[headingStyle, { marginBottom: 0 }]}>实体小记</Text>}
        style={{ marginBottom: 15 }}
        right={
          <InlineIconButton
            onPress={goToAddBio}
            icon="add-circle-outline"
            size={24}
            iconSize={24}
            color={accentColor}
          />
        }
      />

      <HabitLogsSection
        habitDetails={habitDetails}
        showActionLogs={showActionLogs}
        setShowActionLogs={setShowActionLogs}
        expandedHabit={expandedHabit}
        setExpandedHabit={setExpandedHabit}
      />

      <NotesList combinedNotes={combinedNotes} onEditNote={goToEditBio} />

      {mentionedDiaries.length > 0 && (
        <View style={{ marginTop: 20 }}>
          <SectionHeaderRow
            title={<Text style={[headingStyle, { marginBottom: 0 }]}>被提及</Text>}
            style={{ marginBottom: 10 }}
          />
          {mentionedDiaries
            .filter((diary) => diary.source_type === "thought")
            .map((thought) => (
              <Bounceable
                key={thought.id}
                scaleTo={0.97}
                onPress={() =>
                  navigation.navigate("BioDetail", {
                    bioItem: thought,
                    readOnly: true,
                  })
                }
                style={{
                  backgroundColor: "rgba(0,122,255,0.05)",
                  borderRadius: 20,
                  borderCurve: "continuous",
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: "rgba(0,122,255,0.15)",
                  padding: 12,
                  marginBottom: 8,
                  flexDirection: "row",
                  alignItems: "flex-start",
                }}
              >
                <Text style={{ fontSize: 15, marginRight: 8 }}>💭</Text>
                <View style={{ flex: 1 }}>
                  {thought.title ? (
                    <Text
                      style={{
                        fontSize: 13,
                        color: "#1C1C1E",
                        marginBottom: 2,
                      }}
                      numberOfLines={1}
                    >
                      {thought.title}
                    </Text>
                  ) : null}
                  {thought.content ? (
                    <Text
                      style={{
                        fontSize: 13,
                        color: "#8E8E93",
                        lineHeight: 18,
                      }}
                      numberOfLines={2}
                    >
                      {thought.content.replace(/@[^\s@]+/g, "").trim()}
                    </Text>
                  ) : null}
                  <Text
                    style={{ fontSize: 11, color: "#8E8E93", marginTop: 4 }}
                  >
                    来自「想法」{thought.date || ""}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={14}
                  color="rgba(99,102,241,0.4)"
                  style={{ marginTop: 2 }}
                />
              </Bounceable>
            ))}
        </View>
      )}
    </View>
  );
}

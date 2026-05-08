import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import { useLanguage } from "@shared/i18n";
import { HOME_TEXT, READING } from "@shared/theme";
import { ENTITY_DETAIL_SPACING } from "../screens/AddItemScreen.styles";
import HabitLogsSection from "./HabitLogsSection";
import NotesList from "./NotesList";

const COLORS = {
  primaryText: "#1C1C1E",
  secondaryText: "#8E8E93",
};

const getMentionKey = (thought, index) => {
  if (thought?.id !== undefined && thought?.id !== null && thought?.id !== "") {
    return `mention:${thought.id}`;
  }
  return [
    "mention",
    thought?.date || "no-date",
    thought?.title || "untitled",
    thought?.content || "",
    index,
  ].join(":");
};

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
  const { t } = useLanguage();

  if (status === "待购买") {
    return null;
  }

  const thoughtMentions = mentionedDiaries.filter(
    (diary) => diary.source_type === "thought",
  );

  return (
    <View
      style={{
        paddingHorizontal: ENTITY_DETAIL_SPACING.sectionX,
        paddingTop: 6,
        paddingBottom: 4,
      }}
    >
      <SectionHeaderRow
        title={
          <Text style={[headingStyle, { marginBottom: 0 }]}>
            {t("warehouse.detail.entityNotes", "实体小记")}
          </Text>
        }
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

      {thoughtMentions.length > 0 && (
        <View style={{ marginTop: 20 }}>
          <SectionHeaderRow
            title={
              <Text style={[headingStyle, { marginBottom: 0 }]}>
                {t("warehouse.detail.mentioned", "被提及")}
              </Text>
            }
            style={{ marginBottom: 10 }}
          />
          {thoughtMentions.map((thought, index) => (
            <Bounceable
              key={getMentionKey(thought, index)}
              onPress={() =>
                navigation.navigate("BioDetail", {
                  bioItem: thought,
                  readOnly: true,
                })
              }
              style={styles.mentionCard}
            >
              <View style={styles.mentionCardRow}>
                <View style={styles.mentionContentColumn}>
                  <View style={styles.mentionHeaderRow}>
                    <View style={styles.mentionTitleRow}>
                      <Text style={styles.mentionTitleText} numberOfLines={1}>
                        {thought.title || t("warehouse.detail.mentioned", "被提及")}
                      </Text>
                    </View>
                    <Text style={styles.mentionDateText}>{thought.date}</Text>
                  </View>

                  <Text
                    style={styles.mentionBodyText}
                    numberOfLines={3}
                  >
                    {(thought.content || "").replace(/@[^\s@]+/g, "").trim()}
                  </Text>
                </View>
              </View>
            </Bounceable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  mentionCard: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#FFF",
    borderRadius: 20,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#EEE",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  mentionCardRow: {
    flexDirection: "row",
  },
  mentionContentColumn: {
    flex: 1,
  },
  mentionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  mentionTitleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 10,
  },
  mentionTitleText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: COLORS.primaryText,
    letterSpacing: 0,
    marginRight: 6,
    flexShrink: 1,
  },
  mentionDateText: {
    ...HOME_TEXT.caption,
    color: COLORS.secondaryText,
    fontVariant: ["tabular-nums"],
  },
  mentionBodyText: {
    fontSize: 13,
    lineHeight: 21,
    fontWeight: "500",
    color: READING.body.color,
    letterSpacing: 0,
  },
});

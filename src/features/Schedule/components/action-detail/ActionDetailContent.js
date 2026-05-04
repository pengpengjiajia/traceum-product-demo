import React from "react";
import { Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import ScheduleCenteredDetailCard from "../ScheduleCenteredDetailCard";
import ActionDetailLinkedEntitiesSection from "./ActionDetailLinkedEntitiesSection";
import ActionDetailScheduleSection from "./ActionDetailScheduleSection";
import ActionDetailSummarySection from "./ActionDetailSummarySection";

const normalizeActionText = (value) => {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(/<[^>]*>/g, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) =>
      line
        .replace(/^#{1,6}\s*/, "")
        .replace(/^>\s*/, "")
        .replace(/^[-*+]\s+/, "")
        .replace(/^\d+[.)]\s+/, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_~`]/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .join(" ")
    .trim();
};

const ActionDetailContent = ({ detail }) => {
  const {
    ac,
    styles,
    habit,
    linkedItems,
    onUpdate,
    isCreateMode,
    isEditingTitle,
    setIsEditingTitle,
    titleInput,
    setTitleInput,
    createLinkedItems,
    createNote,
    showUnitPicker,
    setShowUnitPicker,
    localHabit,
    content,
    displayParent,
    handleSaveTitle,
    handleOpenThoughtTemplate,
    setPickerMode,
    setShowContextPicker,
  } = detail;

  const linkedEntityList = isCreateMode ? createLinkedItems : linkedItems;
  const actionText = normalizeActionText(isCreateMode ? createNote : content);
  const hasActionText = actionText.length > 0;
  const breadcrumbColor = displayParent ? ac.text2 : ac.text1;
  const hasLinkedEntityUnit = linkedEntityList.some(
    (item) => typeof item.link_unit === "string" && item.link_unit.trim().length > 0,
  );

  return (
    <ScheduleCenteredDetailCard
      cardStyle={[
        styles.card,
        {
          backgroundColor: ac.cardBg,
          borderColor: ac.cardBorder,
          marginTop: 0,
        },
      ]}
      contentContainerStyle={styles.cardScrollContent}
    >
      {isEditingTitle || isCreateMode ? (
        <TextInput
          style={styles.titleInput}
          value={titleInput}
          onChangeText={setTitleInput}
          autoFocus={isEditingTitle}
          onBlur={handleSaveTitle}
          onSubmitEditing={handleSaveTitle}
          returnKeyType="done"
          placeholder="输入行动名称..."
          placeholderTextColor="#C7C7CC"
        />
      ) : (
        <Bounceable onPress={() => setIsEditingTitle(true)}>
          <Text style={styles.titleText}>{localHabit?.title || titleInput}</Text>
        </Bounceable>
      )}

      <Bounceable
        onPress={() => {
          setPickerMode("context");
          setShowContextPicker(true);
        }}
        contentStyle={styles.breadcrumbRow}
      >
        <Ionicons
          name="flag-outline"
          size={13}
          color={breadcrumbColor}
        />
        <Text
          style={[styles.breadcrumbLabel, { color: breadcrumbColor }]}
          numberOfLines={1}
        >
          {displayParent ? displayParent.title : "关联个人项目"}
        </Text>
        <Ionicons
          name="chevron-forward"
          size={12}
          color={ac.text3}
          style={styles.breadcrumbChevron}
        />
      </Bounceable>

      {!isCreateMode && habit?._visionTitle && (
        <View style={styles.rootsPathRow}>
          <Text style={styles.rootsPathText} numberOfLines={1}>
            🎯 {habit._visionTitle}
            {displayParent ? ` → 📂 ${displayParent.title}` : ""}
            {` → ${localHabit?.title || habit?.title}`}
          </Text>
        </View>
      )}

      <View style={styles.sectionDivider} />

      <ActionDetailScheduleSection detail={detail} />

      {!hasLinkedEntityUnit && <ActionDetailSummarySection detail={detail} />}

      <Bounceable
        disabled={isCreateMode}
        onPress={handleOpenThoughtTemplate}
        contentStyle={styles.actionPlainTextBox}
      >
        <Ionicons
          name="document-text-outline"
          size={18}
          color={ac.text3}
          style={styles.actionPlainTextIcon}
        />
        <Text style={styles.actionPlainTextLabel}>备注</Text>
        <Text
          style={[styles.actionPlainText, { color: hasActionText ? ac.text2 : ac.text3 }]}
          numberOfLines={1}
        >
          {hasActionText ? actionText : "添加备注"}
        </Text>
        {!isCreateMode && (
          <Ionicons
            name="chevron-forward"
            size={15}
            color={ac.text3}
            style={styles.actionPlainTextChevron}
          />
        )}
      </Bounceable>

      <ActionDetailLinkedEntitiesSection
        ac={ac}
        styles={styles}
        linkedEntityList={linkedEntityList}
        isCreateMode={isCreateMode}
        setPickerMode={setPickerMode}
        setShowContextPicker={setShowContextPicker}
        showUnitPicker={showUnitPicker}
        setShowUnitPicker={setShowUnitPicker}
        habit={habit}
        onUpdate={onUpdate}
      />
    </ScheduleCenteredDetailCard>
  );
};

export default React.memo(ActionDetailContent);

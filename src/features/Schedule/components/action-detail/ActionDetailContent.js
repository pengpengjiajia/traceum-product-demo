import React from "react";
import { Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import ScheduleCenteredDetailCard from "../ScheduleCenteredDetailCard";
import ScheduleThoughtPreviewCard from "../ScheduleThoughtPreviewCard";
import ActionDetailLinkedEntitiesSection from "./ActionDetailLinkedEntitiesSection";
import ActionDetailScheduleSection from "./ActionDetailScheduleSection";
import ActionDetailSummarySection from "./ActionDetailSummarySection";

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
          color={displayParent ? ac.text3 : ac.tint}
        />
        <Text
          style={[styles.breadcrumbLabel, { color: displayParent ? ac.text3 : ac.tint }]}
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

      <ScheduleThoughtPreviewCard
        ac={ac}
        content={isCreateMode ? createNote : content}
        onPress={!isCreateMode ? handleOpenThoughtTemplate : undefined}
        style={styles.thoughtPreviewCard}
      />

      <View style={styles.sectionDivider} />

      <ActionDetailScheduleSection detail={detail} />

      <ActionDetailSummarySection detail={detail} />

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

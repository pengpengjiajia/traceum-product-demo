import React from "react";
import { Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
import ScheduleCenteredDetailCard from "../ScheduleCenteredDetailCard";
import ActionDetailLinkedEntitiesSection from "./ActionDetailLinkedEntitiesSection";
import ActionDetailScheduleSection from "./ActionDetailScheduleSection";
import { SCHEDULE_DETAIL_CARD_SPACING } from "../scheduleDetailSpacing";
import ActionMomentHistory from "./ActionMomentHistory";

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
  const { t } = useLanguage();
  const [isTitleFocused, setIsTitleFocused] = React.useState(false);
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
    setCreateLinkedItems,
    createNote,
    showUnitPicker,
    setShowUnitPicker,
    localHabit,
    content,
    images,
    displayParent,
    handleSaveTitle,
    handleOpenThoughtTemplate,
    setPickerMode,
    setShowContextPicker,
  } = detail;

  const linkedEntityList = isCreateMode ? createLinkedItems : linkedItems;
  const actionText = normalizeActionText(isCreateMode ? createNote : content);
  const hasActionImages = Array.isArray(images) && images.length > 0;
  const hasActionText = actionText.length > 0 || hasActionImages;
  const breadcrumbColor = displayParent ? ac.text2 : ac.text1;
  const titlePlaceholder = t("planning.detail.actionNamePlaceholder", "输入行动名称...");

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
          onFocus={() => setIsTitleFocused(true)}
          onBlur={() => {
            setIsTitleFocused(false);
            handleSaveTitle();
          }}
          onSubmitEditing={handleSaveTitle}
          returnKeyType="done"
          placeholder={isTitleFocused && !titleInput ? "" : titlePlaceholder}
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
          {displayParent
            ? displayParent.title
            : t("planning.detail.linkedPersonalProject", "关联个人项目")}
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

      <Bounceable
        onPress={handleOpenThoughtTemplate}
        contentStyle={styles.actionPlainTextBox}
      >
        <Ionicons
          name="document-text-outline"
          size={SCHEDULE_DETAIL_CARD_SPACING.rowIconSize}
          color={ac.text3}
          style={styles.actionPlainTextIcon}
        />
        <Text style={styles.actionPlainTextLabel}>
          {t("planning.detail.note", "备注")}
        </Text>
        <Text
          style={[styles.actionPlainText, { color: hasActionText ? ac.text2 : ac.text3 }]}
          numberOfLines={1}
        >
          {actionText || (hasActionImages
            ? t("planning.detail.noteWithImages", "已添加备注")
            : t("planning.detail.addNote", "添加备注"))}
        </Text>
        <Ionicons
          name="chevron-forward"
          size={SCHEDULE_DETAIL_CARD_SPACING.rowChevronSize}
          color={ac.text3}
          style={styles.actionPlainTextChevron}
        />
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
        setCreateLinkedItems={setCreateLinkedItems}
        onUpdate={onUpdate}
      />

      {!isCreateMode && habit?.id ? (
        <ActionMomentHistory actionId={habit.id} ac={ac} />
      ) : null}
    </ScheduleCenteredDetailCard>
  );
};

export default React.memo(ActionDetailContent);

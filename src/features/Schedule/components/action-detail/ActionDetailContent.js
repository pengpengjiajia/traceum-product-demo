import React from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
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
    showUnitPicker,
    setShowUnitPicker,
    localHabit,
    displayParent,
    handleSaveTitle,
    setPickerMode,
    setShowContextPicker,
  } = detail;

  const linkedEntityList = isCreateMode ? createLinkedItems : linkedItems;

  return (
    <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
      <View
        style={[
          styles.card,
          {
            marginTop: 0,
            backgroundColor: ac.modalBg,
            borderColor: ac.isDark ? ac.cardBorder : "rgba(0,0,0,0.04)",
          },
        ]}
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
      </View>
    </ScrollView>
  );
};

export default React.memo(ActionDetailContent);

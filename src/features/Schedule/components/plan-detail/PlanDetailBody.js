import React from "react";
import { View, Text, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import DisclosureRow from "@shared/components/ui/DisclosureRow";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import HabitItem from "@shared/components/domain/HabitItem";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import { useLanguage } from "@shared/i18n";
import { formatCompletedActionCount } from "@shared/i18n/domainLabels";
import ScheduleCenteredDetailCard from "../ScheduleCenteredDetailCard";
import SchedulePlanPeriodSection from "../SchedulePlanPeriodSection";
import ScheduleThoughtPreviewCard from "../ScheduleThoughtPreviewCard";

const PlanDetailBody = ({
  ac,
  styles,
  title,
  isEditing,
  onChangeTitle,
  onSaveTitle,
  onBeginTitleEdit,
  currentGoal,
  content,
  onOpenGoalPicker,
  onOpenThoughtTemplate,
  plan,
  startDate,
  endDate,
  showDateSection,
  onToggleDateSection,
  onOpenCalendar,
  progressPercent,
  checkedHabits,
  activeHabits,
  visibleHabits,
  archivedHabits,
  isHistoryVisible,
  onToggleHistory,
  onAddHabit,
  onUpgradeHabit,
  onCheckInHabit,
  onHabitPress,
}) => {
  const { t } = useLanguage();

  return (
    <ScheduleCenteredDetailCard
      cardStyle={[styles.card, { borderColor: ac.cardBorder }]}
      contentContainerStyle={styles.cardScrollContent}
    >
      {isEditing ? (
        <TextInput
          style={styles.titleInput}
          value={title}
          onChangeText={onChangeTitle}
          autoFocus
          onBlur={onSaveTitle}
          onSubmitEditing={onSaveTitle}
          returnKeyType="done"
        />
      ) : (
        <Bounceable onPress={onBeginTitleEdit}>
          <Text style={styles.titleText}>{title}</Text>
        </Bounceable>
      )}

      <DisclosureRow
        onPress={onOpenGoalPicker}
        icon="flag-outline"
        iconSize={13}
        iconColor={currentGoal ? ac.text2 : ac.text1}
        title={
          currentGoal
            ? currentGoal.title
            : t("planning.detail.linkedGoalStandalone", "关联长期目标 (独立项目)")
        }
        titleStyle={[styles.goalLinkText, { color: currentGoal ? ac.text2 : ac.text1 }]}
        chevronColor={ac.text3}
        chevronSize={12}
        chevronStyle={styles.goalLinkChevron}
        style={styles.goalLink}
      />

      <SchedulePlanPeriodSection
        ac={ac}
        startDate={startDate}
        endDate={endDate}
        expanded={showDateSection}
        onToggle={onToggleDateSection}
        onPressStart={() => onOpenCalendar("start")}
        onPressEnd={() => onOpenCalendar("end")}
        withBottomBorder={false}
      />

      <View style={styles.divider} />

      <ScheduleThoughtPreviewCard
        ac={ac}
        content={content}
        onPress={onOpenThoughtTemplate}
      />

      <View style={styles.divider} />

      <View>
        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>
            {t("planning.detail.currentProgress", "当前进度")}
          </Text>
          <Text style={styles.progressValue}>{progressPercent}%</Text>
        </View>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
        </View>
        <Text style={styles.progressMeta}>
          {formatCompletedActionCount(t, checkedHabits, activeHabits)}
        </Text>
      </View>

      <View style={styles.divider} />

      <SectionHeaderRow
        icon="list-outline"
        iconSize={18}
        iconColor={ac.text2}
        iconStyle={styles.sectionHeaderIcon}
        title={t("planning.detail.linkedActionsProgress", "关联行动 ({{completed}}/{{total}})", {
          completed: checkedHabits,
          total: activeHabits,
        })}
        titleStyle={[styles.planSectionTitle, { marginLeft: 0 }]}
        style={styles.planSectionHeader}
        right={
          <InlineIconButton
            onPress={() => onAddHabit(plan.id)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            icon="add"
            size={24}
            iconSize={20}
            color={ac.text3}
          />
        }
      />

      {visibleHabits.length === 0 && archivedHabits.length === 0 ? (
        <EmptyStateBlock
          title={t("planning.detail.noDailyActions", "暂无日常行动")}
          hint={t("planning.detail.goodProcessHint", "好的过程决定好的结果")}
          style={[styles.emptyState, { paddingHorizontal: 0 }]}
          titleStyle={[styles.emptyText, { marginTop: 0 }]}
          hintStyle={styles.emptySubText}
        />
      ) : (
        visibleHabits.map((habit) => (
          <HabitItem
            key={habit.id}
            habit={habit}
            onUpgrade={onUpgradeHabit}
            onCheckIn={onCheckInHabit}
            onPress={onHabitPress}
          />
        ))
      )}

      {archivedHabits.length > 0 && (
        <View style={styles.archivedSection}>
          <DisclosureRow
            onPress={onToggleHistory}
            title={t("planning.detail.archivedWithCount", "已完结 ({{count}})", {
              count: archivedHabits.length,
            })}
            titleStyle={styles.archivedTitle}
            expanded={isHistoryVisible}
            chevronColor={ac.text3}
            style={styles.archivedToggle}
          />
          {isHistoryVisible &&
            archivedHabits.map((habit) => (
              <Bounceable
                key={habit.id}
                style={[
                  styles.habitCard,
                  styles.archivedHabitCard,
                  { backgroundColor: ac.divider },
                ]}
                onPress={() => onHabitPress && onHabitPress(habit)}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={24}
                  color={ac.text2}
                  style={styles.archivedHabitIcon}
                />
                <Text
                  style={[
                    styles.habitTitle,
                    styles.archivedHabitTitle,
                    { color: ac.text2 },
                  ]}
                >
                  {habit.title}
                </Text>
              </Bounceable>
            ))}
        </View>
      )}
    </ScheduleCenteredDetailCard>
  );
};

export default React.memo(PlanDetailBody);

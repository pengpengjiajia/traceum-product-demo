import React from "react";
import { View, Text, ScrollView, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import DisclosureRow from "@shared/components/ui/DisclosureRow";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import HabitItem from "@shared/components/domain/HabitItem";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";

const PlanDetailBody = ({
  ac,
  styles,
  title,
  isEditing,
  onChangeTitle,
  onSaveTitle,
  currentGoal,
  onOpenGoalPicker,
  rootThought,
  onOpenRootThought,
  plan,
  dateRange,
  onOpenWhiteboard,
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
  return (
    <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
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
        <Text style={styles.titleText}>{title}</Text>
      )}

      <DisclosureRow
        onPress={onOpenGoalPicker}
        icon="flag-outline"
        iconSize={13}
        iconColor={currentGoal ? ac.text3 : ac.tint}
        title={currentGoal ? currentGoal.title : "关联长期目标 (独立项目)"}
        titleStyle={[styles.goalLinkText, { color: currentGoal ? ac.text3 : ac.tint }]}
        chevronColor={ac.text3}
        chevronSize={12}
        chevronStyle={styles.goalLinkChevron}
        style={styles.goalLink}
      />

      {rootThought && (
        <Bounceable onPress={onOpenRootThought} style={styles.rootThoughtPill}>
          <Text style={styles.rootThoughtEmoji}>🌱</Text>
          <Text style={styles.rootThoughtLabel}>根</Text>
          <Text style={[styles.rootThoughtTitle, { color: ac.text2 }]} numberOfLines={1}>
            {rootThought.title || "未命名想法"}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={12}
            color={ac.text3}
            style={styles.rootThoughtChevron}
          />
        </Bounceable>
      )}

      <View style={[styles.card, { borderColor: ac.cardBorder }]}>
        <Bounceable onPress={onOpenWhiteboard} style={styles.thoughtsContainer}>
          <View style={styles.thoughtsHeader}>
            <Ionicons
              name={plan.parent_id ? "map-outline" : "sparkles"}
              size={14}
              color={plan.parent_id ? "#6366F1" : "#D97706"}
              style={styles.thoughtsHeaderIcon}
            />
            <Text style={[styles.thoughtsTitle, plan.parent_id && { color: "#007AFF" }]}>
              思考与规划
            </Text>
            <Ionicons
              name="chevron-forward"
              size={14}
              color={ac.text3}
              style={styles.thoughtsChevron}
            />
          </View>
          <Text
            style={[
              styles.thoughtsContent,
              plan.parent_id && { color: "#007AFF", opacity: 0.6 },
            ]}
            numberOfLines={1}
          >
            {plan.parent_id
              ? `进入「${currentGoal?.title || "目标"}」所属规划空间 →`
              : "进入统一规划空间 →"}
          </Text>
        </Bounceable>

        <View style={styles.divider} />

        <View style={styles.dateSection}>
          <View style={styles.dateSectionMeta}>
            <Bounceable
              style={styles.iconBox}
              onPress={() => isEditing && onOpenCalendar("start")}
            >
              <Ionicons name="calendar-clear-outline" size={18} color={ac.text2} />
            </Bounceable>
            <View style={styles.dateMeta}>
              <Text style={styles.dateSectionLabel}>计划周期</Text>
              <Text style={[styles.dateTextMain, { color: ac.text1 }]}>{dateRange}</Text>
            </View>
          </View>
          <Bounceable
            onPress={() => isEditing && onOpenCalendar("end")}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="chevron-forward" size={16} color={ac.text3} />
          </Bounceable>
        </View>

        <View style={styles.divider} />

        <View>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>当前进度</Text>
            <Text style={styles.progressValue}>{progressPercent}%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
          </View>
          <Text style={styles.progressMeta}>
            {checkedHabits}/{activeHabits} 个行动已完成
          </Text>
        </View>

        <View style={styles.divider} />

        <SectionHeaderRow
          icon="bicycle-outline"
          iconSize={20}
          iconColor={ac.text1}
          title={`关联行动 (${checkedHabits}/${activeHabits})`}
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
            title="暂无日常行动"
            hint="好的过程决定好的结果"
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
              title={`已完结 (${archivedHabits.length})`}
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
      </View>
    </ScrollView>
  );
};

export default React.memo(PlanDetailBody);

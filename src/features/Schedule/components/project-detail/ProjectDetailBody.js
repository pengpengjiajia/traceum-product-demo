import React from "react";
import { View, Text } from "react-native";
import DisclosureRow from "@shared/components/ui/DisclosureRow";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import HabitItem from "@shared/components/domain/HabitItem";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import ScheduleCenteredDetailCard from "../ScheduleCenteredDetailCard";
import SchedulePlanPeriodSection from "../SchedulePlanPeriodSection";
import ScheduleThoughtPreviewCard from "../ScheduleThoughtPreviewCard";

const ProjectDetailBody = ({ detail }) => {
  const {
    ac,
    styles,
    project,
    goal,
    stage,
    status,
    stats,
    actions,
    localStartDate,
    localEndDate,
    showDateSection,
    themeColor,
    onOpenHabit,
    handleOpenThoughtTemplate,
    handleGoalSelect,
    handleCreateAction,
    handleLinkExistingAction,
    handleHabitCheckIn,
    setShowDateSection,
    setIsEditingStartDate,
    setIsEditingEndDate,
  } = detail;

  return (
    <ScheduleCenteredDetailCard
      cardStyle={styles.card}
      contentContainerStyle={styles.cardScrollContent}
    >
      <View style={styles.projectHero}>
        <Text style={styles.projectTitle} numberOfLines={2}>
          {project.title}
        </Text>
        {project.status !== "in_progress" && (
          <View style={[styles.statusPill, { backgroundColor: status.bg }]}>
            <Text style={[styles.statusText, { color: status.color }]}>
              {status.label}
            </Text>
          </View>
        )}
      </View>

      <DisclosureRow
        onPress={handleGoalSelect}
        icon="flag-outline"
        iconSize={13}
        iconColor={goal || stage ? ac.text2 : ac.text1}
        title={
          goal || stage
            ? `${goal ? goal.title : "未命名目标"}${stage ? ` / ${stage.title}` : ""}`
            : "关联长期目标 (独立项目)"
        }
        titleStyle={[
          styles.projectPathText,
          { color: goal || stage ? ac.text2 : ac.text1 },
        ]}
        chevronColor={ac.text3}
        chevronSize={12}
        style={styles.projectPathRow}
      />

      <ScheduleThoughtPreviewCard
        ac={ac}
        content={project.content}
        onPress={handleOpenThoughtTemplate}
        style={styles.thoughtPreviewCard}
      />

      <View style={styles.divider} />

      <SchedulePlanPeriodSection
        ac={ac}
        startDate={localStartDate}
        endDate={localEndDate}
        expanded={showDateSection}
        onToggle={() => setShowDateSection((value) => !value)}
        onPressStart={() => setIsEditingStartDate(true)}
        onPressEnd={() => setIsEditingEndDate(true)}
        withBottomBorder={false}
      />

      <View style={styles.divider} />

      <View>
        <View style={styles.progressHeader}>
          <Text style={styles.sectionLabel}>当前进度</Text>
          <Text style={styles.percentText}>{stats.percent}%</Text>
        </View>
        <View style={styles.progressBarBg}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${stats.percent}%`, backgroundColor: themeColor },
            ]}
          />
        </View>
        <Text style={styles.progressDetailText}>
          {stats.completed}/{stats.total} 个行动已完成
        </Text>
      </View>

      <View style={styles.divider} />

      <SectionHeaderRow
        icon="bicycle-outline"
        iconSize={20}
        iconColor={ac.text1}
        title={`关联行动 (${stats.completed}/${stats.total})`}
        titleStyle={[styles.planSectionTitle, { marginLeft: 0 }]}
        style={styles.planSectionHeader}
        right={
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <InlineIconButton
              onPress={handleLinkExistingAction}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              icon="link-outline"
              size={24}
              iconSize={20}
              color={ac.text3}
              style={{ marginRight: 8 }}
            />
            <InlineIconButton
              onPress={handleCreateAction}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              icon="add"
              size={24}
              iconSize={20}
              color="#007AFF"
            />
          </View>
        }
      />

      {actions.length === 0 ? (
        <EmptyStateBlock
          title="暂无行动"
          style={[styles.emptyContainer, { paddingHorizontal: 0 }]}
          titleStyle={[styles.emptyText, { marginTop: 0 }]}
        />
      ) : (
        actions.map((item) => (
          <HabitItem
            key={item.id}
            habit={item}
            onCheckIn={handleHabitCheckIn}
            onPress={() => onOpenHabit && onOpenHabit(item)}
          />
        ))
      )}
    </ScheduleCenteredDetailCard>
  );
};

export default React.memo(ProjectDetailBody);

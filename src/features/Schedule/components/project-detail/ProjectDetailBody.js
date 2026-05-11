import React from "react";
import { View, Text, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import DisclosureRow from "@shared/components/ui/DisclosureRow";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import { useLanguage } from "@shared/i18n";
import ScheduleCenteredDetailCard from "../ScheduleCenteredDetailCard";
import SchedulePlanPeriodSection from "../SchedulePlanPeriodSection";
import { SCHEDULE_DETAIL_CARD_SPACING } from "../scheduleDetailSpacing";
import ProjectActionRow from "./ProjectActionRow";
import { getTodayDate } from "@shared/utils/date";

const ENDED_STATUSES = new Set(["done", "farewell", "completed"]);

const normalizePreviewText = (value) => {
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

const getStageDisplayTitle = (stageTitle, t) => {
  if (!stageTitle) {
    return "";
  }
  return stageTitle === "默认阶段"
    ? t("planning.detail.defaultStage", "默认阶段")
    : stageTitle;
};

const ProjectDetailBody = ({ detail }) => {
  const { t } = useLanguage();
  const {
    ac,
    styles,
    project,
    title,
    isEditingTitle,
    goal,
    stage,
    statusKey,
    status,
    stats,
    actions,
    localStartDate,
    localEndDate,
    showDateSection,
    themeColor,
    onOpenHabit,
    handleOpenThoughtTemplate,
    setLocalTitle,
    setIsEditingTitle,
    handleSaveTitle,
    handleGoalSelect,
    handleCreateAction,
    handleLinkExistingAction,
    setShowDateSection,
    setIsEditingStartDate,
    setIsEditingEndDate,
  } = detail;

  const projectNoteText = normalizePreviewText(project.content);
  const hasProjectNote = projectNoteText.length > 0;
  const stageDisplayTitle = getStageDisplayTitle(stage?.title, t);

  return (
    <ScheduleCenteredDetailCard
      cardStyle={styles.card}
      contentContainerStyle={styles.cardScrollContent}
    >
      <View style={styles.projectHero}>
        {isEditingTitle ? (
          <TextInput
            style={styles.projectTitleInput}
            value={title}
            onChangeText={setLocalTitle}
            autoFocus
            onBlur={handleSaveTitle}
            onSubmitEditing={handleSaveTitle}
            returnKeyType="done"
            placeholder={t("planning.detail.projectNamePlaceholder", "输入项目名称...")}
            placeholderTextColor={ac.text3}
          />
        ) : (
          <Bounceable onPress={() => setIsEditingTitle(true)}>
            <Text style={styles.projectTitle} numberOfLines={2}>
              {title || project.title}
            </Text>
          </Bounceable>
        )}
        {statusKey !== "in_progress" && (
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
            ? `${goal ? goal.title : t("planning.detail.unnamedGoal", "未命名目标")}${stageDisplayTitle ? ` / ${stageDisplayTitle}` : ""}`
            : t(
                "planning.detail.linkedGoalStandalone",
                "关联长期目标 (独立项目)",
              )
        }
        titleStyle={[
          styles.projectPathText,
          { color: goal || stage ? ac.text2 : ac.text1 },
        ]}
        chevronColor={ac.text3}
        chevronSize={12}
        style={styles.projectPathRow}
      />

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

      <Bounceable
        onPress={handleOpenThoughtTemplate}
        contentStyle={styles.projectNoteRow}
      >
        <Ionicons
          name="document-text-outline"
          size={SCHEDULE_DETAIL_CARD_SPACING.rowIconSize}
          color={ac.text3}
          style={styles.projectNoteIcon}
        />
        <Text style={styles.projectNoteLabel}>
          {t("planning.detail.note", "备注")}
        </Text>
        <Text
          style={[
            styles.projectNoteText,
            { color: hasProjectNote ? ac.text2 : ac.text3 },
          ]}
          numberOfLines={1}
        >
          {hasProjectNote ? projectNoteText : t("planning.detail.addNote", "添加备注")}
        </Text>
        <Ionicons
          name="chevron-forward"
          size={SCHEDULE_DETAIL_CARD_SPACING.rowChevronSize}
          color={ac.text3}
          style={styles.projectNoteChevron}
        />
      </Bounceable>

      <View style={styles.divider} />

      <View>
        <View style={styles.progressHeader}>
          <Text style={styles.sectionLabel}>
            {t("planning.detail.currentProgress", "当前进度")}
          </Text>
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
          {t("planning.detail.completionTimes", "{{completed}}/{{total}} 次已完成", {
            completed: stats.completed,
            total: stats.total,
          })}
        </Text>
      </View>

      <View style={styles.divider} />

      <SectionHeaderRow
        icon="list-outline"
        iconSize={18}
        iconColor={ac.text2}
        iconStyle={styles.sectionHeaderIcon}
        title={t("planning.detail.linkedActionsWithCount", "关联行动 ({{count}})", {
          count: actions.length,
        })}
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
              color={ac.text3}
            />
          </View>
        }
      />

      {actions.length === 0 ? (
        <EmptyStateBlock
          title={t("planning.detail.noActions", "暂无行动")}
          style={[styles.emptyContainer, { paddingHorizontal: 0 }]}
          titleStyle={[styles.emptyText, { marginTop: 0 }]}
        />
      ) : (() => {
        const today = getTodayDate();
        const activeActions = [];
        const endedActions = [];
        actions.forEach((item) => {
          const endDate = item.end_date ? String(item.end_date).trim() : "";
          const isEnded = endDate && endDate < today && !ENDED_STATUSES.has(item.status);
          if (isEnded) {
            endedActions.push(item);
          } else {
            activeActions.push(item);
          }
        });
        return (
          <>
            {activeActions.map((item) => (
              <ProjectActionRow
                key={item.id}
                action={item}
                styles={styles}
                onPress={() => onOpenHabit && onOpenHabit(item)}
              />
            ))}
            {endedActions.length > 0 && (
              <>
                <View style={styles.endedActionsDivider}>
                  <Text style={styles.endedActionsLabel}>
                    {t("planning.detail.endedActions", "已结束")}
                  </Text>
                  <Text style={styles.endedActionsCount}>
                    {endedActions.length}
                  </Text>
                </View>
                {endedActions.map((item) => (
                  <ProjectActionRow
                    key={item.id}
                    action={item}
                    styles={styles}
                    onPress={() => onOpenHabit && onOpenHabit(item)}
                  />
                ))}
              </>
            )}
          </>
        );
      })()}
    </ScheduleCenteredDetailCard>
  );
};

export default React.memo(ProjectDetailBody);

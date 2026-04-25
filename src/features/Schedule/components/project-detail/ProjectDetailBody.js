import React from "react";
import { View, Text, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import DisclosureRow from "@shared/components/ui/DisclosureRow";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import HabitItem from "@shared/components/domain/HabitItem";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";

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
    themeColor,
    onOpenHabit,
    handleOpenWhiteboard,
    handleGoalSelect,
    handleCreateAction,
    handleLinkExistingAction,
    handleHabitCheckIn,
    setIsEditingStartDate,
    setIsEditingEndDate,
  } = detail;

  return (
    <ScrollView
      style={styles.content}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 20 }}
    >
      <View style={{ alignItems: "center", marginBottom: 6 }}>
        <Text
          style={{
            fontSize: 20,
            fontWeight: "600",
            color: ac.text1,
            textAlign: "center",
            letterSpacing: -0.3,
            lineHeight: 28,
          }}
        >
          {project.title}
        </Text>
        {project.status !== "in_progress" && (
          <View style={[styles.statusPill, { backgroundColor: status.bg, marginTop: 8 }]}>
            <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
          </View>
        )}
      </View>

      <DisclosureRow
        onPress={handleGoalSelect}
        icon="flag-outline"
        iconSize={13}
        iconColor={goal || stage ? "#999" : "#007AFF"}
        title={
          goal || stage
            ? `${goal ? goal.title : "未命名目标"}${stage ? ` / ${stage.title}` : ""}`
            : "关联长期目标 (独立项目)"
        }
        titleStyle={{
          fontSize: 13,
          color: goal || stage ? "#999" : "#007AFF",
        }}
        chevronColor="#CCC"
        chevronSize={12}
        style={{
          marginBottom: 16,
        }}
      />

      <View style={styles.card}>
        <Bounceable onPress={handleOpenWhiteboard} style={styles.thoughtsContainer}>
          <View style={styles.thoughtsHeader}>
            <Ionicons name="sparkles" size={14} color={ac.text1} style={{ marginRight: 6 }} />
            <Text style={styles.thoughtsTitle}>思考与规划</Text>
            <Ionicons
              name="chevron-forward"
              size={14}
              color={ac.text3}
              style={{ marginLeft: "auto" }}
            />
          </View>
          <Text style={styles.thoughtsContent} numberOfLines={2}>
            点击进入统一规划空间 →
          </Text>
        </Bounceable>

        <View style={styles.divider} />

        <View style={styles.dateSection}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={styles.iconBox}>
              <Ionicons name="calendar-clear-outline" size={18} color={ac.text2} />
            </View>
            <View style={{ marginLeft: 10, flex: 1 }}>
              <Text style={{ fontSize: 11, color: ac.text3, marginBottom: 2 }}>计划周期</Text>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Bounceable onPress={() => setIsEditingStartDate(true)}>
                  <Text
                    style={[
                      styles.dateTextMain,
                      { color: localStartDate ? ac.text1 : ac.text3 },
                    ]}
                  >
                    {localStartDate ? localStartDate.replace(/-/g, ".") : "开始日期"}
                  </Text>
                </Bounceable>
                <Text style={[styles.dateTextMain, { color: ac.text1 }]}> - </Text>
                <Bounceable onPress={() => setIsEditingEndDate(true)}>
                  <Text
                    style={[styles.dateTextMain, { color: localEndDate ? ac.text1 : ac.text3 }]}
                  >
                    {localEndDate ? localEndDate.replace(/-/g, ".") : "结束日期"}
                  </Text>
                </Bounceable>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={ac.text3} />
          </View>
        </View>

        <View style={styles.divider} />

        <View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 8,
              alignItems: "flex-end",
            }}
          >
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
      </View>
    </ScrollView>
  );
};

export default React.memo(ProjectDetailBody);

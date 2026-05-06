import React, { useCallback, useState } from "react";
import { ScrollView, View } from "react-native";

import TidalFlowSection from "./TidalFlowSection";
import WeekDateStrip from "./WeekDateStrip";
import { TIDAL_TIMELINE_MIN_HEIGHT } from "./tidal-flow/timelineLayout";
import { supportsScrollBounce } from "@shared/platform/platformCapabilities";
import GlassIconButton from "@shared/components/ui/GlassAddButton";
import HOME_LAYOUT from "@shared/theme/homeLayout";

const DaseinViewContent = ({
  ac,
  styles,
  scrollViewRef,
  scrollEnabled,
  pullDownPan,
  handleScroll,
  handleScrollEndDrag,
  handleScrollLayout,
  handleScrollContentSizeChange,
  selectedDate,
  setSelectedDate,
  navigation,
  wrappedScrollLock,
  selectedActions,
  timedActions,
  todayStr,
  nowStr,
  exploreLabel,
  todayDiary,
  todayThoughts,
  diaryHintText,
  focusDisplay,
  actionThoughtsMap,
  onOpenPlanDetail,
  handleEnergyFill,
  handleCancelCheckIn,
  handleDiaryPress,
  loadSelectedDiary,
  loadTodayThoughts,
  handleThoughtPress,
  handleStartFocus,
  onAdd,
  handlePileSettings,
  isDaseinView,
  handleToggleDaseinView,
  todayMoments,
  handleViewMoment,
  renderAction,
}) => {
  const tidalCardContentMinHeight = isDaseinView ? 0 : 170;
  const [dayRecordAccessoryState, setDayRecordAccessoryState] = useState(null);
  const handleDayRecordAccessoryStateChange = useCallback((nextState) => {
    setDayRecordAccessoryState(nextState);
  }, []);

  return (
    <View
      style={[styles.root, { backgroundColor: "transparent" }]}
      {...pullDownPan.panHandlers}
    >
      <ScrollView
        ref={scrollViewRef}
        style={styles.flex1}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        scrollEnabled={scrollEnabled}
        keyboardShouldPersistTaps="always"
        bounces={supportsScrollBounce}
        alwaysBounceVertical={supportsScrollBounce}
        onLayout={handleScrollLayout}
        onContentSizeChange={handleScrollContentSizeChange}
        onScroll={handleScroll}
        onScrollEndDrag={handleScrollEndDrag}
        scrollEventThrottle={16}
        removeClippedSubviews
      >
        <View style={styles.weekStripOpen}>
          <WeekDateStrip
            selectedDate={selectedDate}
            todayStr={todayStr}
            onSelectDate={setSelectedDate}
            onScrollLock={wrappedScrollLock}
            ac={ac}
          />
        </View>

        <View style={[styles.tidalOpenSection, { minHeight: tidalCardContentMinHeight }]}>
          <TidalFlowSection
            selectedActions={selectedActions}
            timedActions={timedActions}
            selectedDate={selectedDate}
            todayStr={todayStr}
            nowStr={nowStr}
            exploreLabel={exploreLabel}
            todayDiary={todayDiary}
            todayThoughts={todayThoughts}
            diaryHintText={diaryHintText}
            focusDisplay={focusDisplay}
            actionThoughtsMap={actionThoughtsMap}
            onOpenPlanDetail={onOpenPlanDetail}
            onEnergyFill={handleEnergyFill}
            onScrollLock={wrappedScrollLock}
            onCancelCheckIn={handleCancelCheckIn}
            onDiaryPress={handleDiaryPress}
            onDiarySaved={() => {
              loadSelectedDiary();
              loadTodayThoughts();
            }}
            onThoughtSaved={() => loadTodayThoughts()}
            onThoughtPress={handleThoughtPress}
            onStartFocus={handleStartFocus}
            onAdd={onAdd}
            onPileSettings={handlePileSettings}
            isDaseinView={isDaseinView}
            onToggleDaseinView={handleToggleDaseinView}
            onNavigatePlanning={() => navigation.navigate("PlanPanorama")}
            onDayRecordAccessoryStateChange={handleDayRecordAccessoryStateChange}
            renderAction={renderAction}
            timelineCanvasMinHeight={TIDAL_TIMELINE_MIN_HEIGHT}
            ac={ac}
            todayMoments={todayMoments}
            onViewMoment={handleViewMoment}
          />
        </View>

        <View style={styles.heightSpacer100} />
      </ScrollView>

      {!isDaseinView && typeof onAdd === "function" ? (
        <GlassIconButton
          onPress={() => onAdd?.({ selectedDate })}
          icon="add"
          size={HOME_LAYOUT.fab.size}
          iconSize={HOME_LAYOUT.fab.iconSize}
          style={styles.actionAddFab}
        />
      ) : null}

      {dayRecordAccessoryState?.visible ? (
        <View pointerEvents="box-none" style={styles.dayRecordAccessoryLayer}>
          {dayRecordAccessoryState.mentionAssistElement ? (
            <View
              style={[
                styles.dayRecordMentionAccessoryHost,
                { bottom: dayRecordAccessoryState.mentionPanelBottom },
              ]}
            >
              {dayRecordAccessoryState.mentionAssistElement}
            </View>
          ) : null}
          <View
            style={[
              styles.dayRecordMarkdownAccessoryHost,
              { bottom: dayRecordAccessoryState.accessoryBottom },
            ]}
            pointerEvents="auto"
          >
            {dayRecordAccessoryState.markdownAccessoryElement}
          </View>
        </View>
      ) : null}
    </View>
  );
};

export default React.memo(DaseinViewContent);

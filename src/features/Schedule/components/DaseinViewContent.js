import React from "react";
import { ScrollView, View } from "react-native";

import TexturePreviewCard from "./TexturePreviewCard";
import DaseinGlassCard from "./DaseinGlassCard";
import TidalFlowSection from "./TidalFlowSection";
import {
  resolveTimelineHeight,
  TIDAL_TIMELINE_MIN_HEIGHT,
} from "./TidalTimelinePane.parts";
import TimeRiver from "@shared/components/charts/TimeRiver";
import { supportsScrollBounce } from "@shared/platform/platformCapabilities";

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
  streamDailyData,
  focusDailyData,
  moodDailyData,
  lifeTextureData,
  lifeTextureDetailedData,
  isSelectedToday,
  timeProgress,
  setSelectedDate,
  navigation,
  focusEmaDailyData,
  wrappedScrollLock,
  setExploreTimeMins,
  setTimeProgress,
  setTexturePreview,
  texturePreview,
  selectedActions,
  timedActions,
  untimedActions,
  todayStr,
  nowStr,
  exploreTimeMins,
  exploreLabel,
  todayDiary,
  todayThoughts,
  diaryHintText,
  actionThoughtsMap,
  onOpenPlanDetail,
  handleEnergyFill,
  calcDuration,
  handleCancelCheckIn,
  handleDiaryPress,
  loadSelectedDiary,
  loadTodayThoughts,
  handleThoughtPress,
  handleMomentRecord,
  handleStartFocus,
  onAdd,
  handlePileSettings,
  isDaseinView,
  handleToggleDaseinView,
  todayMoments,
  handleViewMoment,
  handleCapsuleCapture,
  renderAction,
  getThoughtsAndDiariesByDate,
}) => {
  const timelineCanvasMinHeight = resolveTimelineHeight(
    timedActions,
    TIDAL_TIMELINE_MIN_HEIGHT,
  );
  const tidalCardContentMinHeight = timelineCanvasMinHeight + 88;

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
        bounces={supportsScrollBounce}
        onLayout={handleScrollLayout}
        onContentSizeChange={handleScrollContentSizeChange}
        onScroll={handleScroll}
        onScrollEndDrag={handleScrollEndDrag}
        scrollEventThrottle={16}
        removeClippedSubviews
      >
        <DaseinGlassCard ac={ac} style={{ marginBottom: 16 }}>
          <View style={{ paddingTop: 8, paddingBottom: 4 }}>
            <TimeRiver
              weekNav
              selectedDate={selectedDate}
              streamData={streamDailyData}
              focusDailyData={focusDailyData}
              moodDailyData={moodDailyData}
              lifeTextureData={lifeTextureData}
              textureDetailedData={lifeTextureDetailedData}
              height={120}
              timeProgress={isSelectedToday ? timeProgress : null}
              onDayPress={setSelectedDate}
              onPress={() =>
                navigation.push("EnergyArcDetail", {
                  streamDailyData,
                  focusDailyData,
                  focusEmaDailyData,
                  moodDailyData,
                  lifeTextureData,
                  lifeTextureDetailedData,
                })
              }
              onScrollLock={wrappedScrollLock}
              onExploreTime={setExploreTimeMins}
              onPearlPress={(pearl) => {
                if (!pearl?.id) {
                  return;
                }
                navigation?.navigate("BioDetail", {
                  bioItem: {
                    id: pearl.id,
                    title: pearl.title,
                    date: pearl.date,
                    source: pearl.source,
                  },
                  onSave: null,
                  onDelete: null,
                });
              }}
              onTexturePress={async (date) => {
                const data = await getThoughtsAndDiariesByDate(date);
                if (data.thoughts.length > 0 || data.diaries.length > 0) {
                  setTexturePreview({ date, ...data });
                }
              }}
            />
          </View>
        </DaseinGlassCard>

        <TexturePreviewCard
          texturePreview={texturePreview}
          onClose={() => setTexturePreview(null)}
          onOpenThought={(thought) => {
            setTexturePreview(null);
            navigation?.navigate("BioDetail", {
              bioItem: thought,
              onSave: null,
              onDelete: null,
            });
          }}
          onOpenDiary={(diary) => {
            setTexturePreview(null);
            navigation?.navigate("BioDetail", {
              bioItem: diary,
              onSave: null,
              onDelete: null,
            });
          }}
        />

        <DaseinGlassCard ac={ac}>
          <View
            style={{
              paddingTop: 16,
              paddingBottom: 24,
              paddingHorizontal: 20,
              minHeight: tidalCardContentMinHeight,
            }}
          >
            <TidalFlowSection
              selectedActions={selectedActions}
              timedActions={timedActions}
              untimedActions={untimedActions}
              selectedDate={selectedDate}
              todayStr={todayStr}
              nowStr={nowStr}
              exploreTimeMins={exploreTimeMins}
              exploreLabel={exploreLabel}
              todayDiary={todayDiary}
              todayThoughts={todayThoughts}
              diaryHintText={diaryHintText}
              isSelectedToday={isSelectedToday}
              actionThoughtsMap={actionThoughtsMap}
              onOpenPlanDetail={onOpenPlanDetail}
              onEnergyFill={handleEnergyFill}
              calcDuration={calcDuration}
              onScrollLock={wrappedScrollLock}
              onCancelCheckIn={handleCancelCheckIn}
              onDiaryPress={handleDiaryPress}
              onDiarySaved={() => {
                loadSelectedDiary();
                loadTodayThoughts();
              }}
              onThoughtSaved={() => loadTodayThoughts()}
              onThoughtPress={handleThoughtPress}
              onMomentRecord={handleMomentRecord}
              onStartFocus={handleStartFocus}
              onAdd={onAdd}
              onPileSettings={handlePileSettings}
              isDaseinView={isDaseinView}
              onToggleDaseinView={handleToggleDaseinView}
              onNavigatePlanning={() => navigation.navigate("PlanPanorama")}
              onTimeProgressChange={setTimeProgress}
              renderAction={renderAction}
              timelineCanvasMinHeight={timelineCanvasMinHeight}
              ac={ac}
              todayMoments={todayMoments}
              onViewMoment={handleViewMoment}
              onCapsuleCapture={handleCapsuleCapture}
            />
          </View>
        </DaseinGlassCard>

        <View style={styles.heightSpacer100} />
      </ScrollView>
    </View>
  );
};

export default React.memo(DaseinViewContent);

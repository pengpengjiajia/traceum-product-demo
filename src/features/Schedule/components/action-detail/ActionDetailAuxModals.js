import React from "react";
import { View, Text, Alert } from "react-native";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import SelectionPill from "@shared/components/ui/SelectionPill";
import WheelPicker, { HOURS, MINUTES } from "@shared/components/ui/WheelPicker";
import WheelPickerSheet from "@shared/components/ui/WheelPickerSheet";
import ContextPicker from "@shared/components/domain/ContextPicker";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";
import { useLanguage } from "@shared/i18n";
import { updatePlanSchedule, updatePlanParent, updatePlanStatus } from "@shared/database";
import { getTodayDate } from "@shared/utils/date";

const ActionDetailAuxModals = ({ detail }) => {
  const { t } = useLanguage();
  const {
    styles,
    ac,
    habit,
    linkedItems,
    onUpdate,
    onUpdateParent,
    onUpdateItems,
    isCreateMode,
    tempStartHour,
    setTempStartHour,
    tempStartMinute,
    setTempStartMinute,
    tempEndHour,
    setTempEndHour,
    tempEndMinute,
    setTempEndMinute,
    createParent,
    setCreateParent,
    setCreateColorType,
    createLinkedItems,
    setCreateLinkedItems,
    createStartDate,
    setCreateStartDate,
    createEndDate,
    setCreateEndDate,
    showStartDatePicker,
    setShowStartDatePicker,
    showEndDatePicker,
    setShowEndDatePicker,
    showContextPicker,
    setShowContextPicker,
    pickerMode,
    showColorPicker,
    setShowColorPicker,
    showTimePicker,
    setShowTimePicker,
    timeTarget,
    setTimeTarget,
    handleSaveTime,
    localHabit,
    setLocalHabit,
    localParent,
    setLocalParent,
  } = detail;

  return (
    <>
      <CustomCalendarModal
        visible={showStartDatePicker}
        onClose={() => setShowStartDatePicker(false)}
        onDateSelect={async (date) => {
          if (isCreateMode) {
            if (createEndDate && date > createEndDate) {
              setCreateEndDate(null);
            }
            setCreateStartDate(date);
            return true;
          } else {
            const saved = await updatePlanSchedule(habit.id, { start_date: date });
            if (!saved) {
              Alert.alert(
                t("planning.detail.saveFailedTitle", "保存失败"),
                t("planning.detail.startDateSaveFailed", "开始日期暂时无法保存，请稍后重试。"),
              );
              return false;
            }
            setLocalHabit((prev) => ({ ...prev, start_date: date }));
            onUpdate && onUpdate();
          }
          return true;
        }}
        selectedDate={isCreateMode ? createStartDate : localHabit?.start_date || habit?.start_date}
        title={t("planning.detail.selectStartDate", "选择开始日期")}
      />

      <CustomCalendarModal
        visible={showEndDatePicker}
        onClose={() => setShowEndDatePicker(false)}
        onDateSelect={async (date) => {
          if (isCreateMode) {
            if (date < createStartDate) {
              Alert.alert(
                t("planning.detail.invalidDateTitle", "日期无效"),
                t("planning.detail.endBeforeStart", "截止日期不能早于开始日期"),
              );
              return false;
            }
            setCreateEndDate(date);
            return true;
          } else {
            if (localHabit?.start_date && date < localHabit.start_date) {
              Alert.alert(
                t("planning.detail.invalidDateTitle", "日期无效"),
                t("planning.detail.endBeforeStart", "截止日期不能早于开始日期"),
              );
              return false;
            }
            const saved = await updatePlanSchedule(habit.id, { end_date: date });
            if (!saved) {
              Alert.alert(
                t("planning.detail.saveFailedTitle", "保存失败"),
                t("planning.detail.endDateSaveFailed", "截止日期暂时无法保存，请稍后重试。"),
              );
              return false;
            }

            // P1 铁律：把 end_date 从过去改到未来必须重置终态 status
            const today = getTodayDate();
            const DONE_STATUSES = new Set(["done", "completed"]);
            if (date >= today && DONE_STATUSES.has(habit.status)) {
              await updatePlanStatus(habit.id, "active");
              habit.status = "active";
            }

            setLocalHabit((prev) => ({ ...prev, end_date: date }));
            onUpdate && onUpdate();
          }
          return true;
        }}
        selectedDate={isCreateMode ? createEndDate : localHabit?.end_date || habit?.end_date}
        title={t("planning.detail.selectEndDate", "选择截止日期")}
      />

      <WheelPickerSheet
        visible={showTimePicker}
        onClose={() => setShowTimePicker(false)}
        onConfirm={handleSaveTime}
        footer={
          <View style={styles.timePickerTabs}>
            <SelectionPill
              label={t("planning.detail.startTime", "开始时间")}
              selected={timeTarget === "start"}
              isDark={ac.isDark}
              onPress={() => setTimeTarget("start")}
              surfaceStyle={styles.timePickerTabPillSurface}
            />
            <SelectionPill
              label={t("planning.detail.endTime", "结束时间")}
              selected={timeTarget === "end"}
              isDark={ac.isDark}
              onPress={() => setTimeTarget("end")}
              surfaceStyle={styles.timePickerTabPillSurface}
            />
          </View>
        }
      >
        <View style={styles.wheelRow}>
          <WheelPicker
            data={HOURS}
            selectedValue={timeTarget === "start" ? tempStartHour : tempEndHour}
            onValueChange={timeTarget === "start" ? setTempStartHour : setTempEndHour}
            visible={showTimePicker}
            ac={ac}
          />
          <Text style={styles.colon}>:</Text>
          <WheelPicker
            data={MINUTES}
            selectedValue={timeTarget === "start" ? tempStartMinute : tempEndMinute}
            onValueChange={timeTarget === "start" ? setTempStartMinute : setTempEndMinute}
            visible={showTimePicker}
            ac={ac}
          />
        </View>
      </WheelPickerSheet>

      <ContextPicker
        visible={showContextPicker}
        onClose={() => setShowContextPicker(false)}
        onSelect={async (ctx) => {
          if (pickerMode === "context") {
            if (ctx && ctx.type !== "project") {
              return;
            }
            if (isCreateMode) {
              setCreateParent(ctx);
              if (ctx?.color_type) {
                setCreateColorType(ctx.color_type);
              }
            } else if (ctx) {
              await updatePlanParent(habit.id, ctx.id);
              setLocalParent(ctx);
              if (onUpdateParent) {
                onUpdateParent(ctx);
              } else {
                setLocalHabit((prev) => ({ ...prev, parent_id: ctx.id }));
                onUpdate && onUpdate();
              }
            } else {
              await updatePlanParent(habit.id, null);
              setLocalHabit((prev) => ({ ...prev, parent_id: null }));
              setLocalParent(null);
              onUpdate && onUpdate();
            }
            return;
          }

          if (!ctx) {
            return;
          }

          if (isCreateMode) {
            if (!createLinkedItems.some((item) => item.id === ctx.id)) {
              setCreateLinkedItems([...createLinkedItems, ctx]);
            }
            return;
          }

          if (!linkedItems.some((item) => item.id === ctx.id)) {
            onUpdateItems && onUpdateItems([...linkedItems, ctx]);
          }
        }}
        mode={pickerMode}
        targetType={pickerMode === "context" ? "action" : "item"}
        selectedId={
          pickerMode === "context"
            ? isCreateMode
              ? createParent?.type === "project"
                ? createParent.id
                : null
              : localParent?.id || null
            : null
        }
      />

      <ColorLabelPicker
        visible={showColorPicker}
        onClose={() => setShowColorPicker(false)}
        currentColorType={localHabit?.color_type || habit?.color_type || "pure"}
        planId={habit?.id}
        isCreateMode={isCreateMode}
        onSelect={(newType) => {
          if (isCreateMode) {
            setCreateColorType(newType);
          }
          setLocalHabit((prev) => ({ ...prev, color_type: newType }));
          onUpdate && onUpdate();
        }}
      />
    </>
  );
};

export default React.memo(ActionDetailAuxModals);

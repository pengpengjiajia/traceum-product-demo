import React from "react";
import { View, Text, Modal, Alert } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import SelectionPill from "@shared/components/ui/SelectionPill";
import WheelPicker, { HOURS, MINUTES } from "@shared/components/ui/WheelPicker";
import ContextPicker from "@shared/components/domain/ContextPicker";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";
import { updatePlanSchedule, updatePlanParent } from "@shared/database";

const ActionDetailAuxModals = ({ detail }) => {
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
              Alert.alert("保存失败", "开始日期暂时无法保存，请稍后重试。");
              return false;
            }
            setLocalHabit((prev) => ({ ...prev, start_date: date }));
            onUpdate && onUpdate();
          }
          return true;
        }}
        selectedDate={isCreateMode ? createStartDate : localHabit?.start_date || habit?.start_date}
        title="选择开始日期"
      />

      <CustomCalendarModal
        visible={showEndDatePicker}
        onClose={() => setShowEndDatePicker(false)}
        onDateSelect={async (date) => {
          if (isCreateMode) {
            if (date < createStartDate) {
              Alert.alert("日期无效", "截止日期不能早于开始日期");
              return false;
            }
            setCreateEndDate(date);
            return true;
          } else {
            if (localHabit?.start_date && date < localHabit.start_date) {
              Alert.alert("日期无效", "截止日期不能早于开始日期");
              return false;
            }
            const saved = await updatePlanSchedule(habit.id, { end_date: date });
            if (!saved) {
              Alert.alert("保存失败", "截止日期暂时无法保存，请稍后重试。");
              return false;
            }
            setLocalHabit((prev) => ({ ...prev, end_date: date }));
            onUpdate && onUpdate();
          }
          return true;
        }}
        selectedDate={isCreateMode ? createEndDate : localHabit?.end_date || habit?.end_date}
        title="选择截止日期"
      />

      <Modal visible={showTimePicker} transparent animationType="fade">
        <View style={styles.pickerOverlay}>
          <Bounceable style={{ flex: 1 }} onPress={() => setShowTimePicker(false)} />
          <View style={styles.pickerContainer}>
            <View style={styles.pickerHeader}>
              <Bounceable onPress={handleSaveTime}>
                <Text style={styles.pickerDone}>完成</Text>
              </Bounceable>
            </View>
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
            <View style={styles.timePickerTabs}>
              <SelectionPill
                label="开始时间"
                selected={timeTarget === "start"}
                isDark={ac.isDark}
                onPress={() => setTimeTarget("start")}
                surfaceStyle={styles.timePickerTabPillSurface}
              />
              <SelectionPill
                label="结束时间"
                selected={timeTarget === "end"}
                isDark={ac.isDark}
                onPress={() => setTimeTarget("end")}
                surfaceStyle={styles.timePickerTabPillSurface}
              />
            </View>
          </View>
        </View>
      </Modal>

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

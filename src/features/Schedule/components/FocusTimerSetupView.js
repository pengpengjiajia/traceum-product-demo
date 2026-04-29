import React from "react";
import { Modal, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { COLOR } from "@shared/theme";
import RetroactiveForm from "./RetroactiveForm";
import { WheelPicker } from "./FocusWheelPicker";
import { POMODORO_PRESETS } from "./FocusTimer.constants";
import { getSoulAttribute } from "@shared/theme/constants";
import s from "./FocusTimer.styles";

const MODE_TABS = [
  { key: "stopwatch", label: "正计时" },
  { key: "countdown", label: "倒计时" },
  { key: "pomodoro", label: "番茄钟" },
  { key: "retroactive", label: "补录" },
];

const FocusTimerSetupView = ({
  visible,
  mode,
  setMode,
  targetMinutes,
  setTargetMinutes,
  pomodoroPreset,
  setPomodoroPreset,
  retroStart,
  retroEnd,
  setRetroStart,
  setRetroEnd,
  availableActions,
  selectedAction,
  setSelectedAction,
  themeColor,
  onPrimaryAction,
  onClose,
}) => {
  if (!visible) {
    return null;
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.sheetOverlay}>
        <Bounceable style={s.sheetBackdrop} onPress={onClose} activeOpacity={1} />
        <View style={s.setupCard}>
          <View style={s.dragHandle} />

          <View style={s.setupHeader}>
            <ToolbarIconButton
              onPress={onClose}
              icon="close"
              color={COLOR.textSecondary}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            />
            <Text style={s.setupTitle}>专注</Text>
            <View style={s.headerSpacer} />
          </View>

          <View style={s.modeTabs}>
            {MODE_TABS.map((tab) => (
              <Bounceable
                key={tab.key}
                style={s.modeTab}
                onPress={() => setMode(tab.key)}
              >
                <Text style={[s.modeTabText, mode === tab.key && s.modeTabTextActive]}>
                  {tab.label}
                </Text>
                {mode === tab.key && <View style={s.modeTabBar} />}
              </Bounceable>
            ))}
          </View>

          <View style={s.setupContent}>
            {mode === "countdown" && (
              <View style={s.durationPanel}>
                <WheelPicker selectedValue={targetMinutes} onValueChange={setTargetMinutes} />
                <View style={s.durationUnitPill}>
                  <Text style={s.wheelUnit}>分钟</Text>
                </View>
              </View>
            )}

            {mode === "stopwatch" && (
              <View style={s.stopwatchHint}>
                <View style={s.stopwatchMark}>
                  <Ionicons name="infinite" size={30} color={COLOR.textSecondary} />
                </View>
                <Text style={s.stopwatchText}>自由计时，随时结束</Text>
              </View>
            )}

            {mode === "pomodoro" && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.pomodoroScroll}
              >
                {POMODORO_PRESETS.map((preset, index) => {
                  const isActive = pomodoroPreset === index;
                  const totalMinutes =
                    preset.work * preset.sets + preset.rest * (preset.sets - 1);

                  return (
                    <Bounceable
                      key={preset.label}
                      style={[
                        s.pomodoroCard,
                        isActive && s.pomodoroCardActive,
                        isActive && { borderColor: themeColor },
                      ]}
                      onPress={() => setPomodoroPreset(index)}
                    >
                      <Text style={s.pomodoroCardTitle}>{preset.label}</Text>
                      <Text style={s.pomodoroCardSub}>
                        {preset.work}' × {preset.sets}组 × {preset.rest}' 休息
                      </Text>
                      <Text style={s.pomodoroCardTotal}>
                        总计 ≈ {totalMinutes} 分钟
                      </Text>
                    </Bounceable>
                  );
                })}
              </ScrollView>
            )}

            {mode === "retroactive" && (
              <RetroactiveForm
                retroStart={retroStart}
                retroEnd={retroEnd}
                onChangeStart={setRetroStart}
                onChangeEnd={setRetroEnd}
              />
            )}
          </View>

          <View style={s.actionSection}>
            <View style={s.actionSectionHeader}>
              <Text style={s.actionSectionTitle}>关联行动</Text>
              <Text style={s.actionSelectedLabel} numberOfLines={1}>
                {selectedAction?.title || "未选择"}
              </Text>
            </View>
            {availableActions.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.actionScroll}
              >
                {availableActions.map((action) => {
                  const isSelected = selectedAction?.id === action.id;
                  const actionColor =
                    getSoulAttribute(action.color_type)?.color || COLOR.icon;

                  return (
                    <Bounceable
                      key={action.id}
                      style={[
                        s.actionChip,
                        isSelected && {
                          borderColor: actionColor,
                        },
                        isSelected && s.actionChipSelected,
                        action._isChecked && { opacity: 0.4 },
                        { marginRight: 8 },
                      ]}
                      onPress={() => setSelectedAction(action)}
                    >
                      <View style={[s.actionChipDot, { backgroundColor: actionColor }]} />
                      <Text
                        style={[
                          s.actionChipText,
                          isSelected && s.actionChipTextSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {action.title}
                      </Text>
                      {action._isChecked && (
                        <Ionicons
                          name="checkmark-circle"
                          size={14}
                          color={COLOR.icon}
                          style={{ marginLeft: 4 }}
                        />
                      )}
                    </Bounceable>
                  );
                })}
              </ScrollView>
            ) : (
              <Text style={s.noActionHint}>暂无今日行动</Text>
            )}
          </View>

          <Bounceable
            style={s.startBtn}
            onPress={onPrimaryAction}
          >
            <Ionicons
              name={mode === "retroactive" ? "checkmark" : "play"}
              size={18}
              color={COLOR.card}
            />
            <Text style={s.startBtnText}>
              {mode === "retroactive" ? "保存补录" : "开始专注"}
            </Text>
          </Bounceable>
        </View>
      </View>
    </Modal>
  );
};

export default React.memo(FocusTimerSetupView);

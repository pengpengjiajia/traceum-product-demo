import React from "react";
import { Modal, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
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
              color="rgba(0,0,0,0.4)"
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            />
            <Text style={s.setupTitle}>专注</Text>
            <View style={s.headerSpacer} />
          </View>

          <View style={s.modeTabs}>
            {MODE_TABS.map((tab) => (
              <Bounceable key={tab.key} style={s.modeTab} onPress={() => setMode(tab.key)}>
                <Text
                  style={[s.modeTabText, mode === tab.key && s.modeTabTextActive]}
                >
                  {tab.label}
                </Text>
                {mode === tab.key && (
                  <View style={[s.modeTabBar, { backgroundColor: themeColor }]} />
                )}
              </Bounceable>
            ))}
          </View>

          <View style={s.setupContent}>
            {mode === "countdown" && (
              <View style={s.wheelArea}>
                <WheelPicker selectedValue={targetMinutes} onValueChange={setTargetMinutes} />
                <Text style={s.wheelUnit}>分钟</Text>
              </View>
            )}

            {mode === "stopwatch" && (
              <View style={s.stopwatchHint}>
                <Ionicons name="infinite" size={40} color="rgba(255,255,255,0.12)" />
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
                        isActive && {
                          borderColor: themeColor,
                          backgroundColor: `${themeColor}18`,
                        },
                      ]}
                      onPress={() => setPomodoroPreset(index)}
                    >
                      <Text
                        style={[s.pomodoroCardTitle, isActive && { color: themeColor }]}
                      >
                        {preset.label}
                      </Text>
                      <Text style={s.pomodoroCardSub}>
                        {preset.work}' × {preset.sets}组 × {preset.rest}' 休息
                      </Text>
                      <Text
                        style={[
                          s.pomodoroCardTotal,
                          isActive && { color: `${themeColor}AA` },
                        ]}
                      >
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
                themeColor={themeColor}
              />
            )}
          </View>

          <View style={s.actionSection}>
            <Text style={s.actionSectionTitle}>
              {selectedAction ? "• 关联行动" : "• 选择行动"}
            </Text>
            {availableActions.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.actionScroll}
              >
                {availableActions.map((action) => {
                  const isSelected = selectedAction?.id === action.id;
                  const actionColor =
                    getSoulAttribute(action.color_type)?.color || "#007AFF";

                  return (
                    <Bounceable
                      key={action.id}
                      style={[
                        s.actionChip,
                        isSelected && {
                          backgroundColor: `${actionColor}20`,
                          borderColor: actionColor,
                        },
                        action._isChecked && { opacity: 0.4 },
                        { marginRight: 8 },
                      ]}
                      onPress={() => setSelectedAction(action)}
                    >
                      <View style={[s.actionChipDot, { backgroundColor: actionColor }]} />
                      <Text
                        style={[s.actionChipText, isSelected && { color: "#FFF" }]}
                        numberOfLines={1}
                      >
                        {action.title}
                      </Text>
                      {action._isChecked && (
                        <Ionicons
                          name="checkmark-circle"
                          size={14}
                          color="#3C3C43"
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
            style={[s.startBtn, { backgroundColor: themeColor }]}
            onPress={onPrimaryAction}
          >
            <Ionicons
              name={mode === "retroactive" ? "checkmark" : "play"}
              size={18}
              color="#FFF"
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

import React from "react";
import { Modal, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import SelectionPill from "@shared/components/ui/SelectionPill";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { COLOR } from "@shared/theme";
import { useLanguage } from "@shared/i18n";
import { WheelPicker } from "./FocusWheelPicker";
import { POMODORO_PRESETS } from "./FocusTimer.constants";
import { getSoulAttribute } from "@shared/theme/constants";
import s from "./FocusTimer.styles";

const MODE_TABS = [
  { key: "stopwatch", labelKey: "planning.focus.stopwatch", fallback: "正计时" },
  { key: "countdown", labelKey: "planning.focus.countdown", fallback: "倒计时" },
  { key: "pomodoro", labelKey: "planning.focus.pomodoro", fallback: "番茄钟" },
];

const FocusTimerSetupView = ({
  visible,
  mode,
  setMode,
  targetMinutes,
  setTargetMinutes,
  pomodoroPreset,
  setPomodoroPreset,
  availableActions,
  selectedAction,
  setSelectedAction,
  themeColor,
  onPrimaryAction,
  onClose,
}) => {
  const { t } = useLanguage();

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
            <Text style={s.setupTitle}>{t("planning.focus.title", "专注")}</Text>
            <View style={s.headerSpacer} />
          </View>

          <View style={s.modePillRow}>
            {MODE_TABS.map((tab) => (
              <SelectionPill
                key={tab.key}
                label={t(tab.labelKey, tab.fallback)}
                selected={mode === tab.key}
                onPress={() => setMode(tab.key)}
                style={s.modePill}
                surfaceStyle={s.modePillSurface}
              />
            ))}
          </View>

          <View style={s.setupContent}>
            {mode === "countdown" && (
              <View style={s.durationPanel}>
                <WheelPicker selectedValue={targetMinutes} onValueChange={setTargetMinutes} />
                <View style={s.durationUnitPill}>
                  <Text style={s.wheelUnit}>{t("planning.focus.minutes", "分钟")}</Text>
                </View>
              </View>
            )}

            {mode === "stopwatch" && (
              <View style={s.stopwatchHint}>
                <View style={s.stopwatchMark}>
                  <Ionicons name="infinite" size={30} color={COLOR.textSecondary} />
                </View>
                <Text style={s.stopwatchText}>
                  {t("planning.focus.freeTimingHint", "自由计时，随时结束")}
                </Text>
              </View>
            )}

            {mode === "pomodoro" && (
              <ScrollView
                style={s.pomodoroViewport}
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
                      key={preset.labelKey}
                      style={[
                        s.pomodoroCard,
                        isActive && s.pomodoroCardActive,
                        isActive && { borderColor: themeColor },
                      ]}
                      onPress={() => setPomodoroPreset(index)}
                    >
                      <Text style={s.pomodoroCardTitle}>
                        {t(preset.labelKey, preset.label)}
                      </Text>
                      <Text style={s.pomodoroCardSub}>
                        {preset.work}' × {preset.sets}{" "}
                        {t("planning.focus.sets", "组")} × {preset.rest}'{" "}
                        {t("planning.focus.rest", "休息")}
                      </Text>
                      <Text style={s.pomodoroCardTotal}>
                        {t("planning.focus.totalApprox", "总计 ≈ {{minutes}} 分钟", {
                          minutes: totalMinutes,
                        })}
                      </Text>
                    </Bounceable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          <View style={s.actionSection}>
            <View style={s.actionSectionHeader}>
              <Text style={s.actionSectionTitle}>
                {t("planning.focus.linkedAction", "关联行动")}
              </Text>
              <Text style={s.actionSelectedLabel} numberOfLines={1}>
                {selectedAction?.title || t("common.notSelected", "未选择")}
              </Text>
            </View>
            {availableActions.length > 0 ? (
              <ScrollView
                style={s.actionScrollView}
                horizontal
                showsHorizontalScrollIndicator={false}
                removeClippedSubviews={false}
                contentContainerStyle={s.actionScroll}
              >
                {availableActions.map((action) => {
                  const isSelected = selectedAction?.id === action.id;
                  const actionColor =
                    getSoulAttribute(action.color_type)?.color || COLOR.icon;

                  return (
                    <SelectionPill
                      key={action.id}
                      label={action.title}
                      selected={isSelected}
                      tintColor={actionColor}
                      onPress={() => setSelectedAction(isSelected ? null : action)}
                      style={[s.actionPill, action._isChecked && s.actionPillChecked]}
                      surfaceStyle={s.actionPillSurface}
                      renderContent={({ chrome }) => (
                        <View style={s.actionPillContent}>
                          <View
                            style={[
                              s.actionPillDot,
                              { backgroundColor: actionColor },
                            ]}
                          />
                          <Text
                            style={[
                              s.actionPillText,
                              {
                                color: chrome.textColor,
                                fontWeight: chrome.textWeight,
                              },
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
                              style={s.actionPillCheckIcon}
                            />
                          )}
                        </View>
                      )}
                    />
                  );
                })}
              </ScrollView>
            ) : (
              <Text style={s.noActionHint}>
                {t("planning.focus.noTodayActions", "暂无今日行动")}
              </Text>
            )}
          </View>

          <Bounceable
            style={s.startBtn}
            onPress={onPrimaryAction}
          >
            <Ionicons
              name="play"
              size={18}
              color={COLOR.card}
            />
            <Text style={s.startBtnText}>{t("planning.focus.startFocus", "开始专注")}</Text>
          </Bounceable>
        </View>
      </View>
    </Modal>
  );
};

export default React.memo(FocusTimerSetupView);

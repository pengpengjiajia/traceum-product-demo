import React from "react";
import { Modal, SafeAreaView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";

import Bounceable from "@shared/components/ui/Bounceable";
import { SelectionPillSurface } from "@shared/components/ui/SelectionPill";
import { COLOR } from "@shared/theme";
import { useLanguage } from "@shared/i18n";
import s from "./FocusTimer.styles";

const RING_SIZE = 236;
const RING_STROKE = 10;
const RING_CENTER = RING_SIZE / 2;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const RING_END_CAP_WIDTH = 34;
const RING_END_CAP_HEIGHT = 18;

const FocusTimerRunView = ({
  visible,
  isRunning,
  elapsed,
  isFinished,
  displayTime,
  mode,
  pomodoroLabel,
  progress,
  onPause,
  onResume,
  onStop,
}) => {
  const { t } = useLanguage();

  if (!visible) {
    return null;
  }

  const safeProgress = Number.isFinite(progress)
    ? Math.max(0, Math.min(1, progress))
    : 0;
  const dashOffset = RING_CIRCUMFERENCE * (1 - safeProgress);
  const endCapAngle = safeProgress * 2 * Math.PI - Math.PI / 2;
  const endCapCenterX = RING_CENTER + Math.cos(endCapAngle) * RING_RADIUS;
  const endCapCenterY = RING_CENTER + Math.sin(endCapAngle) * RING_RADIUS;
  const endCapRotation = `${(endCapAngle * 180) / Math.PI + 90}deg`;
  const isStopwatch = mode === "stopwatch";
  const ringStatusLabel =
    mode === "countdown"
      ? null
      : isStopwatch
        ? t("planning.focus.focusedElapsed", "已专注")
        : pomodoroLabel;
  const renderControl = ({
    icon,
    label,
    onPress,
    state = "selected",
    wide = false,
  }) => (
    <Bounceable
      style={[s.ctrlPillPressable, wide && s.ctrlPillPressableWide]}
      onPress={onPress}
    >
      <SelectionPillSurface
        state={state}
        surfaceStyle={[s.ctrlPillSurface, wide && s.ctrlPillSurfaceWide]}
        renderContent={({ chrome }) => (
          <View style={s.ctrlPillContent}>
            <Ionicons name={icon} size={22} color={chrome.textColor} />
            <Text
              style={[
                s.ctrlBtnText,
                {
                  color: chrome.textColor,
                  fontWeight: chrome.textWeight,
                },
              ]}
            >
              {label}
            </Text>
          </View>
        )}
      />
    </Bounceable>
  );

  const timerRing = (
    <View style={s.ringContainer}>
      <View pointerEvents="none" style={s.ringSurfaceLayer}>
        <SelectionPillSurface
          state="selected"
          surfaceStyle={s.ringSoftSurface}
          shadowStyle={s.ringSoftSurfaceShadow}
          renderContent={() => null}
        />
      </View>
      <Svg
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        style={s.progressSvg}
      >
        <Circle
          cx={RING_CENTER}
          cy={RING_CENTER}
          r={RING_RADIUS}
          stroke={COLOR.card}
          strokeWidth={RING_STROKE}
          fill="none"
        />
        <Circle
          cx={RING_CENTER}
          cy={RING_CENTER}
          r={RING_RADIUS}
          stroke={COLOR.textPrimary}
          strokeOpacity={0.26}
          strokeWidth={RING_STROKE}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${RING_CENTER} ${RING_CENTER})`}
        />
      </Svg>
      {safeProgress > 0 ? (
        <View
          pointerEvents="none"
          style={[
            s.ringEndCap,
            {
              left: endCapCenterX - RING_END_CAP_WIDTH / 2,
              top: endCapCenterY - RING_END_CAP_HEIGHT / 2,
              transform: [{ rotate: endCapRotation }],
            },
          ]}
        >
          <SelectionPillSurface
            state="selected"
            surfaceStyle={s.ringEndCapSurface}
            renderContent={() => <View style={s.ringEndCapCore} />}
          />
        </View>
      ) : null}
      <View style={s.ringCenter}>
        <Text style={s.timeText}>{displayTime}</Text>
        {ringStatusLabel ? (
          <Text style={s.timeLabel}>{ringStatusLabel}</Text>
        ) : null}
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="fade">
      <View style={{ flex: 1, backgroundColor: COLOR.background }}>
        <SafeAreaView style={s.runRoot}>
          <View style={s.runHeader}>
            <Text style={s.runHeaderTitle} numberOfLines={1}>
              {t("planning.focus.title", "专注")}
            </Text>
          </View>

          <View style={s.runStage}>
            {timerRing}
          </View>

          <View style={s.controls}>
            {isRunning && (
              <View style={s.runControls}>
                {renderControl({
                  icon: "pause",
                  label: t("planning.focus.pause", "暂停"),
                  onPress: onPause,
                  wide: true,
                })}
              </View>
            )}

            {!isRunning && elapsed === 0 && (
              renderControl({
                icon: "play",
                label: t("planning.focus.start", "开始"),
                onPress: onResume,
                wide: true,
              })
            )}

            {!isRunning && elapsed > 0 && !isFinished && (
              <View style={s.runControls}>
                {renderControl({
                  icon: "play",
                  label: t("planning.focus.continue", "继续"),
                  onPress: onResume,
                })}
                {renderControl({
                  icon: isStopwatch ? "checkmark" : "stop",
                  label: isStopwatch
                    ? t("planning.focus.finish", "完成")
                    : t("planning.focus.end", "结束"),
                  onPress: onStop,
                  state: "inactive",
                })}
              </View>
            )}
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

export default React.memo(FocusTimerRunView);

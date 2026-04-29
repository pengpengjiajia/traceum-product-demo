import React from "react";
import { Modal, SafeAreaView, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { COLOR } from "@shared/theme";
import s from "./FocusTimer.styles";

const FocusTimerRunView = ({
  visible,
  isRunning,
  elapsed,
  isFinished,
  selectedAction,
  habit,
  displayTime,
  mode,
  pomodoroLabel,
  progress,
  themeColor,
  showNoteInput,
  note,
  setNote,
  onCloseAttempt,
  onPause,
  onResume,
  onFinish,
  onStop,
  onSaveAndClose,
}) => {
  if (!visible) {
    return null;
  }

  return (
    <Modal visible={visible} animationType="fade">
      <View style={{ flex: 1, backgroundColor: COLOR.background }}>
        <SafeAreaView style={s.runRoot}>
          <View style={s.runHeader}>
            <ToolbarIconButton
              onPress={onCloseAttempt}
              icon="close"
              color={COLOR.textSecondary}
            />
            <Text style={s.runHeaderTitle} numberOfLines={1}>
              {selectedAction?.title || habit?.title || "专注"}
            </Text>
            <View style={s.headerSpacer} />
          </View>

          <View style={s.ringContainer}>
            <View style={s.ringBg} />
            <View
              style={[
                s.ringProgress,
                {
                  borderColor: themeColor,
                  transform: [{ rotate: `${progress * 360 - 45}deg` }],
                },
              ]}
            />
            <View style={s.ringCenter}>
              <Text style={s.timeText}>{displayTime}</Text>
              <Text style={s.timeLabel}>
                {mode === "pomodoro"
                  ? pomodoroLabel
                  : mode === "stopwatch"
                    ? "已专注"
                    : "剩余"}
              </Text>
            </View>
          </View>

          {showNoteInput && (
            <View style={s.noteArea}>
              <Text style={s.notePrompt}>这段沉浸中，浮现了什么？</Text>
              <TextInput
                style={s.noteInput}
                value={note}
                onChangeText={setNote}
                placeholder="写下一句话…（可跳过）"
                placeholderTextColor={COLOR.textDisabled}
                multiline
                maxLength={200}
                autoFocus
              />
              <Bounceable
                style={s.saveBtn}
                onPress={onSaveAndClose}
              >
                <Text style={s.saveBtnText}>
                  {note.trim() ? "保存感悟并结束" : "跳过，直接结束"}
                </Text>
              </Bounceable>
            </View>
          )}

          {!showNoteInput && (
            <View style={s.controls}>
              {isRunning && (
                <View style={s.runControls}>
                  <Bounceable
                    style={[s.ctrlBtn, { backgroundColor: COLOR.textPrimary }]}
                    onPress={onPause}
                  >
                    <Ionicons name="pause" size={24} color={COLOR.card} />
                    <Text style={s.ctrlBtnText}>暂停</Text>
                  </Bounceable>
                  {mode === "stopwatch" && (
                    <Bounceable
                      style={[s.ctrlBtn, { backgroundColor: COLOR.icon }]}
                      onPress={onFinish}
                    >
                      <Ionicons name="checkmark" size={24} color={COLOR.card} />
                      <Text style={s.ctrlBtnText}>完成</Text>
                    </Bounceable>
                  )}
                  <Bounceable
                    style={[s.ctrlBtn, { backgroundColor: COLOR.danger }]}
                    onPress={onStop}
                  >
                    <Ionicons name="stop" size={24} color={COLOR.card} />
                    <Text style={s.ctrlBtnText}>放弃</Text>
                  </Bounceable>
                </View>
              )}

              {!isRunning && elapsed === 0 && (
                <Bounceable
                  style={s.bigStartBtn}
                  onPress={onResume}
                >
                  <Ionicons name="play" size={28} color={COLOR.card} />
                </Bounceable>
              )}

              {!isRunning && elapsed > 0 && !isFinished && (
                <View style={s.runControls}>
                  <Bounceable
                    style={[s.ctrlBtn, { backgroundColor: COLOR.textPrimary }]}
                    onPress={onResume}
                  >
                    <Ionicons name="play" size={24} color={COLOR.card} />
                    <Text style={s.ctrlBtnText}>继续</Text>
                  </Bounceable>
                  <Bounceable
                    style={[s.ctrlBtn, { backgroundColor: COLOR.icon }]}
                    onPress={onFinish}
                  >
                    <Ionicons name="checkmark" size={24} color={COLOR.card} />
                    <Text style={s.ctrlBtnText}>完成</Text>
                  </Bounceable>
                  <Bounceable
                    style={[s.ctrlBtn, { backgroundColor: COLOR.danger }]}
                    onPress={onStop}
                  >
                    <Ionicons name="stop" size={24} color={COLOR.card} />
                    <Text style={s.ctrlBtnText}>放弃</Text>
                  </Bounceable>
                </View>
              )}
            </View>
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
};

export default React.memo(FocusTimerRunView);

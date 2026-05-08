/**
 * MomentBubble.js — 轻量级「此刻」录入气泡
 *
 * 底部弹出式 Modal：一行文字 + 拍照按钮
 * 第一版隐藏情绪记录入口，保留 mood:null 兼容数据结构。
 * 使用跨平台 slide modal 样式
 */

import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import Bounceable from "@shared/components/ui/Bounceable";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import { useLanguage } from "@shared/i18n";
import { modalKeyboardAvoidBehavior } from "@shared/platform/platformCapabilities";
import { persistImageUri } from "@shared/utils/persistImageUris";

const MomentBubble = ({ visible, timePoint, onSubmit, onDismiss }) => {
  const [text, setText] = useState("");
  const [images, setImages] = useState([]);
  const inputRef = useRef(null);
  const ac = useAdaptiveColors("schedule");
  const { t } = useLanguage();

  // 打开时重置 + 聚焦
  useEffect(() => {
    if (visible) {
      setText("");
      setImages([]);
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [visible]);

  const handleDismiss = () => {
    Keyboard.dismiss();
    onDismiss?.();
  };

  const handleSubmit = () => {
    if (!text.trim() && images.length === 0) {
      handleDismiss();
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const data = {
      content: text.trim(),
      mood: null,
      images: images.length > 0 ? JSON.stringify(images) : null,
      timePoint,
    };
    Keyboard.dismiss();
    onSubmit?.(data);
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets?.length > 0) {
      try {
        const persistedUri = await persistImageUri(result.assets[0].uri, "moment");
        setImages((prev) => [...prev, persistedUri]);
      } catch (error) {
        console.error("Persist moment image failed:", error);
      }
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleDismiss}
    >
      <KeyboardAvoidingView
        behavior={modalKeyboardAvoidBehavior}
        style={[s.root, { backgroundColor: ac.isDark ? "#1C1C1E" : "#F4F5F9" }]}
      >
        <PageSheetHeader
          onClose={handleDismiss}
          closeLabel={t("common.cancel", "取消")}
          center={
            <View style={s.timeBadge}>
              <Text style={s.timeLabel}>📍 {timePoint}</Text>
            </View>
          }
          rightLabel={t("schedule.moment.record", "记录")}
          rightOnPress={handleSubmit}
          backgroundColor={ac.isDark ? "#1C1C1E" : "#F4F5F9"}
        />

        {/* ── 文字输入 ── */}
        <View style={[s.inputWrap, { backgroundColor: ac.isDark ? "#1C1C1E" : "#FFF" }]}>
          <TextInput
            ref={inputRef}
            style={[s.textInput, { color: ac.text1 }]}
            placeholder={t("schedule.moment.placeholder", "此刻有什么浮现了…")}
            placeholderTextColor={ac.isDark ? "#8E8E93" : "rgba(0,0,0,0.25)"}
            value={text}
            onChangeText={setText}
            onSubmitEditing={handleSubmit}
            returnKeyType="done"
            maxLength={200}
            multiline
          />
        </View>

        {/* ── 底部工具条 ── */}
        <View style={s.toolbar}>
          <Bounceable onPress={handlePickImage} contentStyle={s.toolBtn}>
            <Ionicons
              name="camera-outline"
              size={22}
              color={ac.isDark ? "#EBEBF5" : "#3C3C43"}
            />
          </Bounceable>
        </View>

        {/* 已选图片预览 */}
        {images.length > 0 && (
          <View style={s.imagePreviewRow}>
            {images.map((uri, idx) => (
              <View
                key={idx}
                style={[
                  s.imageThumb,
                  {
                    backgroundColor: ac.isDark
                      ? "rgba(255,255,255,0.06)"
                      : "rgba(0,122,255,0.08)",
                  },
                ]}
              >
                <InlineIconButton
                  style={s.imageRemove}
                  onPress={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                  icon="close-circle"
                  size={20}
                  iconSize={16}
                  color="#FF3B30"
                />
              </View>
            ))}
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
};

const s = StyleSheet.create({
  root: {
    flex: 1,
  },
  // ── Header ──
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBtn: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  cancelText: {
    fontSize: 17,
  },
  timeBadge: {
    backgroundColor: "rgba(0,122,255,0.08)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  timeLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#007AFF",
    fontVariant: ["tabular-nums"],
  },
  sendBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  sendText: {
    fontSize: 15,
    fontWeight: "600",
  },
  // ── 输入 ──
  inputWrap: {
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 100,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  textInput: {
    fontSize: 17,
    lineHeight: 24,
  },
  // ── 工具条 ──
  toolbar: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 8,
  },
  toolBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,122,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  // ── 图片预览 ──
  imagePreviewRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginTop: 12,
    gap: 8,
  },
  imageThumb: {
    width: 48,
    height: 48,
    borderRadius: 8,
    position: "relative",
  },
  imageRemove: { position: "absolute", top: -6, right: -6 },
});

export default React.memo(MomentBubble);

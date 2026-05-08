import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Animated } from "react-native";
import * as Haptics from "expo-haptics";
import { LANGUAGE_MODES, useLanguage } from "@shared/i18n";

let ExpoSpeechRecognitionModule = null;
let useSpeechRecognitionEvent = () => {};
try {
  const mod = require("expo-speech-recognition");
  ExpoSpeechRecognitionModule = mod.ExpoSpeechRecognitionModule;
  useSpeechRecognitionEvent = mod.useSpeechRecognitionEvent;
} catch {
  // 原生模块未构建时降级，不阻断工具栏渲染。
}

export default function useSpeechToText({
  valueRef,
  selectionRef,
  runEditorCommand,
  onChangeText,
  onSelectionUpdate,
}) {
  const { language, t } = useLanguage();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const sttSnapshot = useRef({ text: "", cursorPos: 0 });

  useSpeechRecognitionEvent("start", () => {
    setIsListening(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  });

  useSpeechRecognitionEvent("end", () => {
    setIsListening(false);
  });

  useSpeechRecognitionEvent("result", (event) => {
    const text = event.results[0]?.transcript || "";
    if (event.isFinal) {
      setTranscript((prev) => prev + text);
      setInterimText("");
    } else {
      setInterimText(text);
    }
  });

  useSpeechRecognitionEvent("error", (event) => {
    console.warn("Speech recognition error:", event.error, event.message);
    setIsListening(false);
    setInterimText("");
  });

  useEffect(() => {
    if (isListening) {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.3,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
      );
      anim.start();
      return () => anim.stop();
    }

    pulseAnim.setValue(1);
    return undefined;
  }, [isListening, pulseAnim]);

  const handleStartListening = useCallback(async () => {
    if (!ExpoSpeechRecognitionModule) {
      Alert.alert(
        t("thoughts.editor.speechRequiresRebuildTitle", "需要重新构建"),
        t(
          "thoughts.editor.speechRequiresRebuildMessage",
          "语音转文字功能需要运行 npx expo run:ios 重新构建原生应用后才能使用。",
        ),
      );
      return;
    }

    const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!result.granted) {
      console.warn("Speech recognition permissions not granted");
      return;
    }

    sttSnapshot.current = {
      text: valueRef.current || "",
      cursorPos: selectionRef.current.start || 0,
    };
    setTranscript("");
    setInterimText("");

    ExpoSpeechRecognitionModule.start({
      lang: language === LANGUAGE_MODES.EN ? "en-US" : "zh-CN",
      interimResults: true,
      continuous: true,
      addsPunctuation: true,
      iosTaskHint: "dictation",
    });
  }, [language, selectionRef, t, valueRef]);

  const clearSpeechState = useCallback(() => {
    setTranscript("");
    setInterimText("");
    setIsListening(false);
  }, []);

  const handleConfirmStt = useCallback(() => {
    ExpoSpeechRecognitionModule?.stop?.();
    const finalText = transcript + interimText;
    if (finalText.trim()) {
      if (runEditorCommand("insertText", { text: finalText })) {
        clearSpeechState();
        return;
      }

      const { text, cursorPos } = sttSnapshot.current;
      const before = text.substring(0, cursorPos);
      const after = text.substring(cursorPos);
      const newText = before + finalText + after;
      const newCursorPos = cursorPos + finalText.length;
      onChangeText?.(newText);
      if (onSelectionUpdate) {
        setTimeout(
          () => onSelectionUpdate({ start: newCursorPos, end: newCursorPos }),
          50,
        );
      }
    }
    clearSpeechState();
  }, [
    clearSpeechState,
    interimText,
    onChangeText,
    onSelectionUpdate,
    runEditorCommand,
    transcript,
  ]);

  const handleCancelStt = useCallback(() => {
    ExpoSpeechRecognitionModule?.abort?.();
    clearSpeechState();
  }, [clearSpeechState]);

  return {
    displayText: transcript + interimText,
    handleCancelStt,
    handleConfirmStt,
    handleStartListening,
    isListening,
    pulseAnim,
  };
}

import { useCallback, useRef, useState } from "react";
import { Animated } from "react-native";

export default function useTidalRecordPanel() {
  const [isDiaryView, setIsDiaryView] = useState(false);
  const [recordCardTab, setRecordCardTab] = useState("diary");
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const closeRecordPanel = useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => setIsDiaryView(false));
  }, [fadeAnim]);

  const openDiaryTab = useCallback(() => {
    fadeAnim.setValue(0);
    setRecordCardTab("diary");
    setIsDiaryView(true);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const openThoughtsTab = useCallback(() => {
    fadeAnim.setValue(0);
    setRecordCardTab("thoughts");
    setIsDiaryView(true);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  return {
    isDiaryView,
    recordCardTab,
    fadeAnim,
    closeRecordPanel,
    openDiaryTab,
    openThoughtsTab,
  };
}

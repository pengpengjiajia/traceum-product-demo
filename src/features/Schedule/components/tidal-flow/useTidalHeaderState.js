import { useEffect, useRef, useState } from "react";
import { Animated } from "react-native";

export default function useTidalHeaderState({ exploreLabel, isDaseinView }) {
  const titleFade = useRef(new Animated.Value(1)).current;
  const targetTitle = exploreLabel || (isDaseinView ? "朝向" : "当下");
  const [displayedTitle, setDisplayedTitle] = useState(() => targetTitle);

  useEffect(() => {
    if (displayedTitle === targetTitle) return;

    Animated.timing(titleFade, {
      toValue: 0,
      duration: 140,
      useNativeDriver: true,
    }).start(() => {
      setDisplayedTitle(targetTitle);
      Animated.timing(titleFade, {
        toValue: 1,
        duration: 140,
        useNativeDriver: true,
      }).start();
    });
  }, [displayedTitle, targetTitle, titleFade]);

  return {
    titleFade,
    displayedTitle,
  };
}

import { useEffect, useRef, useState } from "react";
import { Animated } from "react-native";

export default function useTidalHeaderState({ exploreLabel, modeLabel }) {
  const titleFade = useRef(new Animated.Value(1)).current;
  const targetTitle = exploreLabel || modeLabel;
  const targetIsContextTitle = !!exploreLabel;
  const [displayedTitle, setDisplayedTitle] = useState(() => targetTitle);
  const [displayedIsContextTitle, setDisplayedIsContextTitle] = useState(
    () => targetIsContextTitle,
  );

  useEffect(() => {
    if (
      displayedTitle === targetTitle &&
      displayedIsContextTitle === targetIsContextTitle
    ) {
      return;
    }

    Animated.timing(titleFade, {
      toValue: 0,
      duration: 140,
      useNativeDriver: true,
    }).start(() => {
      setDisplayedTitle(targetTitle);
      setDisplayedIsContextTitle(targetIsContextTitle);
      Animated.timing(titleFade, {
        toValue: 1,
        duration: 140,
        useNativeDriver: true,
      }).start();
    });
  }, [displayedIsContextTitle, displayedTitle, targetIsContextTitle, targetTitle, titleFade]);

  return {
    titleFade,
    displayedTitle,
    displayedIsContextTitle,
  };
}

/**
 * PlanPanoramaScreen — 规划全景
 */

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Animated, LayoutAnimation, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useScheduleData } from "../hooks/useScheduleData";
import usePlanPanoramaData from "../hooks/usePlanPanoramaData";
import usePlanPanoramaCreateActions from "../hooks/usePlanPanoramaCreateActions";
import PlanPanoramaHeader from "../components/panorama/PlanPanoramaHeader";
import PlanPanoramaListView from "../components/panorama/PlanPanoramaListView";
import GlassIconButton from "@shared/components/ui/GlassAddButton";
import { getOrCreatePlanningBoard } from "@shared/database";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { getTodayDate } from "@shared/utils/date";
import { getStyles } from "./PlanPanoramaScreen.styles";
import { enableLayoutAnimationExperimental } from "@shared/platform/layoutAnimation";

enableLayoutAnimationExperimental();

const PANORAMA_SCOPE_CURRENT = "current";
const PANORAMA_SCOPE_ALL = "all";
const PANORAMA_SCOPE_LAYOUT_ANIMATION = {
  duration: 240,
  create: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
  update: {
    type: LayoutAnimation.Types.easeInEaseOut,
  },
  delete: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
};

const PlanPanoramaScreen = ({ navigation }) => {
  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getStyles(ac), [ac]);
  const insets = useSafeAreaInsets();
  const [todayStr, setTodayStr] = useState(() => getTodayDate());
  const [panoramaScope, setPanoramaScope] = useState(PANORAMA_SCOPE_CURRENT);
  const scopeTransition = useRef(new Animated.Value(1)).current;
  const scopeRevealTransition = useRef(new Animated.Value(1)).current;
  const scopeTransitioningRef = useRef(false);

  const { plans, habitLogs, loadPlans, loadHabitLogs } = useScheduleData(() => {});

  const isCheckedToday = useCallback(
    (id) => habitLogs[id]?.has(todayStr) || false,
    [habitLogs, todayStr],
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      setTodayStr(getTodayDate());
      loadPlans();
      loadHabitLogs();
    });
    return unsubscribe;
  }, [navigation, loadPlans, loadHabitLogs]);

  const { goalGroups, standaloneGroup, hasAnyPlans } = usePlanPanoramaData({
    plans,
    scope: panoramaScope,
    dateStr: todayStr,
  });
  const { openCreateMenu } = usePlanPanoramaCreateActions({
    plans,
    loadPlans,
    navigation,
    todayStr,
  });
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const onOpenPlanDetail = useCallback(
    (plan, type) => {
      if (!plan) {
        return;
      }

      navigation.navigate("SchedulePlanDetail", {
        detailType: type || plan.type,
        plan,
      });
    },
    [navigation],
  );

  const handleOpenPlanningBoard = useCallback(async () => {
    const board = await getOrCreatePlanningBoard();
    if (board?.id) {
      navigation.navigate("Whiteboard", { board, boardType: "panorama" });
    }
  }, [navigation]);

  const handleTogglePanoramaScope = useCallback(() => {
    if (scopeTransitioningRef.current) {
      return;
    }

    const nextScope =
      panoramaScope === PANORAMA_SCOPE_CURRENT
        ? PANORAMA_SCOPE_ALL
        : PANORAMA_SCOPE_CURRENT;

    scopeTransitioningRef.current = true;
    scopeTransition.setValue(0);
    if (nextScope === PANORAMA_SCOPE_ALL) {
      scopeRevealTransition.setValue(0);
    }

    LayoutAnimation.configureNext(PANORAMA_SCOPE_LAYOUT_ANIMATION);
    setPanoramaScope(nextScope);

    Animated.parallel([
      Animated.timing(scopeTransition, {
        toValue: 1,
        duration: 140,
        useNativeDriver: true,
      }),
      nextScope === PANORAMA_SCOPE_ALL
        ? Animated.timing(scopeRevealTransition, {
          toValue: 1,
          duration: PANORAMA_SCOPE_LAYOUT_ANIMATION.duration,
          useNativeDriver: true,
        })
        : Animated.delay(PANORAMA_SCOPE_LAYOUT_ANIMATION.duration),
    ]).start(() => {
      scopeTransitioningRef.current = false;
    });
  }, [panoramaScope, scopeRevealTransition, scopeTransition]);

  const fabBottom = useMemo(
    () => Math.max(insets.bottom + 16, 24),
    [insets.bottom],
  );

  return (
    <View style={styles.container}>
      <PlanPanoramaHeader
        styles={styles}
        ac={ac}
        topInset={insets.top}
        onBack={() => navigation.goBack()}
        scope={panoramaScope}
        scopeTransition={scopeTransition}
        onToggleScope={handleTogglePanoramaScope}
        handleOpenPlanningBoard={handleOpenPlanningBoard}
      />

      <View style={styles.panoramaListContainer}>
        <PlanPanoramaListView
          styles={styles}
          ac={ac}
          scope={panoramaScope}
          goalGroups={goalGroups}
          standaloneGroup={standaloneGroup}
          hasAnyPlans={hasAnyPlans}
          onOpenPlanDetail={onOpenPlanDetail}
          isCheckedToday={isCheckedToday}
          scopeRevealTransition={scopeRevealTransition}
        />
      </View>

      <GlassIconButton
        onPress={openCreateMenu}
        icon="add"
        size={52}
        iconSize={28}
        style={[styles.fabButton, { bottom: fabBottom }]}
      />
    </View>
  );
};

export default PlanPanoramaScreen;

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

const PlanPanoramaScreen = ({ navigation }) => {
  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getStyles(ac), [ac]);
  const insets = useSafeAreaInsets();
  const todayStr = useMemo(() => getTodayDate(), []);
  const [panoramaScope, setPanoramaScope] = useState(PANORAMA_SCOPE_CURRENT);
  const scopeTransition = useRef(new Animated.Value(1)).current;
  const scopeTransitioningRef = useRef(false);

  const { plans, habitLogs, loadPlans, loadHabitLogs } = useScheduleData(() => {});

  const isCheckedToday = useCallback(
    (id) => habitLogs[id]?.has(todayStr) || false,
    [habitLogs, todayStr],
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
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

    scopeTransitioningRef.current = true;
    Animated.timing(scopeTransition, {
      toValue: 0,
      duration: 140,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) {
        scopeTransitioningRef.current = false;
        return;
      }

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setPanoramaScope((currentScope) =>
        currentScope === PANORAMA_SCOPE_CURRENT
          ? PANORAMA_SCOPE_ALL
          : PANORAMA_SCOPE_CURRENT,
      );

      Animated.timing(scopeTransition, {
        toValue: 1,
        duration: 140,
        useNativeDriver: true,
      }).start(() => {
        scopeTransitioningRef.current = false;
      });
    });
  }, [scopeTransition]);

  const listTransitionStyle = useMemo(() => ({
    opacity: scopeTransition,
    transform: [
      {
        translateY: scopeTransition.interpolate({
          inputRange: [0, 1],
          outputRange: [6, 0],
        }),
      },
    ],
  }), [scopeTransition]);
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

      <Animated.View style={[styles.panoramaListTransition, listTransitionStyle]}>
        <PlanPanoramaListView
          styles={styles}
          ac={ac}
          scope={panoramaScope}
          goalGroups={goalGroups}
          standaloneGroup={standaloneGroup}
          hasAnyPlans={hasAnyPlans}
          onOpenPlanDetail={onOpenPlanDetail}
          isCheckedToday={isCheckedToday}
        />
      </Animated.View>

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

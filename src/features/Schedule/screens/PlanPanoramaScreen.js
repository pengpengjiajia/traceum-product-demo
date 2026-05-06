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
import { openWhiteboard } from "@shared/navigation/openWhiteboard";
import { getTodayDate } from "@shared/utils/date";
import { getStyles } from "./PlanPanoramaScreen.styles";
import { enableLayoutAnimationExperimental } from "@shared/platform/layoutAnimation";

enableLayoutAnimationExperimental();

const PANORAMA_SCOPE_CURRENT = "current";
const PANORAMA_SCOPE_ALL = "all";
const PANORAMA_SCOPE_OVERDUE = "overdue";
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

const PlanPanoramaScreen = ({ navigation, route }) => {
  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getStyles(ac), [ac]);
  const insets = useSafeAreaInsets();
  const routeParams = route?.params || {};
  const initialScope =
    routeParams.panoramaScope === PANORAMA_SCOPE_OVERDUE
      ? PANORAMA_SCOPE_OVERDUE
      : PANORAMA_SCOPE_CURRENT;
  const isOverdueReviewMode = initialScope === PANORAMA_SCOPE_OVERDUE;
  const [todayStr, setTodayStr] = useState(() => getTodayDate());
  const [panoramaScope, setPanoramaScope] = useState(initialScope);
  const scopeTransition = useRef(new Animated.Value(1)).current;
  const scopeRevealTransition = useRef(new Animated.Value(1)).current;
  const scopeTransitioningRef = useRef(false);
  const consumedPlanningDraftRef = useRef(null);

  const { plans, loadPlans } = useScheduleData(() => {});

  useEffect(() => {
    if (routeParams.panoramaScope === PANORAMA_SCOPE_OVERDUE) {
      setPanoramaScope(PANORAMA_SCOPE_OVERDUE);
    }
  }, [routeParams.panoramaScope]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      setTodayStr(getTodayDate());
      loadPlans();
    });
    return unsubscribe;
  }, [navigation, loadPlans]);

  const { goalGroups, standaloneGroup, hasAnyPlans } = usePlanPanoramaData({
    plans,
    scope: panoramaScope,
    dateStr: todayStr,
  });
  const { openCreateMenu, openCreateFromThoughtDraft } = usePlanPanoramaCreateActions({
    plans,
    loadPlans,
    navigation,
    todayStr,
  });

  useEffect(() => {
    const draft = route?.params?.planningDraft;
    if (!draft?.type) {
      return;
    }

    const draftKey =
      draft.requestId ||
      `${draft.type}:${draft.sourceThoughtId || "unknown"}:${draft.title || ""}`;
    if (consumedPlanningDraftRef.current === draftKey) {
      return;
    }

    consumedPlanningDraftRef.current = draftKey;
    openCreateFromThoughtDraft(draft);
    navigation.setParams?.({ planningDraft: undefined });
  }, [navigation, openCreateFromThoughtDraft, route?.params?.planningDraft]);
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const onOpenPlanDetail = useCallback(
    (plan, type) => {
      if (!plan) {
        return;
      }

      navigation.push("SchedulePlanDetail", {
        detailType: type || plan.type,
        plan,
      });
    },
    [navigation],
  );

  const handleOpenPlanningBoard = useCallback(async () => {
    const board = await getOrCreatePlanningBoard();
    if (board?.id) {
      openWhiteboard(navigation, { board, boardType: "panorama" });
    }
  }, [navigation]);

  const handleTogglePanoramaScope = useCallback(() => {
    if (isOverdueReviewMode) {
      return;
    }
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
  }, [isOverdueReviewMode, panoramaScope, scopeRevealTransition, scopeTransition]);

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
        title={routeParams.title || "规划全景"}
        scope={panoramaScope}
        scopeTransition={scopeTransition}
        onToggleScope={handleTogglePanoramaScope}
        handleOpenPlanningBoard={handleOpenPlanningBoard}
        hideScopeToggle={isOverdueReviewMode}
        hidePlanningBoard={Boolean(routeParams.hidePlanningBoard)}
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
          scopeRevealTransition={scopeRevealTransition}
        />
      </View>

      {!routeParams.hideCreate ? (
        <GlassIconButton
          onPress={openCreateMenu}
          icon="add"
          size={52}
          iconSize={28}
          style={[styles.fabButton, { bottom: fabBottom }]}
        />
      ) : null}
    </View>
  );
};

export default PlanPanoramaScreen;

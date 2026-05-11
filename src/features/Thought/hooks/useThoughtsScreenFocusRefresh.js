import { useEffect, useRef } from "react";
import { THOUGHT_UNCATEGORIZED_ID } from "@shared/database";

export default function useThoughtsScreenFocusRefresh({
  navigation,
  activeDrawerTab,
  loadDiaries,
  loadThoughts,
  loadPlans,
  loadHabitLogs,
  loadCategoryBoards,
  loadTabContent,
}) {
  const activeDrawerTabRef = useRef(activeDrawerTab);
  activeDrawerTabRef.current = activeDrawerTab;

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      const jobs = [
        loadThoughts(),
      ];
      if (loadDiaries) jobs.push(loadDiaries());
      if (loadPlans) jobs.push(loadPlans());
      if (loadHabitLogs) jobs.push(loadHabitLogs());
      if (loadCategoryBoards) jobs.push(loadCategoryBoards());
      void Promise.all(jobs);

      const currentTab = activeDrawerTabRef.current;
      if (loadTabContent && currentTab && currentTab !== THOUGHT_UNCATEGORIZED_ID) {
        loadTabContent(currentTab);
      }
    });

    return unsubscribe;
  }, [
    navigation,
    loadCategoryBoards,
    loadDiaries,
    loadHabitLogs,
    loadPlans,
    loadTabContent,
    loadThoughts,
  ]);
}

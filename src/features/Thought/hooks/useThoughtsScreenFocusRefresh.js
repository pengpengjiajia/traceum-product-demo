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
      void Promise.all([
        loadDiaries(),
        loadThoughts(),
        loadPlans(),
        loadHabitLogs(),
        loadCategoryBoards(),
      ]);

      const currentTab = activeDrawerTabRef.current;
      if (currentTab && currentTab !== THOUGHT_UNCATEGORIZED_ID) {
        void loadTabContent(currentTab);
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

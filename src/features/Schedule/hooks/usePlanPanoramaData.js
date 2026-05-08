import { useCallback, useEffect, useMemo, useState } from "react";
import { getStagesByGoal } from "@shared/database/plans/stages";
import { useLanguage } from "@shared/i18n";
import { buildPlanPanoramaGroups } from "../utils/buildPlanPanoramaGroups";

export default function usePlanPanoramaData({ plans, scope, dateStr }) {
  const { t } = useLanguage();
  const [stagesMap, setStagesMap] = useState({});

  const goals = useMemo(
    () =>
      plans
        .filter((plan) => plan.type === "goal")
        .sort((a, b) => a.created_at - b.created_at),
    [plans],
  );

  const loadStages = useCallback(async () => {
    if (goals.length === 0) {
      setStagesMap({});
      return;
    }

    const results = await Promise.allSettled(
      goals.map(async (goal) => ({
        goalId: goal.id,
        stages: await getStagesByGoal(goal.id),
      })),
    );

    const nextMap = {};
    results.forEach((result) => {
      if (result.status !== "fulfilled") {
        return;
      }
      const { goalId, stages } = result.value;
      if (stages?.length > 0) {
        nextMap[goalId] = stages;
      }
    });
    setStagesMap(nextMap);
  }, [goals]);

  useEffect(() => {
    loadStages();
  }, [loadStages]);

  return useMemo(
    () => buildPlanPanoramaGroups({ plans, stagesMap, scope, dateStr, t }),
    [dateStr, plans, scope, stagesMap, t],
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { getStagesByGoal } from "@shared/database/plans/stages";
import { getSoulAttribute } from "@shared/theme/constants";

const activeFilter = (plan) => plan.status !== "done" && plan.status !== "farewell";

export default function usePlanPanoramaData({ plans }) {
  const [stagesMap, setStagesMap] = useState({});

  const goals = useMemo(
    () => plans.filter((plan) => plan.type === "goal").sort((a, b) => a.created_at - b.created_at),
    [plans],
  );

  const childrenByParent = useMemo(() => {
    const map = {};
    plans.forEach((plan) => {
      if (!plan.parent_id) {
        return;
      }
      if (!map[plan.parent_id]) {
        map[plan.parent_id] = [];
      }
      map[plan.parent_id].push(plan);
    });
    return map;
  }, [plans]);

  const getActiveActions = useCallback(
    (parentId) =>
      (childrenByParent[parentId] || []).filter(
        (plan) => plan.type === "habit" && activeFilter(plan),
      ),
    [childrenByParent],
  );

  const goalColorMap = useMemo(() => {
    const map = {};
    goals.forEach((goal) => {
      map[goal.id] = getSoulAttribute(goal.color_type).color;
    });
    return map;
  }, [goals]);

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

  const goalGroups = useMemo(
    () =>
      goals.map((goal) => {
        const color = goalColorMap[goal.id] || "#3C3C43";
        const stageMap = new Map();
        const stages = (stagesMap[goal.id] || []).map((stage) => {
          const nextStage = { ...stage, color, projects: [] };
          stageMap.set(nextStage.id, nextStage);
          return nextStage;
        });
        const looseChildren = [];

        (childrenByParent[goal.id] || []).forEach((child) => {
          if (child.type === "project") {
            const stage = child.stage_id ? stageMap.get(child.stage_id) : null;
            if (stage) {
              stage.projects.push(child);
            } else {
              looseChildren.push({ type: "project", item: child });
            }
            return;
          }

          if (child.type === "habit" && activeFilter(child)) {
            looseChildren.push({ type: "action", item: child });
          }
        });

        return { goal, color, stages, looseChildren, id: goal.id };
      }),
    [childrenByParent, goalColorMap, goals, stagesMap],
  );

  return {
    goalGroups,
    getActiveActions,
  };
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { getStagesByGoal } from "@shared/database/plans/stages";
import { getSoulAttribute } from "@shared/theme/constants";
import { shouldShowActionOnDate } from "../utils/actionDateFilter";

const FINAL_PLAN_STATUSES = new Set(["done", "farewell"]);
const FINAL_STAGE_STATUSES = new Set(["completed", "done", "farewell"]);
const SCOPE_ALL = "all";

const isWithinDateWindow = (record, dateStr) => {
  if (!dateStr) {
    return true;
  }
  if (record.start_date && dateStr < record.start_date) {
    return false;
  }
  if (record.end_date && dateStr > record.end_date) {
    return false;
  }
  return true;
};

const isStageCurrent = (stage, dateStr) =>
  !FINAL_STAGE_STATUSES.has(stage.status) && isWithinDateWindow(stage, dateStr);

export default function usePlanPanoramaData({ plans, scope, dateStr }) {
  const [stagesMap, setStagesMap] = useState({});
  const showAll = scope === SCOPE_ALL;

  const goals = useMemo(
    () =>
      plans
        .filter((plan) => plan.type === "goal")
        .sort((a, b) => a.created_at - b.created_at),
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

  const getProjectActions = useCallback(
    (parentId) =>
      (childrenByParent[parentId] || [])
        .filter((plan) => plan.type === "habit")
        .map((action) => ({
          ...action,
          isCurrent: shouldShowActionOnDate(action, dateStr),
        }))
        .filter((action) => showAll || action.isCurrent),
    [childrenByParent, dateStr, showAll],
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
        const visibleStageMap = new Map();
        const stages = [];
        const looseChildren = [];

        const ensureVisibleStage = (stage) => {
          if (visibleStageMap.has(stage.id)) {
            return visibleStageMap.get(stage.id);
          }
          visibleStageMap.set(stage.id, stage);
          stages.push(stage);
          return stage;
        };

        (stagesMap[goal.id] || []).forEach((stage) => {
          const nextStage = {
            ...stage,
            color,
            isCurrent: isStageCurrent(stage, dateStr),
            projects: [],
          };
          stageMap.set(nextStage.id, nextStage);
          if (showAll || nextStage.isCurrent) {
            ensureVisibleStage(nextStage);
          }
        });

        (childrenByParent[goal.id] || []).forEach((child) => {
          if (child.type === "project") {
            const actions = getProjectActions(child.id);
            const isCurrent =
              !FINAL_PLAN_STATUSES.has(child.status) &&
              (isWithinDateWindow(child, dateStr) || actions.length > 0);
            if (!showAll && !isCurrent) {
              return;
            }

            const project = { ...child, isCurrent, actions };
            const stage = child.stage_id ? stageMap.get(child.stage_id) : null;
            if (stage) {
              stage.isCurrent = stage.isCurrent || isCurrent;
              ensureVisibleStage(stage).projects.push(project);
            } else {
              looseChildren.push({ type: "project", item: project });
            }
            return;
          }

          if (child.type === "habit") {
            const action = {
              ...child,
              isCurrent: shouldShowActionOnDate(child, dateStr),
            };
            if (showAll || action.isCurrent) {
              looseChildren.push({ type: "action", item: action });
            }
          }
        });

        const isCurrent =
          !FINAL_PLAN_STATUSES.has(goal.status) &&
          (isWithinDateWindow(goal, dateStr) ||
            stages.length > 0 ||
            looseChildren.length > 0);

        if (!showAll && !isCurrent) {
          return null;
        }

        return {
          goal: { ...goal, isCurrent },
          color,
          stages,
          looseChildren,
          id: goal.id,
        };
      }),
    [childrenByParent, dateStr, getProjectActions, goalColorMap, goals, showAll, stagesMap],
  );

  return {
    goalGroups: goalGroups.filter(Boolean),
    hasAnyPlans: goals.length > 0,
  };
}

import { getSoulAttribute } from "@shared/theme/constants";
import { shouldShowActionOnDate } from "./actionDateFilter";

const FINAL_PLAN_STATUSES = new Set(["done", "farewell"]);
const FINAL_STAGE_STATUSES = new Set(["completed", "done", "farewell"]);
const SCOPE_ALL = "all";
const STANDALONE_GROUP_ID = "__standalone_projects__";
const STANDALONE_GROUP_COLOR = "#8E8E93";

export const isWithinDateWindow = (record, dateStr) => {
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

const buildChildrenByParent = (plans) => {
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
};

const getSortedGoals = (plans) =>
  plans
    .filter((plan) => plan.type === "goal")
    .sort((a, b) => a.created_at - b.created_at);

const getSortedStandalonePlans = (plans, type) =>
  plans
    .filter((plan) => plan.type === type && !plan.parent_id)
    .sort((a, b) => a.created_at - b.created_at);

const getGoalColorMap = (goals) => {
  const map = {};
  goals.forEach((goal) => {
    map[goal.id] = getSoulAttribute(goal.color_type).color;
  });
  return map;
};

const getVisibleProjectActions = ({
  childrenByParent,
  parentId,
  dateStr,
  showAll,
}) =>
  (childrenByParent[parentId] || [])
    .filter((plan) => plan.type === "habit")
    .map((action) => ({
      ...action,
      isCurrent: shouldShowActionOnDate(action, dateStr),
    }))
    .filter((action) => showAll || action.isCurrent);

const buildStandaloneGroup = ({ plans, childrenByParent, dateStr, showAll }) => {
  const looseChildren = [];

  getSortedStandalonePlans(plans, "project").forEach((projectPlan) => {
    const actions = getVisibleProjectActions({
      childrenByParent,
      parentId: projectPlan.id,
      dateStr,
      showAll,
    });
    const isCurrent =
      !FINAL_PLAN_STATUSES.has(projectPlan.status) &&
      (isWithinDateWindow(projectPlan, dateStr) || actions.length > 0);
    if (!showAll && !isCurrent) {
      return;
    }

    looseChildren.push({
      type: "project",
      item: { ...projectPlan, isCurrent, actions },
    });
  });

  getSortedStandalonePlans(plans, "habit").forEach((actionPlan) => {
    const action = {
      ...actionPlan,
      isCurrent: shouldShowActionOnDate(actionPlan, dateStr),
    };
    if (showAll || action.isCurrent) {
      looseChildren.push({ type: "action", item: action });
    }
  });

  if (looseChildren.length === 0) {
    return null;
  }

  return {
    goal: {
      id: STANDALONE_GROUP_ID,
      title: "独立项目",
      type: "goal",
      status: "active",
      isCurrent: looseChildren.some((child) => child.item.isCurrent !== false),
      isSynthetic: true,
    },
    color: STANDALONE_GROUP_COLOR,
    stages: [],
    looseChildren,
    id: STANDALONE_GROUP_ID,
  };
};

export const buildPlanPanoramaGroups = ({
  plans,
  stagesMap,
  scope,
  dateStr,
}) => {
  const showAll = scope === SCOPE_ALL;
  const goals = getSortedGoals(plans);
  const childrenByParent = buildChildrenByParent(plans);
  const goalColorMap = getGoalColorMap(goals);

  const goalGroups = goals.map((goal) => {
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
        const actions = getVisibleProjectActions({
          childrenByParent,
          parentId: child.id,
          dateStr,
          showAll,
        });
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
  });

  const standaloneGroup = buildStandaloneGroup({
    plans,
    childrenByParent,
    dateStr,
    showAll,
  });
  const visibleGroups = goalGroups.filter(Boolean);
  if (standaloneGroup) {
    visibleGroups.push(standaloneGroup);
  }

  return {
    goalGroups: visibleGroups,
    hasAnyPlans: plans.some((plan) =>
      plan.type === "goal" ||
      plan.type === "project" ||
      plan.type === "habit"),
  };
};

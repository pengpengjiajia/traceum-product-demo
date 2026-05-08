import { getSoulAttribute } from "@shared/theme/constants";

const FINAL_PLAN_STATUSES = new Set(["done", "farewell", "completed"]);
const FINAL_STAGE_STATUSES = new Set(["completed", "done", "farewell"]);
// done/completed 在日期窗口内时不视为终态（用户延后了 end_date）
const DATE_RESETTABLE_STATUSES = new Set(["done", "completed"]);
const SCOPE_ALL = "all";
const SCOPE_OVERDUE = "overdue";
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

/**
 * P1 铁律防御：status 是 done/completed 但 end_date 仍在未来时，
 * 视为非终态（用户已延后日期，DB status 尚未同步重置）。
 * farewell 始终是终态，不受日期影响。
 * 没有 end_date 的 done plan 仍然视为终态（用户明确标记完成）。
 */
const isEffectivelyFinal = (plan, dateStr) => {
  if (!FINAL_PLAN_STATUSES.has(plan.status)) {
    return false;
  }
  // 只有当 end_date 存在且尚未过期时，才认为 done/completed 不是真正的终态
  if (
    DATE_RESETTABLE_STATUSES.has(plan.status) &&
    plan.end_date &&
    dateStr &&
    dateStr <= plan.end_date
  ) {
    return false;
  }
  return true;
};

const isStageCurrent = (stage, dateStr) =>
  !FINAL_STAGE_STATUSES.has(stage.status) && isWithinDateWindow(stage, dateStr);

const isActionCurrentForPanorama = (action, dateStr) =>
  !isEffectivelyFinal(action, dateStr) && isWithinDateWindow(action, dateStr);

const isPlanOverdue = (plan, dateStr) =>
  Boolean(dateStr && plan?.end_date && dateStr > plan.end_date) &&
  !isEffectivelyFinal(plan, dateStr);

const isStageOverdue = (stage, dateStr) =>
  Boolean(dateStr && stage?.end_date && dateStr > stage.end_date) &&
  !FINAL_STAGE_STATUSES.has(stage.status);

const selectCurrentStageForFallback = (goalStages, stageMap) => {
  const activeStages = goalStages.filter((stage) => stage.status === "active");
  const openStages = goalStages.filter((stage) => !FINAL_STAGE_STATUSES.has(stage.status));
  const currentStage =
    activeStages[activeStages.length - 1] ||
    openStages[openStages.length - 1] ||
    goalStages[0] ||
    null;
  return currentStage ? stageMap.get(currentStage.id) || null : null;
};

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

const getSortedStandaloneActions = (plans, planById) =>
  plans
    .filter((plan) => {
      if (plan.type !== "habit") {
        return false;
      }
      if (!plan.parent_id) {
        return true;
      }
      return planById.get(plan.parent_id)?.type !== "project";
    })
    .sort((a, b) => a.created_at - b.created_at);

const getGoalColorMap = (goals) => {
  const map = {};
  goals.forEach((goal) => {
    map[goal.id] = getSoulAttribute(goal.color_type).color;
  });
  return map;
};

const getPlanByIdMap = (plans) => {
  const map = new Map();
  plans.forEach((plan) => {
    map.set(plan.id, plan);
  });
  return map;
};

const getVisibleProjectActions = ({
  childrenByParent,
  parentId,
  dateStr,
  showAll,
  showOverdue,
}) =>
  (childrenByParent[parentId] || [])
    .filter((plan) => plan.type === "habit")
    .map((action) => {
      const isCurrent = isActionCurrentForPanorama(action, dateStr);
      return {
        ...action,
        isCurrent: showOverdue ? true : isCurrent,
        isOverdue: isPlanOverdue(action, dateStr),
      };
    })
    .filter((action) => showAll || (showOverdue ? action.isOverdue : action.isCurrent));

const buildStandaloneGroup = ({
  plans,
  childrenByParent,
  planById,
  dateStr,
  showAll,
  showOverdue,
  t,
}) => {
  const projects = [];
  const actions = [];

  getSortedStandalonePlans(plans, "project").forEach((projectPlan) => {
    const actions = getVisibleProjectActions({
      childrenByParent,
      parentId: projectPlan.id,
      dateStr,
      showAll,
      showOverdue,
    });
    const isCurrent =
      !isEffectivelyFinal(projectPlan, dateStr) &&
      (isWithinDateWindow(projectPlan, dateStr) || actions.length > 0);
    const isOverdue = isPlanOverdue(projectPlan, dateStr) || actions.length > 0;
    if (!showAll && (showOverdue ? !isOverdue : !isCurrent)) {
      return;
    }

    projects.push({
      ...projectPlan,
      isCurrent: showOverdue ? true : isCurrent,
      isOverdue,
      actions,
    });
  });

  getSortedStandaloneActions(plans, planById).forEach((actionPlan) => {
    const action = {
      ...actionPlan,
      isCurrent: showOverdue ? true : isActionCurrentForPanorama(actionPlan, dateStr),
      isOverdue: isPlanOverdue(actionPlan, dateStr),
    };
    if (showAll || (showOverdue ? action.isOverdue : action.isCurrent)) {
      actions.push(action);
    }
  });

  if (projects.length === 0 && actions.length === 0) {
    return null;
  }

  return {
    id: STANDALONE_GROUP_ID,
    title: t
      ? t("planning.standaloneProjectsAndActions", "独立项目与行动")
      : "独立项目与行动",
    color: STANDALONE_GROUP_COLOR,
    projects,
    actions,
    isCurrent: [...projects, ...actions].some((item) => item.isCurrent !== false),
  };
};

export const buildPlanPanoramaGroups = ({
  plans,
  stagesMap,
  scope,
  dateStr,
  t,
}) => {
  const showAll = scope === SCOPE_ALL;
  const showOverdue = scope === SCOPE_OVERDUE;
  const goals = getSortedGoals(plans);
  const childrenByParent = buildChildrenByParent(plans);
  const planById = getPlanByIdMap(plans);
  const goalColorMap = getGoalColorMap(goals);

  const goalGroups = goals.map((goal) => {
    const color = goalColorMap[goal.id] || "#3C3C43";
    const stageMap = new Map();
    const visibleStageMap = new Map();
    const stages = [];
    const looseChildren = [];
    const goalStages = stagesMap[goal.id] || [];

    const ensureVisibleStage = (stage) => {
      if (visibleStageMap.has(stage.id)) {
        return visibleStageMap.get(stage.id);
      }
      visibleStageMap.set(stage.id, stage);
      stages.push(stage);
      return stage;
    };

    goalStages.forEach((stage) => {
      const stageCurrent = isStageCurrent(stage, dateStr);
      const nextStage = {
        ...stage,
        color,
        isCurrent: showOverdue ? true : stageCurrent,
        isOverdue: isStageOverdue(stage, dateStr),
        projects: [],
      };
      stageMap.set(nextStage.id, nextStage);
      if (showAll || (showOverdue ? nextStage.isOverdue : nextStage.isCurrent)) {
        ensureVisibleStage(nextStage);
      }
    });

    const primaryStage = selectCurrentStageForFallback(goalStages, stageMap);

    (childrenByParent[goal.id] || []).forEach((child) => {
      if (child.type === "project") {
        const stage = child.stage_id ? stageMap.get(child.stage_id) || primaryStage : primaryStage;
        const actions = getVisibleProjectActions({
          childrenByParent,
          parentId: child.id,
          dateStr,
          showAll,
          showOverdue,
        });
        const projectWindowCurrent =
          !isEffectivelyFinal(child, dateStr) &&
          (isWithinDateWindow(child, dateStr) || actions.length > 0);
        const isCurrent = (stage ? stage.isCurrent : true) && projectWindowCurrent;
        const isOverdue = isPlanOverdue(child, dateStr) || actions.length > 0;
        if (!showAll && (showOverdue ? !isOverdue : !isCurrent)) {
          return;
        }

        const project = {
          ...child,
          isCurrent: showOverdue ? true : isCurrent,
          isOverdue,
          actions,
        };
        if (stage) {
          stage.isCurrent = stage.isCurrent || isCurrent;
          stage.isOverdue = stage.isOverdue || isOverdue;
          ensureVisibleStage(stage).projects.push(project);
        } else {
          looseChildren.push({ type: "project", item: project });
        }
        return;
      }
      // Action can only belong to Project. Goal-parented legacy actions are
      // normalized into standaloneGroup by buildStandaloneGroup.
    });

    const isCurrent =
      !isEffectivelyFinal(goal, dateStr) &&
      (isWithinDateWindow(goal, dateStr) ||
        stages.length > 0 ||
        looseChildren.length > 0);
    const isOverdue =
      isPlanOverdue(goal, dateStr) ||
      stages.length > 0 ||
      looseChildren.length > 0;

    if (!showAll && (showOverdue ? !isOverdue : !isCurrent)) {
      return null;
    }

    return {
      goal: { ...goal, isCurrent: showOverdue ? true : isCurrent, isOverdue },
      color,
      stages,
      looseChildren,
      id: goal.id,
    };
  });

  const standaloneGroup = buildStandaloneGroup({
    plans,
    childrenByParent,
    planById,
    dateStr,
    showAll,
    showOverdue,
    t,
  });
  const visibleGroups = goalGroups.filter(Boolean);

  return {
    goalGroups: visibleGroups,
    standaloneGroup,
    hasAnyPlans: plans.some((plan) =>
      plan.type === "goal" ||
      plan.type === "project" ||
      plan.type === "habit"),
  };
};

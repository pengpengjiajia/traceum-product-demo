import {
  getActiveItemsForContextPicker,
  getAllCategories,
  getAllPlans,
  getAllStages,
} from "@shared/database";
import { getTodayDate } from "@shared/utils/date";

const EMPTY_DATA = {
  visions: [],
  stages: [],
  projects: [],
  actions: [],
  visionGroups: [],
  orphanProjects: [],
  orphanActions: [],
  items: [],
  categories: [],
  inboxItems: [],
  categoryNodes: [],
};

const isGoalLikeType = (type) => type === "goal" || type === "vision";

const isArchivedPlan = (plan) => plan.status === "archived";
const isFarewellPlan = (plan) => plan.status === "farewell";
const isCompletedPlan = (plan) => plan.status === "done" || isFarewellPlan(plan);

const normalizePlanDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    const year = String(value.getFullYear());
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(/[./]/g, "-").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(normalized) ? normalized : null;
};

const isExpiredPlanForContextPicker = (plan, type, today = getTodayDate()) => {
  if (plan?.type !== type) return false;
  const endDate = normalizePlanDate(plan.end_date);
  return Boolean(endDate && today && endDate < today);
};

const getSelectablePlans = async (targetType) => {
  const allPlans = await getAllPlans();

  if (
    targetType === "action" ||
    targetType === "project" ||
    targetType === "link_action"
  ) {
    const selectablePlans = allPlans.filter(
      (plan) => !isArchivedPlan(plan) && !isFarewellPlan(plan),
    );

    if (targetType === "action") {
      const today = getTodayDate();
      return selectablePlans.filter(
        (plan) => !isExpiredPlanForContextPicker(plan, "project", today),
      );
    }

    if (targetType === "link_action") {
      const today = getTodayDate();
      return selectablePlans.filter(
        (plan) => !isExpiredPlanForContextPicker(plan, "habit", today),
      );
    }

    return selectablePlans;
  }

  return allPlans.filter((plan) => !isArchivedPlan(plan) && !isCompletedPlan(plan));
};

const getActiveItems = async () => getActiveItemsForContextPicker();

const groupBy = (rows, getKey) => {
  const map = new Map();
  rows.forEach((row) => {
    const key = getKey(row);
    if (!key) return;
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key).push(row);
  });
  return map;
};

const attachProjectActions = (projects, actionsByProject) =>
  projects.map((project) => ({
    ...project,
    actions: actionsByProject.get(project.id) || [],
  }));

const buildVisionGroups = ({ visions, stages, projects, actions }) => {
  const actionsByProject = groupBy(actions, (action) => action.parent_id || null);
  const projectsByStage = groupBy(projects, (project) => project.stage_id || null);
  const directProjectsByGoal = groupBy(
    projects.filter((project) => project.parent_id && !project.stage_id),
    (project) => project.parent_id,
  );

  const visionGroups = visions.map((vision) => ({
    vision,
    stages: stages
      .filter((stage) => stage.plan_id === vision.id)
      .map((stage) => ({
        stage,
        projects: attachProjectActions(
          projectsByStage.get(stage.id) || [],
          actionsByProject,
        ),
      })),
    directProjects: attachProjectActions(
      directProjectsByGoal.get(vision.id) || [],
      actionsByProject,
    ),
  }));

  return {
    visionGroups,
    orphanProjects: attachProjectActions(
      projects.filter((project) => !project.parent_id),
      actionsByProject,
    ),
    orphanActions: actions.filter((action) => !action.parent_id),
  };
};

const buildCategoryNodes = (categories, items, parentId = null) =>
  categories
    .filter((category) => (category.parent_id || null) === parentId)
    .map((category) => {
      const childNodes = buildCategoryNodes(categories, items, category.id);
      const categoryItems = items.filter((item) => item.category_id === category.id);
      return {
        ...category,
        children: childNodes,
        items: categoryItems,
      };
    })
    .filter((node) => node.children.length > 0 || node.items.length > 0);

const loadContextModeData = async (targetType) => {
  const [allPlans, allStages] = await Promise.all([
    getSelectablePlans(targetType),
    getAllStages(),
  ]);

  const visions = allPlans.filter((plan) => isGoalLikeType(plan.type));
  const projects = allPlans.filter((plan) => plan.type === "project");
  const actions = allPlans.filter((plan) => plan.type === "habit");
  const { visionGroups, orphanProjects, orphanActions } = buildVisionGroups({
    visions,
    stages: allStages,
    projects,
    actions,
  });

  return {
    ...EMPTY_DATA,
    visions,
    stages: allStages,
    projects,
    actions,
    visionGroups,
    orphanProjects,
    orphanActions,
  };
};

const loadItemModeData = async () => {
  const [allItems, allCategories] = await Promise.all([
    getActiveItems(),
    getAllCategories("warehouse"),
  ]);

  const categoryIds = new Set(allCategories.map((category) => category.id));
  const inboxItems = allItems.filter(
    (item) => !item.category_id || !categoryIds.has(item.category_id),
  );

  return {
    ...EMPTY_DATA,
    items: allItems,
    categories: allCategories,
    inboxItems,
    categoryNodes: buildCategoryNodes(allCategories, allItems),
  };
};

export const loadContextPickerData = async ({ mode, targetType }) => {
  if (mode === "item") {
    return loadItemModeData();
  }
  return loadContextModeData(targetType);
};

import { useCallback } from "react";
import { addProject, getPlanById, insertPlan } from "@shared/database";
import { useLanguage } from "@shared/i18n";
import { getPlanTypeLabel } from "@shared/i18n/domainLabels";
import { prompt, showActionSheetWithOptions } from "@shared/services/platformDialogs";

const DIALOG_CHAIN_DELAY_MS = 260;
const CREATE_DETAIL_BY_TYPE = {
  habit: "habit-create",
  project: "project-create",
  goal: "goal-create",
};

const normalizePlanningDraft = (draft, todayStr) => {
  if (!draft || !CREATE_DETAIL_BY_TYPE[draft.type]) {
    return null;
  }

  return {
    requestId: draft.requestId || `draft-${Date.now()}`,
    source: draft.source || "thought",
    sourceThoughtId: draft.sourceThoughtId ? String(draft.sourceThoughtId) : null,
    type: draft.type,
    title: (draft.title || "").trim(),
    content: draft.content || "",
    images: Array.isArray(draft.images) ? draft.images.filter(Boolean) : [],
    startDate: draft.startDate || todayStr,
    endDate: draft.endDate || null,
    colorType: draft.colorType || "pure",
  };
};

export default function usePlanPanoramaCreateActions({
  plans,
  loadPlans,
  navigation,
  todayStr,
}) {
  const { t } = useLanguage();

  const promptAddGoal = useCallback(() => {
    prompt(
      t("planning.create.addGoalTitle", "新增长期目标"),
      t("planning.create.addGoalMessage", "输入目标名称："),
      async (name) => {
        const title = name?.trim();
        if (!title) {
          return;
        }

        const created = await insertPlan(
          "goal",
          title,
          "",
          todayStr,
          null,
          null,
          0,
          "pure",
          null,
          null,
          null,
        );
        await loadPlans();
        if (created) {
          navigation.push("SchedulePlanDetail", {
            detailType: "goal",
            plan: created,
          });
        }
      },
      "plain-text",
      "",
    );
  }, [loadPlans, navigation, t, todayStr]);

  const promptAddProject = useCallback(
    () => {
      prompt(
        t("planning.create.addProjectTitle", "新增项目"),
        t("planning.create.addProjectMessage", "输入项目名称："),
        async (name) => {
          const title = name?.trim();
          if (!title) {
            return;
          }

          const projectId = await addProject(null, title, null, "", null, todayStr);
          await loadPlans();
          const createdProject = await getPlanById(projectId);
          if (createdProject) {
            navigation.push("SchedulePlanDetail", {
              detailType: "project",
              plan: createdProject,
            });
          }
        },
        "plain-text",
        "",
      );
    },
    [loadPlans, navigation, t, todayStr],
  );

  const openActionCreator = useCallback(
    (projectOrId, createDraft = null) => {
      const parentProject =
        typeof projectOrId === "object"
          ? projectOrId
          : plans.find((plan) => plan.id === projectOrId) || null;

      navigation.push("SchedulePlanDetail", {
        detailType: "habit-create",
        parentPlanId: parentProject?.id || projectOrId || null,
        parentPlan: parentProject,
        createDraft,
      });
    },
    [navigation, plans],
  );

  const openCreateFromThoughtDraft = useCallback(
    (draft) => {
      const normalizedDraft = normalizePlanningDraft(draft, todayStr);
      if (!normalizedDraft) {
        return;
      }

      if (normalizedDraft.type === "habit") {
        openActionCreator(null, normalizedDraft);
        return;
      }

      navigation.push("SchedulePlanDetail", {
        detailType: CREATE_DETAIL_BY_TYPE[normalizedDraft.type],
        createDraft: normalizedDraft,
      });
    },
    [navigation, openActionCreator, todayStr],
  );

  const openCreateMenu = useCallback(() => {
    showActionSheetWithOptions(
      {
        title: t("planning.create.addPlanningTitle", "新增规划"),
        options: [
          getPlanTypeLabel("goal", t),
          getPlanTypeLabel("project", t),
          getPlanTypeLabel("habit", t),
          t("common.cancel", "取消"),
        ],
        cancelButtonIndex: 3,
      },
      (selectedIndex) => {
        if (selectedIndex === 0) {
          setTimeout(promptAddGoal, DIALOG_CHAIN_DELAY_MS);
        } else if (selectedIndex === 1) {
          setTimeout(promptAddProject, DIALOG_CHAIN_DELAY_MS);
        } else if (selectedIndex === 2) {
          setTimeout(() => openActionCreator(), DIALOG_CHAIN_DELAY_MS);
        }
      },
    );
  }, [openActionCreator, promptAddGoal, promptAddProject, t]);

  return {
    openCreateMenu,
    openCreateFromThoughtDraft,
  };
}

import { useCallback, useMemo } from "react";
import { Alert } from "react-native";
import { addProject, getPlanById, insertPlan } from "@shared/database";
import { prompt, showActionSheetWithOptions } from "@shared/services/platformDialogs";

const FINAL_PLAN_STATUSES = new Set(["done", "farewell"]);
const DIALOG_CHAIN_DELAY_MS = 260;

const isEditablePlan = (plan) => !FINAL_PLAN_STATUSES.has(plan.status);

export default function usePlanPanoramaCreateActions({
  plans,
  loadPlans,
  navigation,
  todayStr,
}) {
  const availableGoals = useMemo(
    () => plans.filter((plan) => plan.type === "goal" && isEditablePlan(plan)),
    [plans],
  );
  const availableProjects = useMemo(
    () => plans.filter((plan) => plan.type === "project" && isEditablePlan(plan)),
    [plans],
  );

  const promptAddGoal = useCallback(() => {
    prompt(
      "新增长期目标",
      "输入目标名称：",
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
          navigation.navigate("SchedulePlanDetail", {
            detailType: "goal",
            plan: created,
          });
        }
      },
      "plain-text",
      "",
    );
  }, [loadPlans, navigation, todayStr]);

  const promptAddProject = useCallback(
    (goalId = null) => {
      const parentGoal = goalId
        ? availableGoals.find((goal) => goal.id === goalId)
        : null;
      prompt(
        "新增项目",
        parentGoal ? `归属：${parentGoal.title}` : "不关联长期目标",
        async (name) => {
          const title = name?.trim();
          if (!title) {
            return;
          }

          const projectId = await addProject(goalId, title, null, "", null, todayStr);
          await loadPlans();
          const createdProject = await getPlanById(projectId);
          if (createdProject) {
            navigation.navigate("SchedulePlanDetail", {
              detailType: "project",
              plan: createdProject,
            });
          }
        },
        "plain-text",
        "",
      );
    },
    [availableGoals, loadPlans, navigation, todayStr],
  );

  const selectProjectGoal = useCallback(() => {
    const goalOptions = availableGoals.map((goal) => goal.title);
    const standaloneIndex = goalOptions.length;
    const cancelIndex = goalOptions.length + 1;

    showActionSheetWithOptions(
      {
        title: "新增项目",
        message: "选择项目所属长期目标",
        options: [...goalOptions, "不关联长期目标", "取消"],
        cancelButtonIndex: cancelIndex,
      },
      (selectedIndex) => {
        if (selectedIndex === cancelIndex) {
          return;
        }

        const goalId =
          selectedIndex === standaloneIndex
            ? null
            : availableGoals[selectedIndex]?.id || null;
        setTimeout(() => promptAddProject(goalId), DIALOG_CHAIN_DELAY_MS);
      },
    );
  }, [availableGoals, promptAddProject]);

  const openActionCreator = useCallback(
    (projectOrId) => {
      const parentProject =
        typeof projectOrId === "object"
          ? projectOrId
          : plans.find((plan) => plan.id === projectOrId) || null;

      navigation.navigate("SchedulePlanDetail", {
        detailType: "habit-create",
        parentPlanId: parentProject?.id || projectOrId || null,
        parentPlan: parentProject,
      });
    },
    [navigation, plans],
  );

  const selectActionProject = useCallback(() => {
    if (availableProjects.length === 0) {
      Alert.alert("先创建项目", "行动需要归属到项目。", [
        { text: "取消", style: "cancel" },
        {
          text: "新增项目",
          onPress: () => setTimeout(selectProjectGoal, DIALOG_CHAIN_DELAY_MS),
        },
      ]);
      return;
    }

    if (availableProjects.length === 1) {
      openActionCreator(availableProjects[0]);
      return;
    }

    const projectOptions = availableProjects.map((project) => {
      const parentGoal = project.parent_id
        ? plans.find((plan) => plan.id === project.parent_id)
        : null;
      return parentGoal ? `${parentGoal.title} / ${project.title}` : project.title;
    });
    const cancelIndex = projectOptions.length;

    showActionSheetWithOptions(
      {
        title: "新增行动",
        message: "选择行动所属项目",
        options: [...projectOptions, "取消"],
        cancelButtonIndex: cancelIndex,
      },
      (selectedIndex) => {
        if (selectedIndex === cancelIndex) {
          return;
        }

        const selectedProject = availableProjects[selectedIndex];
        if (selectedProject) {
          openActionCreator(selectedProject);
        }
      },
    );
  }, [availableProjects, openActionCreator, plans, selectProjectGoal]);

  const openCreateMenu = useCallback(() => {
    showActionSheetWithOptions(
      {
        title: "新增规划",
        options: ["长期目标", "项目", "行动", "取消"],
        cancelButtonIndex: 3,
      },
      (selectedIndex) => {
        if (selectedIndex === 0) {
          setTimeout(promptAddGoal, DIALOG_CHAIN_DELAY_MS);
        } else if (selectedIndex === 1) {
          selectProjectGoal();
        } else if (selectedIndex === 2) {
          selectActionProject();
        }
      },
    );
  }, [promptAddGoal, selectActionProject, selectProjectGoal]);

  return {
    openCreateMenu,
  };
}

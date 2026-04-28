import type {
  ProjectRecord,
  StageRecord,
} from "@shared/database/contracts";

import type {
  LoadProjectBacklinksFn,
  GroupedProjectsResult,
  StageThoughtGroup,
  StageThoughtProjectGroup,
} from "./useVisionDetail.types";
import { formatLocalDate } from "@shared/utils/date";

export const getGoalRange = (today = new Date()) => {
  const end = formatLocalDate(today);
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 27);
  const start = formatLocalDate(startDate);
  return { start, end };
};

export const groupProjectsByStage = (
  stageData: StageRecord[],
  allProjects: ProjectRecord[],
): GroupedProjectsResult => {
  const grouped: Record<string, ProjectRecord[]> = {};
  const orphans: ProjectRecord[] = [];

  for (const project of allProjects) {
    if (project.stage_id && stageData.some((stage) => stage.id === project.stage_id)) {
      if (!grouped[project.stage_id]) {
        grouped[project.stage_id] = [];
      }
      grouped[project.stage_id].push(project);
    } else {
      orphans.push(project);
    }
  }

  return { grouped, orphans };
};

const toThoughtProjectGroups = (
  results: PromiseSettledResult<StageThoughtProjectGroup | null>[],
): StageThoughtProjectGroup[] =>
  results
    .filter(
      (
        result,
      ): result is PromiseFulfilledResult<StageThoughtProjectGroup | null> =>
        result.status === "fulfilled" && !!result.value,
    )
    .map((result) => result.value);

export const loadStageThoughtGroups = async ({
  stageData,
  grouped,
  orphans,
  loadProjectBacklinks,
}: {
  stageData: StageRecord[];
  grouped: Record<string, ProjectRecord[]>;
  orphans: ProjectRecord[];
  loadProjectBacklinks: LoadProjectBacklinksFn;
}): Promise<StageThoughtGroup[]> => {
  const stageGroups = await Promise.all(
    stageData.map(async (stage) => {
      const projects = grouped[stage.id] || [];
      const projectThoughtResults = await Promise.allSettled(
        projects.map(async (project) => {
          const thoughts = await loadProjectBacklinks(String(project.id));
          if (thoughts.length === 0) {
            return null;
          }
          return { project, thoughts };
        }),
      );

      return {
        stage,
        projectThoughts: toThoughtProjectGroups(projectThoughtResults),
      };
    }),
  );

  const orphanThoughtResults = await Promise.allSettled(
    orphans.map(async (project) => {
      const thoughts = await loadProjectBacklinks(String(project.id));
      if (thoughts.length === 0) {
        return null;
      }
      return { project, thoughts };
    }),
  );

  const stageThoughts = stageGroups
    .filter(({ projectThoughts }) => projectThoughts.length > 0)
    .map(
      ({ stage, projectThoughts }): StageThoughtGroup => ({
        stage: { id: stage.id, title: stage.title },
        projectThoughts,
      }),
    );

  const orphanThoughts = toThoughtProjectGroups(orphanThoughtResults);
  if (orphanThoughts.length > 0) {
    stageThoughts.push({
      stage: { id: "__orphan__", title: "未分配项目" },
      projectThoughts: orphanThoughts,
    });
  }

  return stageThoughts;
};

export const formatVisionDate = (value?: string | null) => {
  if (!value) {
    return "";
  }
  const parts = value.split("-");
  if (parts.length === 3) {
    return `${parseInt(parts[1], 10)}月${parseInt(parts[2], 10)}日`;
  }
  return value;
};

import React from "react";
import ContextPicker from "@shared/components/domain/ContextPicker";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";
import { useLanguage } from "@shared/i18n";
import { ensureSingleStageForGoal, updateProjectStage } from "@shared/database";

const ProjectDetailAuxModals = ({ detail }) => {
  const { t } = useLanguage();
  const {
    project,
    onUpdate,
    loadDeepData,
    isEditingStartDate,
    isEditingEndDate,
    isLinkActionModalVisible,
    showContextPicker,
    showColorPicker,
    localStartDate,
    localEndDate,
    localColorType,
    setShowContextPicker,
    setShowColorPicker,
    setLocalColorType,
    setIsEditingStartDate,
    setIsEditingEndDate,
    setIsLinkActionModalVisible,
    handleSaveStartDate,
    handleSaveEndDate,
    handleLinkAction,
  } = detail;

  return (
    <>
      <CustomCalendarModal
        visible={isEditingStartDate}
        onClose={() => setIsEditingStartDate(false)}
        onDateSelect={handleSaveStartDate}
        selectedDate={localStartDate}
        title={t("planning.detail.selectStartDate", "选择开始日期")}
      />

      <CustomCalendarModal
        visible={isEditingEndDate}
        onClose={() => setIsEditingEndDate(false)}
        onDateSelect={handleSaveEndDate}
        selectedDate={localEndDate}
        title={t("planning.detail.selectEndDate", "选择结束日期")}
      />

      <ContextPicker
        visible={showContextPicker}
        onClose={() => setShowContextPicker(false)}
        onSelect={async (ctx) => {
          if (ctx) {
            if (ctx.type !== "vision") {
              return;
            }
            const newGoalId = ctx.id;
            const primaryStage = await ensureSingleStageForGoal(newGoalId);
            const newStageId = primaryStage?.id || null;

            if (newGoalId !== project.parent_id || newStageId !== project.stage_id) {
              await updateProjectStage(project.id, newGoalId, newStageId);
              project.parent_id = newGoalId;
              project.stage_id = newStageId;
              loadDeepData();
              onUpdate && onUpdate();
            }
          } else if (project.parent_id || project.stage_id) {
            await updateProjectStage(project.id, null, null);
            project.parent_id = null;
            project.stage_id = null;
            loadDeepData();
            onUpdate && onUpdate();
          }
        }}
        mode="context"
        targetType="project"
        selectedId={project.parent_id || null}
      />

      <ContextPicker
        visible={isLinkActionModalVisible}
        onClose={() => setIsLinkActionModalVisible(false)}
        onSelect={(ctx) => {
          if (ctx && ctx.type === "action") {
            handleLinkAction(ctx.id);
          }
        }}
        mode="context"
        targetType="link_action"
        selectedId={null}
      />

      <ColorLabelPicker
        visible={showColorPicker}
        onClose={() => setShowColorPicker(false)}
        currentColorType={localColorType}
        planId={project.id}
        onSelect={(newType) => {
          setLocalColorType(newType);
          onUpdate && onUpdate();
        }}
      />
    </>
  );
};

export default React.memo(ProjectDetailAuxModals);

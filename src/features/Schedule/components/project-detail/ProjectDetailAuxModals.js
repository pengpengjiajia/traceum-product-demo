import React from "react";
import ContextPicker from "@shared/components/domain/ContextPicker";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";
import { updateProjectStage } from "@shared/database";

const ProjectDetailAuxModals = ({ detail }) => {
  const {
    project,
    onUpdate,
    onOpenHabit,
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
        title="选择开始日期"
      />

      <CustomCalendarModal
        visible={isEditingEndDate}
        onClose={() => setIsEditingEndDate(false)}
        onDateSelect={handleSaveEndDate}
        selectedDate={localEndDate}
        title="选择结束日期"
      />

      <ContextPicker
        visible={showContextPicker}
        onClose={() => setShowContextPicker(false)}
        onSelect={async (ctx) => {
          if (ctx) {
            const newGoalId = ctx.type === "vision" ? ctx.id : ctx.rootId;
            const newStageId = ctx.type === "stage" ? ctx.id : null;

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
        selectedId={project.stage_id || project.parent_id}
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
        onAddNew={() => {
          setIsLinkActionModalVisible(false);
          setTimeout(() => {
            onOpenHabit && onOpenHabit(null, project);
          }, 350);
        }}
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

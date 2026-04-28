import React from "react";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import ScheduleDetailContextBadge from "../ScheduleDetailContextBadge";

const ProjectDetailHeader = ({ detail }) => {
  const { ac, onClose, handleMoreOptions, localColorType, setShowColorPicker } = detail;

  return (
    <PageSheetHeader
      onClose={onClose}
      closeIcon="chevron-back"
      backgroundColor={ac.pageBg}
      borderColor="none"
      center={
        <ScheduleDetailContextBadge
          onPress={() => setShowColorPicker(true)}
          colorType={localColorType}
          typeLabel="项目"
        />
      }
      right={
        <ToolbarIconButton
          onPress={handleMoreOptions}
          icon="ellipsis-horizontal"
          color={ac.text2}
        />
      }
    />
  );
};

export default React.memo(ProjectDetailHeader);

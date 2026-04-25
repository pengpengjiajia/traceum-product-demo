import React from "react";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import MetaBadge from "@shared/components/ui/MetaBadge";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { getSoulAttribute } from "@shared/theme/constants";

const ProjectDetailHeader = ({ detail }) => {
  const { ac, onClose, handleMoreOptions, localColorType, setShowColorPicker } = detail;
  const soul = getSoulAttribute(localColorType);

  return (
    <PageSheetHeader
      onClose={onClose}
      backgroundColor={ac.pageBg}
      center={
        <MetaBadge
          onPress={() => setShowColorPicker(true)}
          icon="folder-open"
          text={`${soul.label} · 项目`}
          trailingIcon="chevron-down"
          color={soul.color}
          backgroundColor={soul.color + "15"}
          borderColor={soul.color + "30"}
          iconSize={10}
          trailingIconSize={12}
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

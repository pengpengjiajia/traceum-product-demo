import React from "react";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import MetaBadge from "@shared/components/ui/MetaBadge";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { getSoulAttribute } from "@shared/theme/constants";

const PlanDetailHeader = ({
  ac,
  colorType,
  onClose,
  onMoreOptions,
  onOpenColorPicker,
}) => {
  const soul = getSoulAttribute(colorType);

  return (
    <PageSheetHeader
      onClose={onClose}
      backgroundColor={ac.pageBg}
      center={
        <MetaBadge
          onPress={onOpenColorPicker}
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
          onPress={onMoreOptions}
          icon="ellipsis-horizontal"
          color={ac.text2}
        />
      }
    />
  );
};

export default React.memo(PlanDetailHeader);

import React from "react";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { useLanguage } from "@shared/i18n";
import { getPlanTypeLabel } from "@shared/i18n/domainLabels";
import ScheduleDetailContextBadge from "../ScheduleDetailContextBadge";

const PlanDetailHeader = ({
  ac,
  colorType,
  onClose,
  onMoreOptions,
  onOpenColorPicker,
}) => {
  const { t } = useLanguage();

  return (
    <PageSheetHeader
      onClose={onClose}
      closeIcon="chevron-back"
      backgroundColor={ac.pageBg}
      borderColor="none"
      center={
        <ScheduleDetailContextBadge
          onPress={onOpenColorPicker}
          colorType={colorType}
          typeLabel={getPlanTypeLabel("project", t)}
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

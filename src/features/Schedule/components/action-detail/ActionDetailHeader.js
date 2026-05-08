import React from "react";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { useLanguage } from "@shared/i18n";
import { getPlanTypeLabel } from "@shared/i18n/domainLabels";
import ScheduleDetailContextBadge from "../ScheduleDetailContextBadge";

const ActionDetailHeader = ({ detail }) => {
  const { t } = useLanguage();
  const {
    ac,
    onClose,
    habit,
    localHabit,
    isCreateMode,
    setShowColorPicker,
    handleMoreOptions,
    handleCreateHabit,
  } = detail;
  const currentColor = localHabit?.color_type || habit?.color_type || "pure";

  return (
    <PageSheetHeader
      onClose={onClose}
      closeIcon="chevron-back"
      backgroundColor={ac.pageBg}
      borderColor="none"
      center={
        <ScheduleDetailContextBadge
          onPress={() => setShowColorPicker(true)}
          colorType={currentColor}
          typeLabel={getPlanTypeLabel("habit", t)}
        />
      }
      right={
        !isCreateMode ? (
          <ToolbarIconButton
            onPress={handleMoreOptions}
            icon="ellipsis-horizontal"
            color={ac.text2}
          />
        ) : (
          <ToolbarIconButton
            onPress={handleCreateHabit}
            icon="checkmark"
            color={ac.text1}
          />
        )
      }
    />
  );
};

export default React.memo(ActionDetailHeader);

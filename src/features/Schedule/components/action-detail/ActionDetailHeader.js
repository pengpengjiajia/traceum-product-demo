import React from "react";
import { Text } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import ScheduleDetailContextBadge from "../ScheduleDetailContextBadge";

const ActionDetailHeader = ({ detail }) => {
  const {
    ac,
    styles,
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
          typeLabel="行动"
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
          <Bounceable onPress={handleCreateHabit} contentStyle={styles.createHeaderBtn}>
            <Text style={styles.createHeaderBtnText}>保存</Text>
          </Bounceable>
        )
      }
    />
  );
};

export default React.memo(ActionDetailHeader);

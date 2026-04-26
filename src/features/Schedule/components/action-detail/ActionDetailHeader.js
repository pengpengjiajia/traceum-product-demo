import React from "react";
import { Text } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import MetaBadge from "@shared/components/ui/MetaBadge";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { getSoulAttribute } from "@shared/theme/constants";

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
  const soul = getSoulAttribute(currentColor);

  return (
    <PageSheetHeader
      onClose={onClose}
      backgroundColor={ac.pageBg}
      borderColor="none"
      center={
        <MetaBadge
          onPress={() => setShowColorPicker(true)}
          icon="flash"
          text={`${soul.label} · 行动`}
          trailingIcon="chevron-down"
          color={soul.color}
          backgroundColor={soul.color + "15"}
          borderColor={soul.color + "30"}
          iconSize={10}
          trailingIconSize={12}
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

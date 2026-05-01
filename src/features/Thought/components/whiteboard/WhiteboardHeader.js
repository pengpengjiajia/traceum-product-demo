import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import GlassIconButton from "@shared/components/ui/GlassAddButton";
import FloatingGlassPill from "@shared/components/ui/FloatingGlassPill";
import EditModeButton from "@shared/components/ui/EditModeButton";

const getBoardMeta = (boardType, boardTitle) => {
  if (boardType === "panorama" || boardType === "legacy_goal") {
    return { icon: "map-outline", title: "规划空间" };
  }
  if (boardType === "warehouse") {
    return { icon: "grid-outline", title: boardTitle || "未分类" };
  }
  return { icon: "easel-outline", title: boardTitle || "白板" };
};

export default function WhiteboardHeader({
  ac,
  styles,
  insetsTop,
  boardType,
  boardTitle,
  editMode,
  selectedCount,
  canCreateGroup = true,
  canDeleteSelected = true,
  onBack,
  onToggleEditMode,
  onCreateGroup,
  onDeleteSelected,
}) {
  const { icon, title } = getBoardMeta(boardType, boardTitle);
  const accent = boardType === "panorama" || boardType === "legacy_goal"
    ? "#0A84FF"
    : ac.text2;
  const showGroupAction = editMode && canCreateGroup && selectedCount >= 2;
  const showDeleteAction = editMode && canDeleteSelected && selectedCount > 0;
  const hasSelectionAction = showGroupAction || showDeleteAction;

  return (
    <View
      style={[
        styles.toolbar,
        { position: "absolute", top: insetsTop || 12, left: 0, right: 0 },
      ]}
      pointerEvents="box-none"
    >
      <GlassIconButton
        onPress={onBack}
        icon="chevron-back"
        iconColor={ac.text1}
        iconStyle={{ marginLeft: -2 }}
        materialVariant="overlay"
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      />

      <View style={styles.pillCluster}>
        <FloatingGlassPill materialVariant="overlay" contentStyle={styles.pill}>
          <Ionicons name={icon} size={15} color={accent} style={{ marginRight: 6 }} />
          <Text style={[styles.pillTxt, { color: ac.text1 }]} numberOfLines={1}>
            {title}
          </Text>
        </FloatingGlassPill>
      </View>

      <FloatingGlassPill
        minWidth={38}
        materialVariant="overlay"
        contentStyle={[
          styles.toolbarActions,
          { paddingHorizontal: hasSelectionAction ? 12 : 2 },
        ]}
      >
        <EditModeButton
          isActive={editMode}
          onToggle={onToggleEditMode}
          accentColor={accent}
          inactiveColor={ac.text1}
          size={34}
          iconSize={20}
        />
        {showGroupAction && (
          <Bounceable
            onPress={onCreateGroup}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="albums-outline" size={22} color={ac.text1} />
          </Bounceable>
        )}
        {showDeleteAction && (
          <Bounceable
            onPress={onDeleteSelected}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="trash-outline" size={22} color="#FF3B30" />
          </Bounceable>
        )}
      </FloatingGlassPill>
    </View>
  );
}

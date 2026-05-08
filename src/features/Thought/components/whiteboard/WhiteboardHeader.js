import React from "react";
import { StyleSheet, View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import GlassIconButton from "@shared/components/ui/GlassAddButton";
import FloatingGlassPill from "@shared/components/ui/FloatingGlassPill";
import { getWhiteboardDisplayTitle } from "@shared/i18n/domainLabels";
import { useLanguage } from "@shared/i18n/LanguageContext";

const HEADER_CONTROL_SIZE = 40;
const HEADER_CONTROL_ICON_SIZE = 22;
const HEADER_ACTION_SIZE = 40;
const HEADER_ACTION_ICON_SIZE = 22;

const HeaderActionButton = React.memo(({ icon, iconColor, onPress, accessibilityLabel }) => (
  <Bounceable
    onPress={onPress}
    haptic
    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
    contentStyle={localStyles.headerActionButton}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
  >
    <Ionicons name={icon} size={HEADER_ACTION_ICON_SIZE} color={iconColor} />
  </Bounceable>
));

HeaderActionButton.displayName = "HeaderActionButton";

const getBoardMeta = (boardType, boardTitle, t) => {
  if (boardType === "panorama" || boardType === "legacy_goal") {
    return { icon: "map-outline", title: getWhiteboardDisplayTitle(boardType, boardTitle, t) };
  }
  if (boardType === "warehouse") {
    return { icon: "grid-outline", title: getWhiteboardDisplayTitle(boardType, boardTitle, t) };
  }
  return { icon: "easel-outline", title: getWhiteboardDisplayTitle(boardType, boardTitle, t) };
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
  const { t } = useLanguage();
  const { icon, title } = getBoardMeta(boardType, boardTitle, t);
  const accent = boardType === "panorama" || boardType === "legacy_goal"
    ? "#0A84FF"
    : ac.text2;
  const showGroupAction = editMode && canCreateGroup && selectedCount >= 2;
  const showDeleteAction = editMode && canDeleteSelected && selectedCount > 0;
  const hasSelectionAction = showGroupAction || showDeleteAction;
  const actionIconColor = ac.text1;
  const editIcon = editMode ? "checkmark" : "create-outline";
  const editAccessibilityLabel = editMode
    ? t("whiteboard.accessibility.finishEditing", "完成编辑")
    : t("whiteboard.accessibility.enterEditMode", "进入编辑模式");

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
        size={HEADER_CONTROL_SIZE}
        iconSize={HEADER_CONTROL_ICON_SIZE}
        iconColor={ac.text1}
        iconStyle={{ marginLeft: -2 }}
        materialVariant="overlay"
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      />

      <View style={styles.pillCluster}>
        <FloatingGlassPill
          height={HEADER_CONTROL_SIZE}
          materialVariant="overlay"
          contentStyle={[styles.pill, { height: HEADER_CONTROL_SIZE }]}
        >
          <Ionicons name={icon} size={15} color={accent} style={{ marginRight: 6 }} />
          <Text style={[styles.pillTxt, { color: ac.text1 }]} numberOfLines={1}>
            {title}
          </Text>
        </FloatingGlassPill>
      </View>

      {hasSelectionAction ? (
        <FloatingGlassPill
          height={HEADER_CONTROL_SIZE}
          minWidth={HEADER_CONTROL_SIZE}
          materialVariant="overlay"
          contentStyle={[
            styles.toolbarActions,
            { height: HEADER_CONTROL_SIZE, paddingHorizontal: 8 },
          ]}
        >
          <HeaderActionButton
            onPress={onToggleEditMode}
            icon={editIcon}
            iconColor={actionIconColor}
            accessibilityLabel={editAccessibilityLabel}
          />
          {showGroupAction && (
            <HeaderActionButton
              onPress={onCreateGroup}
              icon="albums-outline"
              iconColor={actionIconColor}
              accessibilityLabel={t("whiteboard.accessibility.createGroup", "创建分组")}
            />
          )}
          {showDeleteAction && (
            <HeaderActionButton
              onPress={onDeleteSelected}
              icon="trash-outline"
              iconColor={actionIconColor}
              accessibilityLabel={t("whiteboard.accessibility.deleteSelected", "删除选中内容")}
            />
          )}
        </FloatingGlassPill>
      ) : (
        <GlassIconButton
          onPress={onToggleEditMode}
          icon={editIcon}
          size={HEADER_CONTROL_SIZE}
          iconSize={HEADER_CONTROL_ICON_SIZE}
          iconColor={actionIconColor}
          materialVariant="overlay"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          haptic
          accessibilityLabel={editAccessibilityLabel}
        />
      )}
    </View>
  );
}

const localStyles = StyleSheet.create({
  headerActionButton: {
    width: HEADER_ACTION_SIZE,
    height: HEADER_ACTION_SIZE,
    borderRadius: HEADER_ACTION_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
});

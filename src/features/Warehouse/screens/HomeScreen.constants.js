import React from "react";
import { View, Text, Dimensions } from "react-native";
import HOME_LAYOUT from "@shared/theme/homeLayout";
import { useLanguage } from "@shared/i18n/LanguageContext";

const { width: screenWidth } = Dimensions.get("window");
export const SCREEN_WIDTH = screenWidth;

export const CARD_COLUMNS = HOME_LAYOUT.warehouseGrid.columns;
const CARD_GAP = HOME_LAYOUT.warehouseGrid.columnGap;
const CARD_PADDING = HOME_LAYOUT.sidePadding;
const CARD_WIDTH =
  (screenWidth - CARD_PADDING * 2 - CARD_GAP * (CARD_COLUMNS - 1)) / CARD_COLUMNS;

export const CARD_DIMENSIONS = {
  cardWidth: CARD_WIDTH,
  imageRadius: HOME_LAYOUT.warehouseGrid.imageRadius,
};

export const COLUMN_WRAPPER = {
  paddingHorizontal: CARD_PADDING,
  marginBottom: HOME_LAYOUT.warehouseGrid.rowGap,
  gap: CARD_GAP,
};

export const SEARCH_COLUMN_WRAPPER = {
  paddingHorizontal: CARD_PADDING,
  justifyContent: "space-between",
};

export const SEARCH_CONTENT_CONTAINER = {
  paddingHorizontal: 0,
};

export const CONTENT_CONTAINER = { paddingBottom: HOME_LAYOUT.content.bottomPadding };

const EMPTY_LIST_STYLE = {
  flex: 1,
  justifyContent: "center",
  alignItems: "center",
  paddingTop: HOME_LAYOUT.warehouseGrid.emptyTop,
};

export const FAB_POSITION = {
  position: "absolute",
  bottom: HOME_LAYOUT.fab.bottom,
  right: HOME_LAYOUT.fab.right,
};

export const FAB_SIZE = HOME_LAYOUT.fab.size;
export const FAB_ICON_SIZE = HOME_LAYOUT.fab.iconSize;

export const KEY_EXTRACTOR = (item) => item.id;

export const EmptyList = React.memo(() => {
  const { t } = useLanguage();

  return (
    <View style={EMPTY_LIST_STYLE}>
      <Text style={{ color: "#999", fontSize: 15 }}>
        {t("warehouse.detail.noMatchingEntities", "没有符合条件的实体")}
      </Text>
    </View>
  );
});

EmptyList.displayName = "EmptyList";

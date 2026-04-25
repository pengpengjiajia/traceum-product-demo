import React from "react";
import { View, Text, Dimensions } from "react-native";

const { width: screenWidth } = Dimensions.get("window");
export const SCREEN_WIDTH = screenWidth;

const CARD_COLUMNS = 3;
const CARD_GAP = 8;
const CARD_PADDING = 20;
const CARD_WIDTH = (screenWidth - CARD_PADDING * 2 - CARD_GAP * 2) / CARD_COLUMNS;

export const CARD_DIMENSIONS = {
  cardWidth: CARD_WIDTH,
  imageRadius: 18,
};

export const COLUMN_WRAPPER = {
  paddingHorizontal: CARD_PADDING,
  marginBottom: 8,
  gap: CARD_GAP,
};

export const CONTENT_CONTAINER = { paddingBottom: 120 };

const EMPTY_LIST_STYLE = {
  flex: 1,
  justifyContent: "center",
  alignItems: "center",
  paddingTop: 60,
};

export const FAB_POSITION = {
  position: "absolute",
  bottom: 90,
  right: 20,
};

export const KEY_EXTRACTOR = (item) => item.id;

export const SEARCH_FILTERS = [
  { label: "🟢 正在使用", value: "正在使用" },
  { label: "🟡 冷落期", value: "冷落期" },
  { label: "⚪ 告别", value: "告别" },
  { label: "🟠 待购买", value: "待购买" },
];

export const EmptyList = React.memo(() => (
  <View style={EMPTY_LIST_STYLE}>
    <Text style={{ color: "#999", fontSize: 15 }}>没有符合条件的实体</Text>
  </View>
));

EmptyList.displayName = "EmptyList";

import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import { GLASS, READING, SHADOW } from "@shared/theme";

const CARD_RIM_COLOR = GLASS.borderColor;
const CARD_RIM_TOP_COLOR = GLASS.bevelTopColorLight;
const CARD_RIM_BOTTOM_COLOR = GLASS.borderBottomColor;

const normalizePreviewText = (value) => {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(/<[^>]*>/g, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) =>
      line
        .replace(/^#{1,6}\s*/, "")
        .replace(/^>\s*/, "")
        .replace(/^[-*+]\s+/, "")
        .replace(/^\d+[.)]\s+/, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_~`]/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .join(" ")
    .trim();
};

const ScheduleThoughtPreviewCard = ({
  ac,
  content,
  onPress,
  style,
  emptyText = "添加备注",
}) => {
  const previewText = useMemo(() => normalizePreviewText(content), [content]);
  const hasPreview = previewText.length > 0;
  const Container = onPress ? Bounceable : View;
  const containerProps = onPress
    ? {
        onPress,
        contentStyle: [
          styles.card,
          { backgroundColor: ac.isDark ? ac.cardBg : "#FFFFFF" },
          style,
        ],
      }
    : {
        style: [
          styles.card,
          { backgroundColor: ac.isDark ? ac.cardBg : "#FFFFFF" },
          style,
        ],
      };

  return (
    <Container {...containerProps}>
      <Text
        style={[styles.content, { color: hasPreview ? READING.body.color : ac.text3 }]}
        numberOfLines={1}
      >
        {hasPreview ? previewText : emptyText}
      </Text>
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CARD_RIM_COLOR,
    borderTopColor: CARD_RIM_TOP_COLOR,
    borderBottomColor: CARD_RIM_BOTTOM_COLOR,
    shadowColor: "#000000",
    shadowOffset: SHADOW.light.shadowOffset,
    shadowOpacity: SHADOW.light.shadowOpacity,
    shadowRadius: SHADOW.light.shadowRadius,
    elevation: 2,
    minHeight: 56,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  content: {
    fontSize: 13,
    fontWeight: READING.body.fontWeight,
    lineHeight: 20,
    letterSpacing: READING.body.letterSpacing,
  },
});

export default React.memo(ScheduleThoughtPreviewCard);

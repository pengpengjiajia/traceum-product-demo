import React, { useCallback } from "react";
import GlassIconButton from "@shared/components/ui/GlassAddButton";
import {
  buildWhiteboardViewportPositions,
  getWhiteboardBounds,
  getWhiteboardViewportAnchor,
} from "@engines/whiteboard/whiteboardGeometry";

export default function WhiteboardLocateButton({
  styles,
  totalCards,
  cardPosMap,
  cardHeightMap,
  groups,
  jumpTo,
}) {
  const handleLocate = useCallback(() => {
    const positions = buildWhiteboardViewportPositions(cardPosMap, cardHeightMap);
    const bounds = getWhiteboardBounds(positions, groups);
    if (!bounds) {
      return;
    }
    const { x, y } = getWhiteboardViewportAnchor(bounds, "center");
    jumpTo(x, y);
  }, [cardHeightMap, cardPosMap, groups, jumpTo]);

  if (totalCards <= 0) {
    return null;
  }

  return (
    <GlassIconButton
      onPress={handleLocate}
      icon="locate-outline"
      style={styles.locateBtn}
      hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
      haptic
    />
  );
}

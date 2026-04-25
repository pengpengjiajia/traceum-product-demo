import React, { useCallback, useMemo } from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import GlassIconButton from "@shared/components/ui/GlassAddButton";
import FloatingGlassPill from "@shared/components/ui/FloatingGlassPill";
import {
  buildWhiteboardViewportPositions,
  getWhiteboardBounds,
  getWhiteboardViewportAnchor,
} from "@engines/whiteboard/whiteboardGeometry";

export default function WhiteboardLocateButton({
  ac,
  styles,
  boardType,
  totalCards,
  zoomPercent,
  panoramaStats,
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
    const { x, y } = getWhiteboardViewportAnchor(
      bounds,
      boardType === "panorama" ? "center" : "center",
    );
    jumpTo(x, y);
  }, [boardType, cardHeightMap, cardPosMap, groups, jumpTo]);
  const panoramaMeta = useMemo(() => {
    if (boardType !== "panorama" || !panoramaStats) {
      return null;
    }
    return `${panoramaStats.projects}项目 · ${panoramaStats.actions}行动 · ${zoomPercent}%`;
  }, [boardType, panoramaStats, zoomPercent]);

  if (totalCards <= 0) {
    return null;
  }

  if (boardType === "panorama") {
    return (
      <Bounceable onPress={handleLocate} style={styles.locateDock} scaleTo={0.96} haptic>
        <FloatingGlassPill height={52} minWidth={188} contentStyle={styles.locatePill}>
          <Ionicons
            name="locate-outline"
            size={18}
            color="#0A84FF"
            style={styles.locatePillIcon}
          />
          <View style={styles.locatePillCopy}>
            <Text style={[styles.locatePillTitle, { color: ac.text1 }]}>
              回到内容中心
            </Text>
            <Text
              style={[styles.locatePillMeta, { color: ac.text2 }]}
              numberOfLines={1}
            >
              {panoramaMeta || `${totalCards} 张卡片 · ${zoomPercent}%`}
            </Text>
          </View>
        </FloatingGlassPill>
      </Bounceable>
    );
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

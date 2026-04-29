import { StyleSheet } from "react-native";
import { WHITEBOARD_CANVAS_SIZE } from "@engines/whiteboard/whiteboardCanvasConfig";
import { FLOATING_PILL } from "@shared/theme";

export default StyleSheet.create({
  root: { flex: 1 },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 0,
    paddingBottom: 12,
    zIndex: 100,
    overflow: "visible",
  },
  toolbarActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: FLOATING_PILL.height,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    height: FLOATING_PILL.height,
  },
  pillCluster: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: "52%",
  },
  pillTxt: { fontSize: 15, flexShrink: 1, letterSpacing: 0.3 },
  canvas: { width: WHITEBOARD_CANVAS_SIZE, height: WHITEBOARD_CANVAS_SIZE },
  canvasTouchLayer: {
    position: "absolute",
    left: 0,
    top: 0,
    width: WHITEBOARD_CANVAS_SIZE,
    height: WHITEBOARD_CANVAS_SIZE,
    backgroundColor: "transparent",
  },
  canvasViewport: { flex: 1, overflow: "hidden" },
  canvasTransform: {
    position: "absolute",
    left: 0,
    top: 0,
    width: WHITEBOARD_CANVAS_SIZE,
    height: WHITEBOARD_CANVAS_SIZE,
  },
  locateBtn: { position: "absolute", bottom: 44, right: 20, zIndex: 50 },
  locateDock: { position: "absolute", bottom: 44, right: 20, zIndex: 50 },
  locatePill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: 14,
  },
  locatePillIcon: {
    marginRight: 10,
  },
  locatePillCopy: {
    flex: 1,
  },
  locatePillTitle: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  locatePillMeta: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: "500",
  },
  flex1: { flex: 1, overflow: "hidden" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
});

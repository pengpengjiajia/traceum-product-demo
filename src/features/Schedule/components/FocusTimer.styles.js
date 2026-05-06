import { StyleSheet } from "react-native";

import { COLOR, FONT, RADIUS, SPACE } from "@shared/theme";

const s = StyleSheet.create({
  // ===== 设置界面 =====
  // 全屏透明遮罩容器
  sheetOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  // 点击关闭区域（遮罩上方空白）
  sheetBackdrop: {
    flex: 1,
  },
  // 底部白色内容卡片
  setupCard: {
    backgroundColor: COLOR.card,
    borderTopLeftRadius: RADIUS.standard,
    borderTopRightRadius: RADIUS.standard,
    borderCurve: "continuous",
    paddingBottom: SPACE.xxl,
  },
  dragHandle: {
    width: 56,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLOR.divider,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: SPACE.xs,
  },
  setupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.xs,
  },
  setupTitle: {
    fontSize: FONT.h3,
    fontWeight: FONT.semibold,
    color: COLOR.textPrimary,
  },
  headerSpacer: {
    width: 36,
    height: 36,
  },

  // 模式胶囊
  modePillRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACE.xl,
    marginTop: SPACE.sm,
    gap: SPACE.sm,
    overflow: "visible",
  },
  modePill: {
    height: 48,
    justifyContent: "center",
    overflow: "visible",
  },
  modePillSurface: {
    height: 36,
    minWidth: 82,
  },
  // 内容区
  setupContent: {
    height: 184,
    justifyContent: "center",
    paddingVertical: SPACE.lg,
  },

  // 滚轮区
  durationPanel: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    gap: SPACE.sm,
    height: 152,
    paddingHorizontal: 0,
  },
  durationUnitPill: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 40,
    height: 50,
  },
  wheelUnit: {
    fontSize: FONT.body,
    fontWeight: FONT.medium,
    color: COLOR.textSecondary,
  },

  // 正计时提示
  stopwatchHint: {
    alignItems: "center",
    gap: SPACE.sm,
    paddingVertical: SPACE.xl,
  },
  stopwatchMark: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: RADIUS.standard,
    borderCurve: "continuous",
    backgroundColor: COLOR.background,
  },
  stopwatchText: {
    fontSize: FONT.body,
    color: COLOR.textSecondary,
    fontWeight: FONT.regular,
  },

  // 番茄钟预设
  pomodoroViewport: {
    alignSelf: "stretch",
    flexGrow: 0,
  },
  pomodoroScroll: {
    paddingHorizontal: SPACE.xl,
    gap: SPACE.sm,
    alignItems: "center",
  },
  pomodoroCard: {
    borderWidth: 1,
    borderColor: COLOR.divider,
    borderRadius: RADIUS.standard,
    borderCurve: "continuous",
    backgroundColor: COLOR.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minWidth: 112,
    alignItems: "center",
  },
  pomodoroCardActive: {
    backgroundColor: COLOR.background,
  },
  pomodoroCardTitle: {
    fontSize: FONT.body,
    fontWeight: FONT.semibold,
    color: COLOR.textPrimary,
    marginBottom: 2,
  },
  pomodoroCardSub: {
    fontSize: FONT.micro,
    color: COLOR.textSecondary,
  },
  pomodoroCardTotal: {
    fontSize: FONT.mini,
    color: COLOR.textDisabled,
    marginTop: 4,
  },

  // 行动选择区
  actionSection: {
    paddingBottom: SPACE.xl,
    overflow: "visible",
  },
  actionSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACE.xl,
    marginBottom: SPACE.sm,
    gap: SPACE.md,
  },
  actionSectionTitle: {
    fontSize: FONT.caption,
    color: COLOR.textSecondary,
    fontWeight: FONT.medium,
  },
  actionSelectedLabel: {
    flex: 1,
    textAlign: "right",
    fontSize: FONT.caption,
    color: COLOR.textDisabled,
    fontWeight: FONT.medium,
  },
  actionScrollView: {
    overflow: "visible",
  },
  actionScroll: {
    paddingHorizontal: SPACE.xl,
    paddingTop: SPACE.md,
    paddingBottom: SPACE.lg,
    overflow: "visible",
  },
  actionPill: {
    marginRight: SPACE.sm,
    overflow: "visible",
  },
  actionPillSurface: {
    maxWidth: 180,
  },
  actionPillChecked: {
    opacity: 0.48,
  },
  actionPillContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  actionPillDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  actionPillText: {
    fontSize: FONT.caption,
    lineHeight: 18,
    maxWidth: 120,
  },
  actionPillCheckIcon: {
    marginLeft: 4,
  },
  noActionHint: {
    fontSize: FONT.body,
    color: COLOR.textDisabled,
    textAlign: "center",
    paddingVertical: SPACE.md,
  },

  // 开始按钮
  startBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLOR.textPrimary,
    marginHorizontal: SPACE.xl,
    marginTop: SPACE.sm,
    minHeight: 56,
    borderRadius: RADIUS.standard,
    borderCurve: "continuous",
    gap: SPACE.sm,
  },
  startBtnText: {
    fontSize: FONT.h3,
    fontWeight: FONT.semibold,
    color: COLOR.card,
  },

  // ===== 计时界面 =====
  runRoot: {
    flex: 1,
    backgroundColor: COLOR.background,
  },
  runHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
  },
  runHeaderTitle: {
    fontSize: FONT.h3,
    fontWeight: FONT.semibold,
    color: COLOR.textPrimary,
    flex: 1,
    textAlign: "center",
    marginHorizontal: 12,
  },
  runStage: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  // 圆环
  ringContainer: {
    width: 236,
    height: 236,
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    transform: [{ translateY: -28 }],
  },
  ringSurfaceLayer: {
    position: "absolute",
    width: 236,
    height: 236,
    borderRadius: 118,
    borderCurve: "continuous",
    overflow: "visible",
  },
  ringSoftSurface: {
    width: 236,
    minWidth: 236,
    height: 236,
    paddingHorizontal: 0,
    borderRadius: 118,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
  },
  ringSoftSurfaceShadow: {
    borderRadius: 118,
    borderCurve: "continuous",
  },
  progressSvg: {
    position: "absolute",
  },
  ringEndCap: {
    position: "absolute",
    width: 34,
    height: 18,
    zIndex: 2,
    overflow: "visible",
  },
  ringEndCapSurface: {
    width: 34,
    minWidth: 34,
    height: 18,
    paddingHorizontal: 0,
    borderRadius: 9,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ringEndCapCore: {
    width: 18,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(28,28,30,0.10)",
  },
  ringCenter: {
    alignItems: "center",
  },
  timeText: {
    fontSize: 48,
    fontWeight: FONT.ultraLight,
    color: COLOR.textPrimary,
    fontVariant: ["tabular-nums"],
    letterSpacing: 0,
  },
  timeLabel: {
    fontSize: FONT.body,
    color: COLOR.textSecondary,
    marginTop: 4,
  },

  // 控制
  controls: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 52,
    alignItems: "center",
  },
  runControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACE.md,
  },
  ctrlPillPressable: {
    minWidth: 82,
    overflow: "visible",
  },
  ctrlPillPressableWide: {
    minWidth: 136,
  },
  ctrlPillSurface: {
    height: 58,
    minWidth: 82,
    paddingHorizontal: SPACE.lg,
  },
  ctrlPillSurfaceWide: {
    minWidth: 136,
  },
  ctrlPillContent: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  ctrlBtnText: {
    color: COLOR.textPrimary,
    fontSize: FONT.caption,
    fontWeight: FONT.medium,
  },
});

export default s;

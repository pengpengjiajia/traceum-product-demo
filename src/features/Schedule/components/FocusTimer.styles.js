import { StyleSheet, Dimensions } from "react-native";

import { COLOR, FONT, RADIUS, SPACE } from "@shared/theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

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
  // 底部白色内容卡片 — 内容有多高就多高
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

  // 模式标签
  modeTabs: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: SPACE.xl,
    marginTop: SPACE.xs,
  },
  modeTab: {
    alignItems: "center",
    paddingVertical: SPACE.sm,
    paddingHorizontal: 14,
  },
  modeTabText: {
    fontSize: FONT.body,
    fontWeight: FONT.medium,
    color: COLOR.textSecondary,
  },
  modeTabTextActive: {
    color: COLOR.textPrimary,
    fontWeight: FONT.semibold,
  },
  modeTabBar: {
    width: 20,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: COLOR.textPrimary,
    marginTop: 6,
  },
  // 内容区
  setupContent: {
    justifyContent: "center",
    paddingVertical: SPACE.lg,
    minHeight: 164,
  },

  // 滚轮区
  durationPanel: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    backgroundColor: COLOR.background,
    borderRadius: RADIUS.standard,
    borderCurve: "continuous",
    gap: SPACE.md,
    height: 152,
    paddingHorizontal: SPACE.md,
  },
  durationUnitPill: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 52,
    height: 34,
    borderRadius: RADIUS.standard,
    borderCurve: "continuous",
    backgroundColor: COLOR.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLOR.divider,
  },
  wheelUnit: {
    fontSize: FONT.caption,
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
  pomodoroScroll: {
    paddingHorizontal: SPACE.xl,
    gap: SPACE.sm,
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
    paddingBottom: SPACE.md,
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
  actionScroll: {
    paddingHorizontal: SPACE.xl,
  },
  actionChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLOR.background,
    borderRadius: RADIUS.standard,
    borderCurve: "continuous",
    paddingHorizontal: 14,
    paddingVertical: SPACE.sm,
    borderWidth: 1,
    borderColor: COLOR.divider,
  },
  actionChipSelected: {
    backgroundColor: COLOR.card,
  },
  actionChipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  actionChipText: {
    fontSize: FONT.body,
    color: COLOR.textSecondary,
    fontWeight: FONT.medium,
    maxWidth: 120,
  },
  actionChipTextSelected: {
    color: COLOR.textPrimary,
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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

  // 圆环
  ringContainer: {
    width: SCREEN_WIDTH * 0.6,
    height: SCREEN_WIDTH * 0.6,
    alignSelf: "center",
    marginTop: 50,
    justifyContent: "center",
    alignItems: "center",
  },
  ringBg: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: SCREEN_WIDTH * 0.3,
    borderWidth: 8,
    borderColor: COLOR.divider,
  },
  ringProgress: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: SCREEN_WIDTH * 0.3,
    borderWidth: 8,
    borderLeftColor: "transparent",
    borderBottomColor: "transparent",
  },
  ringCenter: {
    alignItems: "center",
  },
  timeText: {
    fontSize: 52,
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

  // 感悟
  noteArea: {
    paddingHorizontal: 24,
    marginTop: 24,
  },
  notePrompt: {
    fontSize: FONT.body,
    color: COLOR.textSecondary,
    fontStyle: "italic",
    textAlign: "center",
    marginBottom: 12,
  },
  noteInput: {
    backgroundColor: COLOR.card,
    borderRadius: RADIUS.standard,
    borderCurve: "continuous",
    padding: 14,
    fontSize: FONT.body,
    color: COLOR.textPrimary,
    minHeight: 60,
    textAlignVertical: "top",
    borderWidth: 1,
    borderColor: COLOR.divider,
  },
  saveBtn: {
    marginTop: SPACE.lg,
    backgroundColor: COLOR.textPrimary,
    borderRadius: RADIUS.standard,
    borderCurve: "continuous",
    paddingVertical: 14,
    alignItems: "center",
  },
  saveBtnText: {
    color: COLOR.card,
    fontSize: FONT.h3,
    fontWeight: FONT.semibold,
  },

  // 控制
  controls: {
    flex: 1,
    justifyContent: "flex-end",
    paddingBottom: 60,
    alignItems: "center",
  },
  bigStartBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLOR.textPrimary,
    justifyContent: "center",
    alignItems: "center",
  },
  runControls: {
    flexDirection: "row",
    gap: 16,
  },
  ctrlBtn: {
    alignItems: "center",
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: RADIUS.standard,
    borderCurve: "continuous",
    gap: 4,
    minWidth: 80,
  },
  ctrlBtnText: {
    color: COLOR.card,
    fontSize: FONT.caption,
    fontWeight: FONT.medium,
  },
});

export default s;

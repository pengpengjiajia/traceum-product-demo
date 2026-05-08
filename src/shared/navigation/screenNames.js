/**
 * 界面命名单一真相源。
 *
 * route id 与组件名尽量保持稳定；
 * 用户可见标题与团队正式名统一从这里取，避免再次出现
 * “文档一套、导航一套、讨论时又一套”。
 */

export const SCREEN_NAMES = Object.freeze({
  Main: { product: "主壳", formal: "主导航壳" },
  Warehouse: { product: "仓库", formal: "仓库首页" },
  Schedule: { product: "当下", formal: "当下首页" },
  Thoughts: { product: "想法", formal: "想法首页" },
  Profile: { product: "设置", formal: "设置页" },
  PlanPanorama: { product: "规划全景", formal: "规划全景页" },
  SchedulePlanDetail: { product: "规划详情", formal: "规划详情页" },
  AddItem: { product: "实体", formal: "实体详情页" },
  StackDetail: { product: "卡片堆", formal: "卡片堆详情页" },
  Museum: { product: "旧物博物馆", formal: "旧物博物馆页" },
  EntityValueMuseum: { product: "实体价值馆", formal: "实体价值馆页" },
  MuseumDetail: { product: "馆藏详情", formal: "旧物馆藏详情页" },
  BioDetail: { product: "想法", formal: "想法详情页" },
  ActionThoughtDetail: { product: "行动想法", formal: "行动关联想法页" },
  DiaryDetail: { product: "日记", formal: "日记页" },
  ThoughtPile: { product: "想法堆", formal: "想法堆页" },
  Whiteboard: { product: "白板", formal: "白板页" },
  DataCenter: { product: "回望", formal: "回望页" },
  ReviewAlbumMuseum: { product: "相册馆", formal: "相册馆页" },
  ReviewThoughtMuseum: { product: "想法馆", formal: "想法馆页" },
  ReviewPlanningMuseum: { product: "规划馆", formal: "规划馆页" },
  RecycleBin: { product: "回收站", formal: "回收站页" },
});

export const PANEL_NAMES = Object.freeze({
  ActionDetailModal: { product: "行动详情", formal: "行动详情面板" },
  VisionDetailModal: { product: "愿景详情", formal: "愿景详情面板" },
  PlanDetailModal: { product: "规划详情", formal: "规划详情面板" },
  ProjectDetailModal: { product: "项目详情", formal: "项目详情面板" },
  FocusTimer: { product: "专注计时", formal: "专注计时面板" },
  ThoughtsSelectionEditBar: { product: "批量编辑", formal: "想法批量编辑条" },
  WarehouseSelectionEditBar: { product: "批量编辑", formal: "仓库批量编辑条" },
  GlassEditBar: { product: "编辑条", formal: "浮动编辑条" },
});

export function getScreenProductName(routeName, translate) {
  const fallback = SCREEN_NAMES[routeName]?.product ?? routeName;

  if (typeof translate === "function") {
    return translate(`screens.${routeName}`, fallback);
  }

  return fallback;
}

export function getScreenFormalName(routeName) {
  return SCREEN_NAMES[routeName]?.formal ?? routeName;
}

export function getPanelProductName(panelName) {
  return PANEL_NAMES[panelName]?.product ?? panelName;
}

export function getPanelFormalName(panelName) {
  return PANEL_NAMES[panelName]?.formal ?? panelName;
}

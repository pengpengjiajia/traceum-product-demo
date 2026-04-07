/**
 * BreathingTimeline.constants.js
 * 设计 Token + 纯函数（坐标映射 / 时间工具 / 节点状态 / 自然标记定位）
 *
 * 所有依赖此文件的模块统一从这里导入，禁止在业务层魔数硬编码。
 */

// ================================================================
// ★ 设计 Token
// ================================================================

export const RAIL_W        = 44;    // Rail 列（时间+轴线合并，替代 TIME_W+AXIS_W）

// ── 对齐锚点（唯一数学来源，禁止魔数）──
// 行动圆点中心、意识指针圆点、卡片标题中心 — 三者 Y 必须等于此常数
export const ACTION_DOT_CENTER   = 20;  // 圆点中心 Y（相对行容器顶部）
export const RAIL_DOT_SIZE       = 8;   // 行动节点圆点直径
export const RAIL_DOT_RADIUS     = RAIL_DOT_SIZE / 2;            // = 4
export const RAIL_DOT_TOP        = ACTION_DOT_CENTER - RAIL_DOT_RADIUS;  // = 16 (圆点 top)
export const RAIL_DOT_CENTER_X   = RAIL_W - RAIL_DOT_RADIUS;    // = 40 (圆点中心 x)
export const CARD_PADDING_TOP    = ACTION_DOT_CENTER - 11;       // = 9  (11 = title lineHeight 22 / 2)
export const CARD_PADDING_BOTTOM = 12;
export const TIME_TEXT_TOP       = ACTION_DOT_CENTER - RAIL_DOT_RADIUS;  // = 16 (时间文字顶部对齐圆点)

// ── NowPointer 对齐 Token（唯一数学来源，禁止魔数）──
export const NOW_DOT_SIZE    = 14;  // NowPointer 光晕圆（nowDotGlowOuter）直径
export const NOW_DOT_RADIUS  = NOW_DOT_SIZE / 2;                 // = 7
export const NOW_DOT_LEFT    = RAIL_DOT_CENTER_X - NOW_DOT_RADIUS;  // = 33 (圆点左边缘 x)
export const NOW_LINE_START  = RAIL_DOT_CENTER_X + NOW_DOT_RADIUS;  // = 47 (金线起点 x = 圆点右边缘)
export const NOW_CONTAINER_H = 36;  // 指针容器高度
export const NOW_MARGIN_TOP  = -(NOW_CONTAINER_H / 2);           // = -18 (垂直居中基准)
export const NOW_DOT_TOP     = (NOW_CONTAINER_H - NOW_DOT_SIZE) / 2;  // = 11 (圆点在容器内垂直居中)

export const BAR_INSET     = 18;    // 行动卡片上下 inset（用于指针 Y 映射）
export const POINTER_PADDING = 24;  // 拖拽边界外延
export const DRAG_THRESHOLD  = 4;   // 触发拖拽的最小 delta


// ================================================================
// ★ 时间工具函数
// ================================================================

/**
 * "HH:MM" → 分钟数
 */
export const toMins = (timeStr) => {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
};

/**
 * 分钟数 → "HH:MM"
 */
export const toTimeStr = (mins) => {
    const m = Math.max(0, Math.min(1439, Math.round(mins)));
    const h = Math.floor(m / 60);
    const mm = m % 60;
    return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};

/**
 * 获取行动结束时间（分钟），如果没有 end_time，默认 start + duration 或 start + 30
 */
export const getEndMins = (action) => {
    if (!action) return 0;
    if (action.end_time) return toMins(action.end_time);
    const start = toMins(action.start_time);
    if (action.duration_minutes) return start + action.duration_minutes;
    return start + 30;
};


// ================================================================
// ★ 间距公式（Ma 间距）
// ================================================================

/**
 * 间隙 gapMins → 渲染高度 px
 * spacing = 4 + 2.5·log₂(gap+1)，cap 20px
 * 0min→4px | 15min→14px | 30min→16px | 60min→19px | 120min+→20px
 * 哲学：无行动 = 无存在，长间隙激进压缩
 */
export const maSpacing = (gapMins) => {
    if (gapMins <= 0) return 4;
    return Math.min(20, 4 + 2.5 * Math.log2(gapMins + 1));
};


// ★ yToTimeMins / getPointerBounds / getNodeState 已删除 → timeMapping.js 接管映射，胶囊状态内联在 TidalFlowSection

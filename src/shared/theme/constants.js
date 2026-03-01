// =============================================
// 颜色分类系统
// =============================================
// 预设颜色：用于目标/项目，行动自动继承父级颜色
// 用户可自定义：格式 "custom|#HEX|标签名"
export const SOUL_COLORS = {
  // 默认（无分类时的颜色）
  pure: { color: "#007AFF", label: "默认", desc: "Default" },
  // 生活领域分类
  work: { color: "#3478F6", label: "工作", desc: "Work" },
  health: { color: "#34C759", label: "健康", desc: "Health" },
  study: { color: "#5856D6", label: "学习", desc: "Study" },
  finance: { color: "#FF9500", label: "理财", desc: "Finance" },
  creative: { color: "#FF2D55", label: "创造", desc: "Creative" },
  social: { color: "#50E3C2", label: "社交", desc: "Social" },
  life: { color: "#A2845E", label: "生活", desc: "Life" },
  growth: { color: "#AF52DE", label: "成长", desc: "Growth" },
};

// 可供自定义颜色选择的调色板
export const CUSTOM_PALETTE_OPTIONS = [
  "#FF3B30", // 红
  "#FF9500", // 橙
  "#FFCC00", // 黄
  "#34C759", // 绿
  "#50E3C2", // 青
  "#007AFF", // 蓝
  "#5856D6", // 紫
  "#FF2D55", // 粉
  "#AF52DE", // 深紫
  "#A2845E", // 棕
  "#8E8E93", // 灰
  "#3478F6", // 天蓝
];

/**
 * 解析颜色类型字符串
 * @param {string} typeStr - 预设 key（如 'work'）或自定义格式 "custom|#HEX|标签名"
 * @returns {{ color: string, label: string, isCustom?: boolean }}
 */
export const getSoulAttribute = (typeStr) => {
  if (!typeStr) return SOUL_COLORS.pure;

  // 自定义格式: "custom|#HEX|Label"
  if (typeStr.startsWith("custom|")) {
    const parts = typeStr.split("|");
    if (parts.length >= 3) {
      return {
        color: parts[1],
        label: parts[2],
        isCustom: true,
        desc: "Custom",
      };
    }
  }

  // 预设颜色
  return SOUL_COLORS[typeStr] || SOUL_COLORS.pure;
};

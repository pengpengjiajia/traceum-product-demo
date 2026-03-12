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

// ── 运行时覆盖缓存 ──
// 由 loadSoulOverrides() 在启动时 / TagWeightsScreen 保存后调用
// 格式: { tagKey: { color, label } }
let _soulOverrides = {};

/**
 * 加载 tag_weights 表中的自定义颜色/名称覆盖到内存缓存
 * 调用时机：App 启动 + TagWeightsScreen 保存后
 */
export const loadSoulOverrides = async () => {
  try {
    // 延迟导入避免循环依赖
    const { getAllTagWeights } = require('../database/tagWeights');
    const weights = await getAllTagWeights();
    const overrides = {};
    Object.entries(weights).forEach(([key, val]) => {
      if (val.customColor || val.customLabel) {
        overrides[key] = {
          color: val.customColor || null,
          label: val.customLabel || null,
        };
      }
    });
    _soulOverrides = overrides;
  } catch (e) {
    // 静默失败，使用默认值
  }
};

/**
 * 解析颜色类型字符串（带覆盖缓存）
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

  // 预设颜色 + 覆盖
  const base = SOUL_COLORS[typeStr] || SOUL_COLORS.pure;
  const override = _soulOverrides[typeStr];
  if (override) {
    return {
      ...base,
      color: override.color || base.color,
      label: override.label || base.label,
    };
  }
  return base;
};

// ==========================================
// STATUS_MAP — 想法/日记状态配置
// 用于 ThoughtsScreen、ScheduleScreen 等页面的状态显示
// ==========================================
export const STATUS_MAP = {
  seed: {
    icon: 'leaf-outline',
    color: '#81C784',
    label: '萌芽',
    bg: '#F1F8E9',
    border: '#C5E1A5',
  },
  sprouting: {
    icon: 'telescope-outline',
    color: '#4DB6AC',
    label: '探索',
    bg: '#E0F7FA',
    border: '#B2EBF2',
  },
  mature: {
    icon: 'flower-outline',
    color: '#FFD54F',
    label: '成熟',
    bg: '#FFF8E1',
    border: '#FFE082',
  },
  completed: {
    icon: 'checkmark-circle-outline',
    color: '#90A4AE',
    label: '归档',
    bg: '#F5F5F5',
    border: '#E0E0E0',
  },
  diary: {
    icon: 'book-outline',
    color: '#B0BEC5',
    label: '日记',
    bg: '#FAFAFA',
    border: '#ECEFF1',
  },
};

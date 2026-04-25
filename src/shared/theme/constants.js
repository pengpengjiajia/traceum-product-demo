// =============================================
// 颜色分类系统
// =============================================
// 预设颜色：用于目标/项目，行动自动继承父级颜色
// 用户可自定义：格式 "custom|#HEX|标签名"
export const SOUL_COLORS = {
  // 极简预设模板（2 色），用户通过「+添加」扩展
  health:   { color: '#7BAF9E', label: '健康', desc: 'Health' },
  life:     { color: '#C4A882', label: '生活', desc: 'Life' },
};

// 兼容导出：供 TagWeightsScreen 等外部使用的调色板（莫兰迪 10 色）
export const CUSTOM_PALETTE_OPTIONS = [
  '#8E9AAF','#9B8EC4','#7BAF9E','#C4A882','#C48B9F',
  '#7E9BB7','#CC9B7A','#6FA3A3','#B8A9C9','#A3B18A',
];

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6,8}$/;

// 旧 key → 兼容映射（历史数据中的 pure/work/study 等 key 安全降级）
const _LEGACY_FALLBACK = { color: '#8E9AAF', label: '默认', desc: 'Default' };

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
  } catch {
    // 静默失败，使用默认值
  }
};

/**
 * 解析颜色类型字符串（带覆盖缓存）
 * @param {string} typeStr - 预设 key（如 'work'）或自定义格式 "custom|#HEX|标签名"
 * @returns {{ color: string, label: string, isCustom?: boolean }}
 */
export const getSoulAttribute = (typeStr) => {
  if (!typeStr) return SOUL_COLORS.health;
  if (typeof typeStr !== 'string') return _LEGACY_FALLBACK;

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

  if (HEX_COLOR_RE.test(typeStr)) {
    return {
      color: typeStr,
      label: '标签',
      isCustom: true,
      desc: 'Custom',
    };
  }

  // 预设颜色 + 覆盖（旧 key 如 pure/work 安全降级到 _LEGACY_FALLBACK）
  const base = SOUL_COLORS[typeStr] || _LEGACY_FALLBACK;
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

export const getColorLabelParts = (typeStr) => {
  if (!typeStr || typeof typeStr !== 'string') {
    return { color: null, label: null };
  }

  if (typeStr.startsWith('custom|')) {
    const parts = typeStr.split('|');
    if (parts.length >= 3) {
      return {
        color: parts[1] || null,
        label: parts.slice(2).join('|') || null,
      };
    }
  }

  if (HEX_COLOR_RE.test(typeStr)) {
    return { color: typeStr, label: null };
  }

  const preset = SOUL_COLORS[typeStr];
  if (preset) {
    return { color: preset.color, label: preset.label };
  }

  return { color: null, label: null };
};

export const normalizeThoughtTagColor = (colorValue) => {
  const parts = getColorLabelParts(colorValue);
  if (parts.color) {
    return parts.color;
  }
  return colorValue ? getSoulAttribute(colorValue).color : null;
};

export const normalizeThoughtTagLabel = (tagLabel, colorValue) => {
  const explicitLabel = typeof tagLabel === 'string' ? tagLabel.trim() : '';
  if (explicitLabel) {
    return explicitLabel;
  }
  return getColorLabelParts(colorValue).label || null;
};

export const getThoughtTagAttribute = (tagLabel, colorValue) => {
  const normalizedColor = normalizeThoughtTagColor(colorValue);
  const normalizedLabel = normalizeThoughtTagLabel(tagLabel, colorValue);
  if (!normalizedColor && !normalizedLabel) {
    return null;
  }

  return {
    color: normalizedColor || '#8E9AAF',
    label: normalizedLabel || '标签',
    isCustom: true,
    desc: 'ThoughtTag',
  };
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
    bg: '#F4F5F9',
    border: '#E5E5EA',
  },
  diary: {
    icon: 'book-outline',
    color: '#B0BEC5',
    label: '日记',
    bg: '#FAFAFA',
    border: '#ECEFF1',
  },
};

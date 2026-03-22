/**
 * idGen.js — 防碰撞 ID 生成工具
 *
 * P0 铁律：禁止使用裸 Date.now().toString() 作为主键
 * 毫秒时间戳在快速连续操作中可能碰撞 → 追加随机后缀
 *
 * 格式: 时间戳(base36) + 随机字符(6位) → 总长 ≈ 14 字符
 * 示例: "m1abc2d_k9x7p2"
 */

let _lastTs = 0;
let _seq = 0;

/**
 * 生成唯一 ID（带可选前缀）
 * @param {string} [prefix] - 可选前缀，如 'plan_', 'tpl_', 'lnk_'
 * @returns {string}
 */
export const generateId = (prefix = '') => {
  const now = Date.now();
  // 同毫秒内递增序列号，防止并发碰撞
  if (now === _lastTs) {
    _seq++;
  } else {
    _lastTs = now;
    _seq = 0;
  }
  const rand = Math.random().toString(36).substring(2, 8);
  const base = now.toString(36) + (_seq > 0 ? _seq.toString(36) : '') + rand;
  return prefix ? `${prefix}${base}` : base;
};

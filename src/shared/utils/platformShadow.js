/**
 * platformShadow.js — 跨平台阴影中间件
 *
 * Android New Arch 的 legacy shadow props 渲染质量差（硬边不渐变），
 * 但 boxShadow (CSS) 渲染正确。
 *
 * 此 hook 在 StyleSheet 层面拦截：
 * - iOS: 保留 legacy shadow props（原生高质量 Gaussian）
 * - Android: 将 legacy shadow props 转换为 boxShadow，并清除 legacy props
 *
 * 使用方式：
 *   import { patchShadow } from '@shared/utils/platformShadow';
 *   // 在 style 对象上调用
 *   const style = patchShadow({ shadowColor: '#000', ... });
 */
import { isAndroid } from "@shared/platform/platformCapabilities";

function hexToRgb(hex) {
  if (!hex || typeof hex !== "string") return { r: 0, g: 0, b: 0 };
  hex = hex.replace("#", "");
  if (hex.length === 3) {
    return {
      r: parseInt(hex[0] + hex[0], 16),
      g: parseInt(hex[1] + hex[1], 16),
      b: parseInt(hex[2] + hex[2], 16),
    };
  }
  if (hex.length === 6) {
    return {
      r: parseInt(hex.substring(0, 2), 16),
      g: parseInt(hex.substring(2, 4), 16),
      b: parseInt(hex.substring(4, 6), 16),
    };
  }
  return { r: 0, g: 0, b: 0 };
}

/**
 * patchShadow — 将 legacy shadow style 转为跨平台安全版本
 * iOS: 原样返回
 * Android: 转为 boxShadow + 清除 legacy props
 */
export function patchShadow(style) {
  if (!isAndroid || !style) return style;

  const {
    shadowColor,
    shadowOffset,
    shadowOpacity,
    shadowRadius,
    ...rest
  } = style;

  // 如果没有 shadow 相关属性，原样返回
  if (
    shadowColor === undefined &&
    shadowOpacity === undefined &&
    shadowRadius === undefined
  ) {
    return style;
  }

  // 如果已有 boxShadow，只清除 legacy props
  if (rest.boxShadow) {
    return { ...rest, shadowOpacity: 0 };
  }

  const color = shadowColor || "#000";
  const ox = shadowOffset?.width || 0;
  const oy = shadowOffset?.height || 0;
  const blur = shadowRadius || 0;
  const opacity = shadowOpacity || 0;

  if (opacity === 0 || blur === 0) {
    return { ...rest, shadowOpacity: 0 };
  }

  const { r, g, b } = hexToRgb(color);

  return {
    ...rest,
    shadowOpacity: 0, // 关闭 legacy shadow
    boxShadow: `${ox}px ${oy}px ${blur}px 0px rgba(${r},${g},${b},${opacity})`,
  };
}

/**
 * 跨平台 Modal / Stack 合同
 *
 * 目标：
 * 1. 禁止业务层继续散写 iOS-only 的 formSheet / pageSheet / detents
 * 2. 统一回到 React Navigation / RN Modal 的跨平台可用子集
 */

export const CROSS_PLATFORM_STACK_MODAL_OPTIONS = Object.freeze({
  presentation: "modal",
  animation: "slide_from_bottom",
});

export function createCrossPlatformStackModalOptions(overrides = {}) {
  return {
    ...CROSS_PLATFORM_STACK_MODAL_OPTIONS,
    ...overrides,
  };
}

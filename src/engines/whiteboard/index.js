/**
 * engines/whiteboard — 白板画布引擎
 *
 * 跨 Thought / Schedule / Home 三个 feature 使用的系统级画布
 * 包含：卡片组件、拖拽手势、连线管理、径向菜单、缩略图预览
 */

// Cards
export { default as WhiteboardCard, CARD_W } from './cards/WhiteboardCard';
export { default as PlanWhiteboardCard, PLAN_CARD_W } from './cards/PlanWhiteboardCard';
export { default as EntityWhiteboardCard, ENTITY_CARD_W } from './cards/EntityWhiteboardCard';
export { default as PortDot, getPortPositions } from './cards/PortDot';

// Hooks
export { default as useCardDrag } from './hooks/useCardDrag';
export { default as useWhiteboardLinks } from './hooks/useWhiteboardLinks';
export { default as useWhiteboardRadialMenu } from './hooks/useWhiteboardRadialMenu';

// Sub-components
export { GridLines, LinkEndpoint, RadialMenu } from './WhiteboardSubComponents';

// Preview
export { default as WhiteboardPreview } from './WhiteboardPreview';

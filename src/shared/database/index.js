// 数据库模块统一导出入口 (Barrel Export)
// 使用方式: import { initDatabase, getAllNodes, ... } from '@shared/database';

export * from './core';
export * from './categories';
export * from './items';
export * from './thoughts';
export * from './plans/index';
export * from './graph';
export * from './backup';
export * from './pomodoro';
export * from './review';
export * from './colorLabels';
export * from './momentOperations';
export * from './planningProjection';
export * from './lifecycleCleanup';
export { getGoalIdByBoardId } from './legacyPlanningCompat';
export {
  ensureBoardPositions,
  updateBoardPosition,
  getBoardLinks,
  getBoardChildren,
  updateThoughtBoardProjection,
  removeThoughtFromBoard,
  updateThoughtProjectionGroup,
  createBoardGroup,
  deleteBoardGroup,
  updateBoardGroupPosition,
  updateBoardGroupSize,
  updateBoardGroupTitle,
  getBoardGroups,
  assignCardsToGroup,
  unassignCardFromGroup,
  importCardToBoard,
  importPlanToBoard,
  getBoardPlans,
  updatePlanBoardPosition,
  removePlanFromBoard,
  createBoardNote,
  getBoardNotes,
  updateBoardNote,
  deleteBoardNote,
  getOrCreatePlanningBoard,
  getCategoryIdByBoardId,
  getOrCreateUncategorizedBoard,
  getOrCreateCategoryBoard,
  cleanupSubcategoryBoards,
  getCategoryBoardItems,
  getBoardItemProjections,
  importItemToBoard,
  updateItemBoardProjection,
  removeItemProjectionFromBoard,
  getUncategorizedBoardItems,
  ensureUncategorizedItemPositions,
  updateItemBoardPosition,
  removeItemFromBoard,
  ensureItemBoardPositions,
  ensureSubcategoryGroups,
  moveItemToCategory,
  getAllCategoryBoards,
} from './boardOperations';
export * from './recycleBin';

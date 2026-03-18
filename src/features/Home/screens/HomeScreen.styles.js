/**
 * HomeScreen.styles.js — 仓库页面样式表
 */

import { StyleSheet } from 'react-native';

// 仓库页面颜色常量
const COLORS = {
  background: '#F7F5F2',
  primaryText: '#2C2C2E',
  secondaryText: '#7B8A92',
  accent: '#9AADBC',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  // ── Modal 通用 ──
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'NotoSerifSC_700Bold',
    marginBottom: 5,
    color: COLORS.primaryText,
  },
  modalSubtitle: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    marginTop: 20,
    width: '100%',
    justifyContent: 'space-around',
  },
  modalBtnCancel: {
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  modalBtnConfirm: {
    backgroundColor: COLORS.accent,
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 20,
  },
  modalBtnTextInternal: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.secondaryText,
  },
  // ── Stack 创建 Modal 项 ──
  itemSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    width: '100%',
  },
  itemSelected: {
    backgroundColor: '#F0F4F5',
  },
  selectThumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#E0E0E0',
    marginRight: 10,
  },
  selectTitle: {
    fontSize: 14,
    color: COLORS.primaryText,
    flex: 1,
  },
  // ── 分类菜单 ──
  menuOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  customMenuContainer: {
    position: 'absolute',
    backgroundColor: '#FFF',
    borderRadius: 16,
    paddingVertical: 8,
    width: 160,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  menuOption: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  menuOptionText: {
    fontSize: 16,
    color: COLORS.primaryText,
  },
  menuOptionDestructive: {
    color: '#E53935',
  },
  // ── 移动 Modal 分类列表 ──
  modalCategoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalCategoryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.primaryText,
  },
  modalSubCategoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingLeft: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalSubCategoryTitle: {
    fontSize: 16,
    color: COLORS.secondaryText,
    flex: 1,
    marginLeft: 10,
  },
  subCategoryIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.secondaryText,
    opacity: 0.5,
  },
  // ── 心愿单抽屉 ──
  drawerPanel: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
    zIndex: 100,
  },
});

export default styles;

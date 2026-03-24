/**
 * ThoughtsScreen.styles.js — 想法页面样式表
 * 从 ThoughtsScreen.js 提取的所有行内样式
 */
import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  // ── 根容器 ──
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  wallpaperImage: {
    resizeMode: 'cover',
  },
  contentWrap: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingBottom: 100,
  },

  // ── Header ──
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 0,
    paddingHorizontal: 0,
    backgroundColor: 'transparent',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  backBtn: {
    marginRight: 6,
    marginLeft: -4,
    padding: 4,
  },
  headerTitleRoot: {
    fontSize: 36,
    fontFamily: 'NotoSerifSC_700Bold',
    color: '#1C1C1E',
    letterSpacing: -0.5,
    flexShrink: 1,
  },
  headerTitlePile: {
    fontSize: 26,
    fontFamily: 'NotoSerifSC_700Bold',
    color: '#1C1C1E',
    letterSpacing: -0.5,
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelSelectBtn: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginRight: 8,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 20,
  },
  cancelSelectText: {
    fontSize: 13,
  },
  batchMenuWrap: {
    position: 'relative',
    zIndex: 999,
  },
  iconBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtnRowSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },



  // ── 返回书架 ──
  bookletBackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 2,
  },
  bookletBackText: {
    fontSize: 13,
    color: '#8E8E93',
    letterSpacing: 0.2,
  },

  // ── 堆关联规划标签 ──
  pileLinkedPlansRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingBottom: 4,
    gap: 6,
  },
  planTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: 'rgba(0,0,0,0.04)',
    borderRadius: 12,
  },
  planTagText: {
    fontSize: 11,
    color: '#888',
  },

  // ── Masonry 布局 ──
  masonryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  masonryCol: {
    flex: 1,
  },

  // ── 浮动添加按钮 (FAB) ──
  fab: {
    position: 'absolute',
    bottom: 90,
    right: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.6)',
  },
});

export default styles;

/**
 * AddItemScreen.styles.js — 实体详情页样式表
 *
 * 从 AddItemScreen.js 提取，减少主文件体积。
 */

import { StyleSheet } from 'react-native';

export const COLORS = {
    background: '#F4F5F9',
    inputBg: '#FFF',
    border: '#E0E0E0',
    primaryText: '#4A4A4A',
    secondaryText: '#8D9EA5',
    accent: '#9AADBC',
    delete: '#D4A5A5',
    highlight: '#D9C8B0',
};

export const STATUS_OPTIONS_WISHLIST = [
    { key: '待购买', icon: '🛒', label: '未购买', color: '#F9F9F9', activeColor: '#FFFDF5', borderColor: '#FFE082', activeTextColor: '#D69F3A' },
    { key: '已购买', icon: '✅', label: '已购买', color: '#F9F9F9', activeColor: '#F0F8F1', borderColor: '#81C784', activeTextColor: '#28A745' },
];

export const STATUS_OPTIONS_STANDARD = [
    { key: '正在使用', icon: '✨', label: '使用中', color: '#F9F9F9', activeColor: '#FFFEF8', borderColor: '#E8D2B4', activeTextColor: '#B58E52' },
    { key: '冷落期', icon: '🍂', label: '落灰期', color: '#F9F9F9', activeColor: '#F3EFEA', borderColor: '#C9B99A', activeTextColor: '#7A6A55' },
    { key: '告别', icon: '👋', label: '告别', color: '#F9F9F9', activeColor: '#EDEDED', borderColor: '#ADADAD', activeTextColor: '#555555' },
];

const styles = StyleSheet.create({
    container: { padding: 20 },
    deleteButton: { alignItems: 'center', padding: 15 },
    deleteButtonText: { color: COLORS.delete, fontSize: 14 },
    segmentBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10 },
    segmentBtnActive: {
        backgroundColor: '#FFF', shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2,
    },
    segmentText: { fontSize: 14, color: '#8E8E93', fontWeight: '600' },
    segmentTextActive: { color: '#000', fontWeight: '700' },
    sectionHeading: { fontSize: 14, color: '#3C3C43', fontWeight: '600', marginBottom: 10, letterSpacing: 0.2 },
    statusButtonsRow: {
        flexDirection: 'row',
        gap: 6,
        marginBottom: 4,
    },
    statusButtonBase: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    statusHintText: {
        fontSize: 12,
        color: '#A0A0A0',
        textAlign: 'center',
        marginTop: 4,
        minHeight: 18,
        fontStyle: 'italic',
    },
});

export default styles;

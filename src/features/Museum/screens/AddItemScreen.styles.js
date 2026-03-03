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
    { key: '正在使用', icon: '✨', label: '使用中', color: '#F9F9F9', activeColor: '#FFF', borderColor: '#E8D2B4', activeTextColor: '#B58E52' },
    { key: '冷落期', icon: '🍂', label: '落灰期', color: '#F9F9F9', activeColor: '#F9F9F9', borderColor: 'transparent', activeTextColor: '#8E8E93' },
    { key: '告别', icon: '👋', label: '告别', color: '#F9F9F9', activeColor: '#F9F9F9', borderColor: 'transparent', activeTextColor: '#8E8E93' },
];

const styles = StyleSheet.create({
    container: { padding: 20 },
    nameInputContainer: { marginBottom: 20, alignItems: 'center' },
    nameHeaderInput: {
        fontSize: 20, fontWeight: 'bold', color: COLORS.primaryText,
        textAlign: 'center', paddingVertical: 12, paddingHorizontal: 24,
        backgroundColor: '#FFF', borderRadius: 30, overflow: 'hidden', minWidth: 160,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3,
    },
    imagePicker: {
        width: '100%', backgroundColor: '#FFF', borderRadius: 24,
        justifyContent: 'center', alignItems: 'center', marginBottom: 20, overflow: 'hidden',
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 10, elevation: 2,
    },
    imagePreview: { width: '100%', height: '100%', resizeMode: 'contain' },
    placeholder: { alignItems: 'center' },
    plusIcon: { fontSize: 40, color: COLORS.accent, marginBottom: 10 },
    placeholderText: { fontSize: 14, color: COLORS.secondaryText },
    card: {
        backgroundColor: '#FFF', borderRadius: 24, padding: 24, marginBottom: 20,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.03, shadowRadius: 10, elevation: 1,
    },
    label: { fontSize: 13, color: '#666', marginBottom: 8, fontWeight: '500' },
    formGroup: { marginBottom: 15, borderBottomWidth: 1, borderBottomColor: '#F5F5F5', paddingBottom: 5 },
    input: { fontSize: 15, color: '#333', paddingVertical: 5, fontWeight: '500' },
    statusContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    statusButton: {
        flex: 1, paddingVertical: 12, alignItems: 'center', justifyContent: 'center',
        borderRadius: 16, marginHorizontal: 4, borderWidth: 1, borderColor: 'transparent',
    },
    statusButtonSelected: {},
    statusIcon: { fontSize: 18, marginBottom: 2 },
    statusText: { fontSize: 13, color: COLORS.secondaryText, fontWeight: '500' },
    statusTextSelected: { color: '#8D6E63', fontWeight: 'bold' },
    statusHint: { fontSize: 11, color: '#A0A0A0', fontStyle: 'italic', marginTop: 4, textAlign: 'center' },
    costContainer: {
        marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F5F5F5',
        flexDirection: 'row', justifyContent: 'flex-start',
    },
    costLabel: { fontSize: 12, color: COLORS.secondaryText, marginRight: 5 },
    costValue: { fontSize: 14, color: COLORS.accent, fontWeight: 'bold' },
    tagContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 15, gap: 8 },
    tagButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: '#F5F6F8' },
    tagButtonSelected: { backgroundColor: COLORS.primaryText },
    addTagButton: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E0E0E0', borderStyle: 'dashed' },
    tagText: { fontSize: 12, color: COLORS.secondaryText },
    tagTextSelected: { color: '#FFF', fontWeight: '600' },
    reflectionLabel: { fontSize: 12, color: '#999', marginBottom: 8, fontWeight: '500' },
    reflectionInput: {
        fontSize: 14, color: COLORS.primaryText, padding: 12,
        backgroundColor: '#FAFAFA', borderRadius: 12, textAlignVertical: 'top', minHeight: 80,
    },
    emptyBio: { padding: 20, alignItems: 'center' },
    emptyBioText: { color: COLORS.secondaryText },
    bioItem: { marginBottom: 15, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
    bioDate: { fontSize: 12, color: COLORS.secondaryText },
    bioEmotion: { fontSize: 12, marginBottom: 5 },
    bioContent: { fontSize: 14, color: COLORS.primaryText, lineHeight: 20 },
    deleteButton: { alignItems: 'center', padding: 15 },
    deleteButtonText: { color: COLORS.delete, fontSize: 14 },
    segmentedControl: {
        flexDirection: 'row', backgroundColor: '#E0E0E0', borderRadius: 12, padding: 4, marginBottom: 20,
    },
    segmentBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10 },
    segmentBtnActive: {
        backgroundColor: '#FFF', shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2,
    },
    segmentText: { fontSize: 14, color: '#8E8E93', fontWeight: '600' },
    segmentTextActive: { color: '#000', fontWeight: '700' },
    actionRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
    },
    actionLabel: { fontSize: 16, color: '#4A4A4A', marginLeft: 10, fontWeight: '500' },
    actionValue: { fontSize: 16, color: '#8E8E93', marginRight: 5 },
    addFieldBlock: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 12, marginTop: 8, borderWidth: 1, borderColor: '#E5E5EA', borderRadius: 12, borderStyle: 'dashed',
    },
    sectionHeading: { fontSize: 14, color: '#666', fontWeight: '600', marginBottom: 10 },
    statusButtonsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
    statusButtonBase: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
    statusHintText: { textAlign: 'center', fontSize: 11, color: '#C4C4C4', marginTop: 12 },
    propertyGridItem: { width: '48%', marginBottom: 20 },
});

export default styles;

/**
 * ActionDetailModal.styles.js — 行动详情样式表
 *
 * 从 ActionDetailModal.js 提取。
 */

import { StyleSheet, Platform } from 'react-native';

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
    closeBtn: { padding: 4 },
    moreBtn: { padding: 4 },
    content: { flex: 1, paddingHorizontal: 20 },

    card: {
        backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, marginBottom: 16,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
        borderWidth: 1, borderColor: '#F0F0F0',
    },

    statLabel: { fontSize: 12, color: '#999' },

    actionBtn: { marginHorizontal: 20, borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginTop: 10 },
    actionBtnText: { fontSize: 16, fontWeight: '700' },

    freqTypeSegment: { flexDirection: 'row', backgroundColor: '#F2F2F7', borderRadius: 10, padding: 3, marginBottom: 16 },
    freqTypeBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
    freqTypeBtnActive: { backgroundColor: '#FFF', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
    freqTypeText: { fontSize: 13, color: '#666', fontWeight: '500' },
    freqTypeTextActive: { color: '#000', fontWeight: '600' },

    weekContainer: { marginVertical: 8 },
    subLabel: { fontSize: 12, color: '#666', marginBottom: 8 },
    weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
    weekBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F2F2F7', justifyContent: 'center', alignItems: 'center' },
    weekBtnActive: { backgroundColor: '#007AFF' },
    weekBtnText: { fontSize: 14, color: '#666' },
    weekBtnTextActive: { color: '#FFF', fontWeight: '600' },
    intervalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
    intervalInput: { backgroundColor: '#F2F2F7', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, width: 60, textAlign: 'center', marginHorizontal: 10, fontSize: 16 },

    pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.15)', justifyContent: 'flex-end' },
    pickerContainer: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 40 },
    pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 0.5, borderBottomColor: '#eee' },
    pickerTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
    pickerDone: { fontSize: 16, color: '#007AFF', fontWeight: '600' },
    wheelRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 20 },
    colon: { fontSize: 24, marginHorizontal: 10, fontWeight: 'bold', color: '#333' },

    statBox: { alignItems: 'center' },
    statBigValue: { fontSize: 20, fontWeight: '800', color: '#1C1C1E', fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto' },
    statUnit: { fontSize: 12, fontWeight: '600', color: '#999', marginLeft: 2 },
    statDivider: { width: 1, height: 32, backgroundColor: '#E5E5EA' },

    cardHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E' },

    emptyLogText: { textAlign: 'center', color: '#999', fontSize: 13, marginTop: 24, fontStyle: 'italic', marginBottom: 12 },

    freqEditContainer: { backgroundColor: '#F9F9F9', borderRadius: 12, padding: 12, marginBottom: 12 },

    linkedItemRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FAFAFA', borderRadius: 12, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: '#F5F5F5' },
    linkedItemIcon: { width: 44, height: 44, borderRadius: 8, backgroundColor: '#EEE', marginRight: 14, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
    linkedItemTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
    linkedItemSubtitle: { fontSize: 12, color: '#999', marginTop: 2 },

    // Badge in header
    badgeBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1 },
    badgeIcon: { marginRight: 4 },
    badgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
    badgeChevron: { marginLeft: 4 },
    headerPlaceholder: { width: 32 },

    // Title
    titleText: { fontSize: 24, fontWeight: '800', color: '#1C1C1E', textAlign: 'center', letterSpacing: -0.3, lineHeight: 32, marginBottom: 12 },
    titleInput: { fontSize: 24, fontWeight: '800', color: '#1C1C1E', textAlign: 'center', letterSpacing: -0.3, lineHeight: 32, marginBottom: 12, padding: 0 },

    // Breadcrumb
    breadcrumbRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', marginBottom: 16 },
    breadcrumbLabel: { fontSize: 13, marginLeft: 4 },
    breadcrumbChevron: { marginLeft: 2 },

    // Roots path (vision chain)
    rootsPathRow: {
        alignSelf: 'center',
        marginBottom: 12,
        backgroundColor: '#F9F5FF',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 5,
    },
    rootsPathText: { fontSize: 11, color: '#9B8EC4', letterSpacing: 0.2 },

    // ScrollView content
    scrollContent: { paddingBottom: 100, paddingHorizontal: 16, paddingTop: 4 },

    // Stats row
    statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, backgroundColor: '#F9F9F9', borderRadius: 12, paddingVertical: 12 },
    statBoxFlex: { flex: 1 },

    // Detail card sections
    sectionDivider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 8 },
    detailBlock: { backgroundColor: '#F9FAFB', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 6, marginBottom: 4 },
    detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
    detailRowNoBorder: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
    detailIcon: { marginRight: 10 },
    detailLabel: { fontSize: 14, color: '#666', width: 65 },
    detailValue: { fontSize: 14, color: '#333', flex: 1, textAlign: 'right', fontWeight: '500' },
    detailValueGreen: { fontSize: 14, color: '#34C759', flex: 1, textAlign: 'right', fontWeight: '700' },
    detailChevron: { marginLeft: 6 },

    // Date sub-section
    dateSubSection: { paddingLeft: 28, paddingRight: 4, paddingBottom: 4 },
    dateSubRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    dateSubLabel: { fontSize: 14, color: '#666', flex: 1 },
    dateSubValue: { fontSize: 14, color: '#007AFF', fontWeight: '500' },

    // Interval text
    intervalText: { fontSize: 14, color: '#666' },

    // Linked items section
    linkedSectionContainer: { marginTop: 8 },
    linkedSectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    linkedSectionTitleRow: { flexDirection: 'row', alignItems: 'center' },
    linkedItemBody: { flex: 1 },

    // Unit picker
    unitPickerRow: { flexDirection: 'row', flexWrap: 'wrap', paddingLeft: 50, paddingBottom: 10, gap: 8 },
    unitBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#F5F5F5' },
    unitBtnActive: { backgroundColor: '#007AFF' },
    unitBtnText: { fontSize: 12, color: '#666' },
    unitBtnTextActive: { color: '#FFF', fontWeight: '600' },
    unitBtnCustom: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E0E0E0', borderStyle: 'dashed' },
    unitBtnCustomText: { fontSize: 12, color: '#999' },

    // Apple sync row
    syncRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    syncLabel: { fontSize: 14, color: '#007AFF', fontWeight: '500' },
    syncStatusRow: { flexDirection: 'row', alignItems: 'center' },
    syncDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#34C759', marginRight: 6 },
    syncStatusText: { fontSize: 12, color: '#34C759' },

    // Time picker tabs
    timePickerTabs: { flexDirection: 'row', justifyContent: 'space-around', paddingBottom: 20 },
    timePickerTab: { padding: 10 },
    timePickerTabText: { color: '#007AFF', fontWeight: '600' },

    // Create button in header
    createHeaderBtn: { paddingHorizontal: 4, paddingVertical: 4 },
    createHeaderBtnText: { fontSize: 16, fontWeight: '600', color: '#007AFF' },
});

export default styles;

/**
 * ActionDetailModal.styles.js — 行动详情样式表
 *
 * 从 ActionDetailModal.js 提取。
 */

import { StyleSheet, Platform } from 'react-native';

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end' },
    container: { backgroundColor: '#F4F5F9', borderTopLeftRadius: 32, borderTopRightRadius: 32, height: '94%', overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
    closeBtn: { padding: 4 },
    moreBtn: { padding: 4 },
    content: { flex: 1, paddingHorizontal: 20 },

    card: {
        backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, marginBottom: 16,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
        borderWidth: 1, borderColor: '#F0F0F0',
    },

    thinkingSection: { marginTop: 16, marginBottom: 16, backgroundColor: '#F7F7F7', borderRadius: 12, padding: 12 },
    thinkingInput: { fontSize: 15, lineHeight: 22, color: '#333', minHeight: 80 },
    imageGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, gap: 8 },
    imageWrapper: { width: 60, height: 60, borderRadius: 8, position: 'relative' },
    imageThumb: { width: '100%', height: '100%', borderRadius: 8 },
    removeImageBtn: { position: 'absolute', top: -6, right: -6, backgroundColor: '#FFF', borderRadius: 10 },
    addImageBtn: {
        width: 60, height: 60, borderRadius: 8, borderWidth: 1, borderColor: '#DDD',
        borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF',
    },

    suggestionsContainer: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        backgroundColor: 'rgba(255,255,255,0.98)', borderTopWidth: 1, borderColor: '#EEE',
        maxHeight: 200, paddingBottom: 20, zIndex: 100,
    },
    groupHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#F9F9F9' },
    groupTitle: { fontSize: 12, fontWeight: '600' },
    suggestionItem: { paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#EEE' },
    suggestionText: { fontSize: 15, color: '#333' },

    breadcrumbPill: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, backgroundColor: '#F2F2F7', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 },
    breadcrumbText: { fontSize: 12, color: '#666', fontWeight: '500' },

    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
    projectTitle: { fontSize: 26, fontWeight: '700', color: '#1C1C1E', flex: 1, marginRight: 10, letterSpacing: -0.5 },
    inputTitle: { fontSize: 26, fontWeight: '700', color: '#1C1C1E', flex: 1, borderBottomWidth: 1, borderBottomColor: '#CCC' },

    statusPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start' },
    statusText: { fontSize: 12, fontWeight: '700' },
    divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 16 },

    statsGrid: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginBottom: 10 },
    statItem: { alignItems: 'center' },
    statValue: { fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 4 },
    statLabel: { fontSize: 12, color: '#999' },
    statSeparator: { width: 1, height: 30, backgroundColor: '#F0F0F0' },

    sectionLabel: { fontSize: 13, color: '#999', fontWeight: '600' },
    actionBtn: { marginHorizontal: 20, borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginTop: 10 },
    actionBtnText: { fontSize: 16, fontWeight: '700' },

    dateRangeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 12 },
    datePickerBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F7', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },
    datePickerText: { fontSize: 14, color: '#333', marginLeft: 6 },
    frequencyBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F2F2F7', paddingHorizontal: 14, paddingVertical: 12, borderRadius: 10, marginTop: 8 },
    frequencyBtnText: { fontSize: 15, color: '#333', marginLeft: 8 },
    totalTimesRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#E5E5EA' },
    totalTimesLabel: { fontSize: 14, color: '#666' },
    totalTimesValue: { fontSize: 18, fontWeight: '700', color: '#34C759' },

    freqLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    sectionLabelWithIcon: { fontSize: 13, color: '#999', fontWeight: '600', marginLeft: 6 },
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

    itemChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F7', borderRadius: 16, paddingHorizontal: 10, paddingVertical: 6, marginRight: 8, marginBottom: 8 },
    itemChipText: { fontSize: 13, color: '#333' },

    timeInfoContainer: { backgroundColor: '#F2F2F7', borderRadius: 12, padding: 12, marginVertical: 12 },
    timeInfoRow: { flexDirection: 'row', alignItems: 'center' },
    timeInfoLabel: { fontSize: 13, color: '#666', marginLeft: 6, fontWeight: '500' },
    timeInfoValue: { fontSize: 14, color: '#333', fontWeight: '600', marginLeft: 'auto' },

    pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.15)', justifyContent: 'flex-end' },
    pickerContainer: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 40 },
    pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 0.5, borderBottomColor: '#eee' },
    pickerTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
    pickerDone: { fontSize: 16, color: '#007AFF', fontWeight: '600' },
    wheelRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 20 },
    colon: { fontSize: 24, marginHorizontal: 10, fontWeight: 'bold', color: '#333' },

    checkInBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24 },
    checkInBtnText: { fontSize: 14, fontWeight: '700' },
    statsBand: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginTop: 8, backgroundColor: '#FAFAFA', borderRadius: 16, paddingVertical: 16 },
    statBox: { alignItems: 'center' },
    statBigValue: { fontSize: 20, fontWeight: '800', color: '#1C1C1E', fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto' },
    statUnit: { fontSize: 12, fontWeight: '600', color: '#999', marginLeft: 2 },
    statDivider: { width: 1, height: 32, backgroundColor: '#E5E5EA' },

    cardHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E' },
    monthNav: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F7', borderRadius: 16, padding: 4 },
    navBtn: { padding: 4 },
    monthLabel: { fontSize: 13, fontWeight: '600', color: '#333', marginHorizontal: 8, minWidth: 60, textAlign: 'center' },

    logInputContainer: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#F9F9F9', borderRadius: 16, padding: 12, marginTop: 8, minHeight: 80 },
    logInput: { flex: 1, fontSize: 15, color: '#333', paddingVertical: 4, textAlignVertical: 'top', lineHeight: 22 },
    logSendBtn: { backgroundColor: '#34C759', width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginLeft: 8, marginBottom: 4 },
    emptyLogText: { textAlign: 'center', color: '#999', fontSize: 13, marginTop: 24, fontStyle: 'italic', marginBottom: 12 },

    logItem: { flexDirection: 'row', marginBottom: 0 },
    logLeft: { alignItems: 'center', width: 24, marginRight: 12 },
    logDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#34C759', marginTop: 7, zIndex: 1 },
    logLine: { width: 2, backgroundColor: '#F2F2F7', position: 'absolute', top: 15, bottom: -15, left: 3 },
    logContent: { flex: 1, paddingBottom: 20 },
    logDate: { fontSize: 11, color: '#AAA', marginBottom: 3, fontWeight: '500' },
    logText: { fontSize: 15, color: '#333', lineHeight: 22 },

    infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 0.5, borderBottomColor: '#F0F0F0' },
    infoIconBox: { width: 24, height: 24, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    infoLabel: { fontSize: 15, color: '#333', fontWeight: '500' },
    infoValue: { fontSize: 15, color: '#666', marginRight: 8, textAlign: 'right' },
    freqEditContainer: { backgroundColor: '#F9F9F9', borderRadius: 12, padding: 12, marginBottom: 12 },

    linkedItemRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FAFAFA', borderRadius: 12, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: '#F5F5F5' },
    linkedItemIcon: { width: 44, height: 44, borderRadius: 8, backgroundColor: '#EEE', marginRight: 14, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
    linkedItemTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
    linkedItemSubtitle: { fontSize: 12, color: '#999', marginTop: 2 },

    thoughtsContainer: { marginBottom: 16, backgroundColor: '#FFF9F0', borderRadius: 16, padding: 16 },
    thoughtsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    thoughtsTitle: { fontSize: 13, color: '#DC863B', fontWeight: '700' },
    thoughtsContent: { fontSize: 15, color: '#5A4A42', lineHeight: 24 },

    // ── Extracted inline styles ──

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

    // ScrollView content
    scrollContent: { paddingBottom: 100, paddingHorizontal: 16, paddingTop: 4 },

    // Stats row
    statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, backgroundColor: '#F9F9F9', borderRadius: 12, paddingVertical: 12 },
    statsRowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    statBoxFlex: { flex: 1 },

    // Calendar dots
    calDotContainer: { alignItems: 'center', width: 12 },
    calDotBase: { width: 8, height: 8, borderRadius: 4 },
    calDotsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, justifyContent: 'flex-start' },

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

    // Farewell
    farewellCard: { marginTop: 16, backgroundColor: '#FAFAFA', borderWidth: 1, borderColor: '#E0E0E0' },
    farewellHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    farewellTitle: { fontSize: 15, fontWeight: '600', color: '#9E9E9E' },
    farewellReflection: { fontSize: 14, color: '#999', fontStyle: 'italic', lineHeight: 20 },
    farewellEmpty: { fontSize: 13, color: '#CCC' },

    // Farewell modal
    farewellOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    farewellSheet: { backgroundColor: '#FFF', borderRadius: 16, padding: 24, width: '85%', maxWidth: 360 },
    farewellModalTitle: { fontSize: 18, fontWeight: '700', color: '#5D4037', textAlign: 'center', marginBottom: 4 },
    farewellModalSub: { fontSize: 14, color: '#999', textAlign: 'center', marginBottom: 16 },
    farewellModalInput: { fontSize: 15, color: '#4A4A4A', backgroundColor: '#FFF8E1', borderRadius: 10, padding: 12, minHeight: 100, textAlignVertical: 'top', borderWidth: 1, borderColor: '#FFE0B2', marginBottom: 16 },
    farewellBtnRow: { flexDirection: 'row', gap: 12 },
    farewellCancelBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 10 },
    farewellCancelText: { fontSize: 16, color: '#999' },
    farewellConfirmBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: '#5D4037', borderRadius: 10 },
    farewellConfirmText: { fontSize: 16, color: '#FFF', fontWeight: '600' },

    // Time picker tabs
    timePickerTabs: { flexDirection: 'row', justifyContent: 'space-around', paddingBottom: 20 },
    timePickerTab: { padding: 10 },
    timePickerTabText: { color: '#007AFF', fontWeight: '600' },

    // Create button override
    createBtn: { backgroundColor: '#34C759', marginTop: 20 },
});

export default styles;

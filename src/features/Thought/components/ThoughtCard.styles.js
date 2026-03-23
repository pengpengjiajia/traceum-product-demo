/**
 * ThoughtCard.styles.js — 想法卡片样式表
 * 从 ThoughtCard.js 提取
 */
import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
    // PushPin
    pinWrap: {
        width: 24, height: 24,
        alignItems: 'center', justifyContent: 'center',
        transform: [{ rotate: '25deg' }],
        marginTop: -4, marginRight: -4,
    },
    pinNeedle: {
        position: 'absolute', bottom: 3, left: 11,
        width: 2, height: 10,
        backgroundColor: '#90A4AE',
        borderBottomLeftRadius: 1, borderBottomRightRadius: 1,
    },
    pinShadow: {
        position: 'absolute', bottom: 2, left: 10.5,
        width: 3, height: 1.5, borderRadius: 1.5,
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    pinHead: {
        position: 'absolute', top: 3, left: 7,
        width: 10, height: 10, borderRadius: 5,
        borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)',
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2, shadowRadius: 1, elevation: 2,
    },

    // Pile/Book/Board card
    pileCardOuter: { marginBottom: 12, marginTop: 4, marginLeft: 4, marginRight: 4 },
    stackLayer: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: '#FAFAF8', borderRadius: 20,
        borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.04)',
        shadowColor: '#002B5B', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    },
    pinOverlayPile: { position: 'absolute', top: -4, right: -4, zIndex: 10 },
    pinOverlayThought: { position: 'absolute', top: 16, right: 16, zIndex: 10 },
    selectionOverlay: { position: 'absolute', top: 8, right: 8, zIndex: 10 },
    pileCardInner: {
        borderRadius: 20,
        borderWidth: StyleSheet.hairlineWidth,
        borderCurve: 'continuous',
        shadowColor: '#002B5B', shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.06, shadowRadius: 16, elevation: 4,
        overflow: 'hidden',
    },
    pileImage: { width: '100%', height: 100, backgroundColor: '#F5F3F0' },
    cardPad16: { padding: 14 },
    pileTitleWrap: { flexDirection: 'column', alignItems: 'flex-start', marginBottom: 8 },
    pileFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
    pileIconWrap: {
        width: 26, height: 26, borderRadius: 7,
        alignItems: 'center', justifyContent: 'center',
    },
    pileCountBadge: { paddingHorizontal: 8, paddingVertical: 2, backgroundColor: 'rgba(0,0,0,0.04)', borderRadius: 8 },

    // Thought card
    thoughtCard: {
        borderRadius: 20, marginBottom: 12,
        borderCurve: 'continuous',
        shadowColor: '#002B5B', shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.06, shadowRadius: 14, elevation: 3,
        borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.04)',
    },
    thoughtImage: {
        width: '100%', height: 120,
        borderTopLeftRadius: 20, borderTopRightRadius: 20,
        backgroundColor: '#F5F3F0',
    },
    colorStrip: {
        height: 3, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    },
    colorLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
    colorLabelDot: { width: 8, height: 8, borderRadius: 4, marginRight: 5 },
    colorLabelText: { fontSize: 10, fontWeight: '500', letterSpacing: 0.3 },
    titleRow: {
        flexDirection: 'row', alignItems: 'flex-start',
        justifyContent: 'space-between', marginBottom: 6,
    },
    thoughtTitle: {
        flex: 1, fontSize: 16, fontFamily: 'NotoSerifSC_700Bold',
        lineHeight: 23, letterSpacing: 0.1,
    },
    thoughtContent: { fontSize: 13, lineHeight: 20, marginBottom: 10, opacity: 0.65 },
    metaRow: { flexDirection: 'row', alignItems: 'center', opacity: 0.5 },
    metaText: { fontSize: 10, marginLeft: 4, letterSpacing: 0.3 },
    badgeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, flexWrap: 'wrap', gap: 4 },
    backlinkBadge: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: 'rgba(46,125,50,0.08)', borderRadius: 8,
        paddingHorizontal: 6, paddingVertical: 2,
    },
    badgeEmoji: { fontSize: 9 },
    backlinkText: { fontSize: 9, color: '#2E7D32', marginLeft: 2, fontWeight: '500' },
    iterBadge: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: 'rgba(99,102,241,0.08)', borderRadius: 8,
        paddingHorizontal: 6, paddingVertical: 2,
    },
    iterText: { fontSize: 9, color: '#6366F1', marginLeft: 2, fontWeight: '500' },
});

export default styles;

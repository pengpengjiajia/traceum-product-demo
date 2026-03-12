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
    pileCardOuter: { marginBottom: 16, marginTop: 8, marginLeft: 6, marginRight: 6 },
    stackLayer: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: '#FFF', borderRadius: 16,
        borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)',
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
    },
    pinOverlayPile: { position: 'absolute', top: -4, right: -4, zIndex: 10 },
    pinOverlayThought: { position: 'absolute', top: 16, right: 16, zIndex: 10 },
    selectionOverlay: { position: 'absolute', top: 8, right: 8, zIndex: 10 },
    pileCardInner: {
        borderRadius: 24,
        borderWidth: 1,
        shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.05, shadowRadius: 16, elevation: 4,
        overflow: 'hidden',
    },
    pileImage: { width: '100%', height: 100, backgroundColor: '#F0F0F0' },
    cardPad16: { padding: 16 },
    pileTitleWrap: { flexDirection: 'column', alignItems: 'flex-start', marginBottom: 12 },
    pileFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
    pileIconWrap: {
        width: 28, height: 28, borderRadius: 8,
        alignItems: 'center', justifyContent: 'center',
    },
    pileCountBadge: { paddingHorizontal: 8, paddingVertical: 2, backgroundColor: '#F0F0F0', borderRadius: 8 },

    // Thought card
    thoughtCard: {
        borderRadius: 24, marginBottom: 16,
        shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.04, shadowRadius: 16, elevation: 3,
        borderWidth: 1, borderColor: 'rgba(0,0,0,0.02)',
    },
    thoughtImage: {
        width: '100%', height: 140,
        borderTopLeftRadius: 24, borderTopRightRadius: 24,
        backgroundColor: '#F0F0F0',
    },
    colorStrip: {
        height: 4, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    },
    colorLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    colorLabelDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
    colorLabelText: { fontSize: 11 },
    titleRow: {
        flexDirection: 'row', alignItems: 'flex-start',
        justifyContent: 'space-between', marginBottom: 12,
    },
    thoughtTitle: {
        flex: 1, fontSize: 18, fontFamily: 'NotoSerifSC_700Bold',
        lineHeight: 26, letterSpacing: 0.2,
    },
    thoughtContent: { fontSize: 14, lineHeight: 22, marginBottom: 14 },
    metaRow: { flexDirection: 'row', alignItems: 'center', opacity: 0.7 },
    metaText: { fontSize: 11, marginLeft: 6, letterSpacing: 0.5 },
    badgeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, flexWrap: 'wrap', gap: 6 },
    backlinkBadge: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#EDF7ED', borderRadius: 6,
        paddingHorizontal: 7, paddingVertical: 3,
    },
    badgeEmoji: { fontSize: 10 },
    backlinkText: { fontSize: 10, color: '#2E7D32', marginLeft: 3 },
    iterBadge: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#F0EDFF', borderRadius: 6,
        paddingHorizontal: 7, paddingVertical: 3,
    },
    iterText: { fontSize: 10, color: '#6366F1', marginLeft: 3 },
});

export default styles;

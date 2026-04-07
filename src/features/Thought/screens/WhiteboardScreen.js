/**
 * WhiteboardScreen — 无限画布白板（编排层）
 *
 * 支持四种白板类型：
 *   1. thought   — 想法堆白板（普通模式）
 *   2. goal      — 规划白板（阶段→分组框，项目+行动→卡片）
 *   3. warehouse — 仓库白板（子分类→分组框，实体→卡片）
 *   4. panorama  — 全景规划空间
 *
 * 本文件只做编排：调用 hooks → 拼装 JSX。
 * 逻辑分布：
 *   useWhiteboardData           — 数据加载 + state + cardPosMap
 *   useWhiteboardLifecycle      — 初始化 + focus + reset + scroll 定位
 *   useWhiteboardDragHandlers   — 拖拽 / 分组 / 端口 / 便签
 *   useWhiteboardLinks          — 连线计算
 *   useWhiteboardRadialMenu     — 径向长按菜单
 */

import React, { useState, useRef } from 'react';
import {
    View, Text, ScrollView, StyleSheet,
    StatusBar, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import { getCategoryIdByBoardId, getGoalIdByBoardId } from '@shared/database';
import { getSoulAttribute } from '@shared/theme/constants';

// Hooks
import useWhiteboardData from '../hooks/useWhiteboardData';
import useWhiteboardLifecycle from '../hooks/useWhiteboardLifecycle';
import useWhiteboardDragHandlers from '../hooks/useWhiteboardDragHandlers';
import useWhiteboardLinks from '@engines/whiteboard/hooks/useWhiteboardLinks';
import useWhiteboardRadialMenu from '@engines/whiteboard/hooks/useWhiteboardRadialMenu';
import useCanvasGesture from '@engines/whiteboard/hooks/useCanvasGesture';

// Components
import { GridLines, LinkEndpoint, RadialMenu, LinkCurve, TempLinkCurve } from '@engines/whiteboard/WhiteboardSubComponents';
import WhiteboardCard, { CARD_W } from '@engines/whiteboard/cards/WhiteboardCard';
import EntityWhiteboardCard from '@engines/whiteboard/cards/EntityWhiteboardCard';
import BoardGroupFrame from '../components/BoardGroupFrame';
import PlanWhiteboardCard from '@engines/whiteboard/cards/PlanWhiteboardCard';
import ImportCardModal from '../components/ImportCardModal';
import StickyNote from '../components/StickyNote';
import Bounceable from '@shared/components/ui/Bounceable';
import EditModeButton from '@shared/components/ui/EditModeButton';

const CANVAS_SIZE = 3000;
const CARD_H = 90;

// ═══════════════════════════════════════════
// Board type detection
// ═══════════════════════════════════════════
function useBoardType(board, paramCategoryId, paramGoalId, paramBoardType) {
    const needsDetection = !paramBoardType && !paramGoalId && !paramCategoryId && !!board?.id;

    const [boardType, setBoardType] = useState(() => {
        if (paramBoardType === 'panorama') return 'panorama';
        if (paramGoalId) return 'goal';
        if (paramCategoryId) return 'warehouse';
        return 'thought';
    });
    const [categoryId, setCategoryId] = useState(paramCategoryId || null);
    const [goalId, setGoalId] = useState(paramGoalId || null);
    const [boardTypeReady, setBoardTypeReady] = useState(!needsDetection);

    React.useEffect(() => {
        if (!needsDetection) {
            setBoardTypeReady(true);
            return;
        }
        setBoardTypeReady(false);
        let cancelled = false;
        (async () => {
            const gid = await getGoalIdByBoardId(board.id);
            if (cancelled) return;
            if (gid) {
                setGoalId(gid);
                setBoardType('goal');
                setBoardTypeReady(true);
                return;
            }
            const cid = await getCategoryIdByBoardId(board.id);
            if (cancelled) return;
            if (cid) {
                setCategoryId(cid);
                setBoardType('warehouse');
                setBoardTypeReady(true);
                return;
            }
            setBoardType('thought');
            setBoardTypeReady(true);
        })();
        return () => { cancelled = true; };
    }, [board?.id, needsDetection]);

    return { boardType, categoryId, goalId, boardTypeReady };
}

// ═══════════════════════════════════════════
// Header Pill Component (内部小帮手)
// ═══════════════════════════════════════════
const HeaderPill = ({ children, style, ac }) => (
    <View style={[styles.headerPillOuter, { borderRadius: style?.borderRadius || 19 }, style]}>
        <View style={[styles.headerPillInner, { borderRadius: style?.borderRadius || 19 }]}>
            <BlurView intensity={ac.isDark ? 40 : 35} tint={ac.isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: ac.cardBg, opacity: ac.isDark ? 0.3 : 0.25 }]} />
            <View style={styles.headerPillContent}>
                {children}
            </View>
        </View>
    </View>
);

// ═══════════════════════════════════════════
// Main Component
// ═══════════════════════════════════════════
export default function WhiteboardScreen({ navigation, route }) {
    const insets = useSafeAreaInsets();
    const ac = useAdaptiveColors('thoughts');
    const board = route.params?.board;
    const paramCategoryId = route.params?.categoryId;
    const paramGoalId = route.params?.goalId;
    const paramBoardType = route.params?.boardType;

    const { boardType, categoryId, goalId, boardTypeReady } = useBoardType(board, paramCategoryId, paramGoalId, paramBoardType);

    // ═══ Canvas Scroll (ScrollView 原生缩放 + 平移) ═══
    const { scrollRef, scrollEnabled, setScrollEnabled, handleScroll, handleCanvasLayout, jumpTo, scale } = useCanvasGesture();


    // ═══ UI State ═══
    const [editMode, setEditMode] = useState(false);
    const [selectedCards, setSelectedCards] = useState(new Set());
    const [importVisible, setImportVisible] = useState(false);

    // ═══ Hook 1: Data ═══
    const {
        cards, setCards, entityCards, setEntityCards, entityNotesMap,
        planCards, setPlanCards, panoramaActionsMap,
        links, setLinks, groups, setGroups, notes, setNotes,
        linksVersion, setLinksVersion, tempLine, setTempLine,
        cardPosMap, cardHeightMap, tempLineRef,
        loadAll, loadCards, loadLinks, loadGroups, loadNotes,
        resetAllState,
    } = useWhiteboardData({ board, boardType, categoryId, goalId });

    // ═══ Hook 2: Radial Menu ═══
    const {
        radialMenu, highlightedKey, radialAnim,
        canvasPan: radialPan, closeRadialMenu,
    } = useWhiteboardRadialMenu({
        boardId: board?.id,
        notesCount: notes.length,
        loadCards,
        loadNotes,
        setScrollEnabled,
        setImportVisible,
    });

    // ═══ Hook 3: Lifecycle ═══
    const { canvasReady } = useWhiteboardLifecycle({
        board, boardType, categoryId, goalId, boardTypeReady,
        loadAll, cardPosMap, resetAllState,
        jumpTo, navigation,
    });

    // ═══ Hook 4: Link Computation ═══
    const {
        computedLinks, handleCardHeight,
        handleLinkReconnect, handleLinkDelete, handleEditLabel, getLinkType,
        bestPorts,
    } = useWhiteboardLinks({
        links, linksVersion, cardPosMap, cardHeightMap,
        loadLinks, setLinksVersion,
    });

    // ═══ Hook 5: Drag Handlers ═══
    const {
        handleDragEnd, handleDragMove, handleCardPress,
        handleEntityPress, handleEntityDragEnd, handleEntityDragMove,
        handlePlanDragEnd, handlePlanDragMove, handlePlanPress, handlePlanLongPress,
        handleSelect,
        handlePortDragStart, handlePortDragMove, handlePortDragEnd,
        handleCreateGroup, handleDeleteGroup, handleGroupRename,
        handleDeleteSelected, handleGroupResize,
        handleGroupDragEnd, handleGroupDragMove,
        handleNoteDragEnd, handleNoteEdit,
    } = useWhiteboardDragHandlers({
        board, boardType, navigation, editMode,
        cards, setCards, entityCards, setEntityCards, planCards, setPlanCards,
        groups, links, cardPosMap, cardHeightMap,
        setLinksVersion, setSelectedCards, selectedCards,
        setScrollEnabled, setTempLine, tempLineRef,
        loadAll, loadLinks, loadNotes, loadGroups,
        bestPorts,
    });

    // ═══ UI Helpers ═══
    const toggleEditMode = React.useCallback(() => {
        setEditMode(prev => { if (prev) setSelectedCards(new Set()); return !prev; });
    }, []);

    const boardLabel = boardType === 'panorama' ? '规划空间' : boardType === 'goal' ? '规划空间' : boardType === 'warehouse' ? '仓库白板' : '白板';
    const boardIcon = boardType === 'panorama' ? 'map-outline' : boardType === 'goal' ? 'map-outline' : boardType === 'warehouse' ? 'grid-outline' : 'easel-outline';
    const totalCards = cards.length + entityCards.length + planCards.length;

    // ═══════════════════════════════════════
    // RENDER
    // ═══════════════════════════════════════
    return (
        <View style={[styles.root, { backgroundColor: ac.pageBg }]}>
            <StatusBar barStyle={ac.isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
            <LinearGradient colors={[ac.pageBg, ac.cardBg, ac.pageBg]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            
            {/* Toolbar - 绝对定位全屏浮层 */}
            <View style={[styles.toolbar, { position: 'absolute', top: insets.top || 12, left: 0, right: 0 }]} pointerEvents="box-none">
                <Bounceable onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <HeaderPill ac={ac} style={{ width: 38, height: 38 }}>
                        <Ionicons name="chevron-back" size={24} color={ac.text1} style={{ marginLeft: -2 }} />
                    </HeaderPill>
                </Bounceable>

                <HeaderPill ac={ac} style={{ height: 38 }}>
                    <View style={styles.pill}>
                        <Ionicons name={boardIcon} size={15} color="#6366F1" style={{ marginRight: 6 }} />
                        <Text style={[styles.pillTxt, { color: ac.text1 }]} numberOfLines={1}>{boardType === 'goal' ? boardLabel : (board?.title || boardLabel)}</Text>
                    </View>
                </HeaderPill>

                <HeaderPill ac={ac} style={{ height: 38, minWidth: 38 }}>
                    <View style={[styles.toolbarActions, { paddingHorizontal: editMode && selectedCards.size > 0 ? 12 : 2 }]}>
                        <EditModeButton isActive={editMode} onToggle={toggleEditMode} accentColor="#6366F1" inactiveColor={ac.text1} size={34} iconSize={20} />
                        {editMode && selectedCards.size >= 2 && (
                            <Bounceable onPress={handleCreateGroup} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Ionicons name="albums-outline" size={22} color={ac.text1} />
                            </Bounceable>
                        )}
                        {editMode && selectedCards.size > 0 && (
                            <Bounceable onPress={handleDeleteSelected} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Ionicons name="trash-outline" size={22} color="#FF3B30" />
                            </Bounceable>
                        )}
                    </View>
                </HeaderPill>
            </View>

            {/* Canvas area wrapper */}
            <View style={styles.flex1}>
            {canvasReady ? (
            <ScrollView
                ref={scrollRef}
                scrollEnabled={scrollEnabled}
                pinchGestureEnabled
                maximumZoomScale={4}
                minimumZoomScale={0.35}
                centerContent
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
                bounces={false}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                contentContainerStyle={styles.canvas}
                {...(radialPan?.panHandlers ?? {})}
            >
                <View style={styles.canvas} onLayout={handleCanvasLayout}>
                    <GridLines />

                    {/* 连线层 */}
                    {computedLinks.map(cl => {
                        const srcCard = planCards.find(p => `plan_${p.id}` === cl.source_id);
                        const lineColor = srcCard ? (getSoulAttribute(srcCard.color_type)?.color || '#8E9AAF') : '#8E9AAF';
                        return (
                            <LinkCurve
                                key={`lc-${cl.source_id}-${cl.target_id}`}
                                cl={{ ...cl, lineColor }}
                            />
                        );
                    })}
                    {tempLine && (
                        <TempLinkCurve
                            fromX={tempLine.fromX} fromY={tempLine.fromY}
                            toX={tempLine.toX} toY={tempLine.toY}
                        />
                    )}

                    {/* Link endpoints (edit mode) */}
                    {editMode && computedLinks.map(cl => (
                        <React.Fragment key={`ep-${cl.source_id}-${cl.target_id}`}>
                            <Bounceable
                                onPress={() => handleEditLabel(cl)}
                                style={{
                                    position: 'absolute',
                                    left: (cl.pts.x1 + cl.pts.x2) / 2 - 16,
                                    top: (cl.pts.y1 + cl.pts.y2) / 2 - 16,
                                    width: 32, height: 32, borderRadius: 20,
                                    backgroundColor: 'rgba(0,122,255,0.08)',
                                    alignItems: 'center', justifyContent: 'center', zIndex: 999,
                                }}
                            >
                                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(99,102,241,0.5)' }} />
                            </Bounceable>
                            <LinkEndpoint x={cl.pts.x1} y={cl.pts.y1} link={cl} end="source"
                                cardPosMap={cardPosMap} cardHeightMap={cardHeightMap}
                                setScrollEnabled={setScrollEnabled} setTempLine={setTempLine}
                                tempLineRef={tempLineRef} onReconnect={handleLinkReconnect} onDelete={handleLinkDelete} zoomScaleRef={scale} />
                            <LinkEndpoint x={cl.pts.x2} y={cl.pts.y2} link={cl} end="target"
                                cardPosMap={cardPosMap} cardHeightMap={cardHeightMap}
                                setScrollEnabled={setScrollEnabled} setTempLine={setTempLine}
                                tempLineRef={tempLineRef} onReconnect={handleLinkReconnect} onDelete={handleLinkDelete} zoomScaleRef={scale} />
                        </React.Fragment>
                    ))}

                    {/* ── Thought Cards ── */}
                    {boardType !== 'goal' && boardType !== 'panorama' && cards.map(card => (
                        <WhiteboardCard
                            key={card.id} item={card}
                            initialX={card.board_x ?? 1500} initialY={card.board_y ?? 1500}
                            editMode={editMode} selected={selectedCards.has(card.id)}
                            onDragEnd={handleDragEnd} onDragMove={handleDragMove}
                            onPress={handleCardPress} onSelect={handleSelect}
                            setScrollEnabled={setScrollEnabled}
                            onPortDragStart={handlePortDragStart} onPortDragMove={handlePortDragMove} onPortDragEnd={handlePortDragEnd}
                            onHeightChange={handleCardHeight} zoomScaleRef={scale}
                        />
                    ))}

                    {/* ── Sticky Notes ── */}
                    {notes.map(n => (
                        <StickyNote key={n.id} note={n} onDragEnd={handleNoteDragEnd} onEdit={handleNoteEdit} setScrollEnabled={setScrollEnabled} />
                    ))}

                    {/* ── Group Frames ── */}
                    {groups.map(g => (
                        <BoardGroupFrame
                            key={g.id} group={g}
                            onDelete={handleDeleteGroup} onRename={handleGroupRename}
                            onDragEnd={handleGroupDragEnd}
                            onDragMove={handleGroupDragMove} onResize={handleGroupResize}
                            setScrollEnabled={setScrollEnabled} zoomScaleRef={scale}
                        />
                    ))}

                    {/* ── Entity Cards ── */}
                    {boardType === 'warehouse' && entityCards.map(ec => (
                        <EntityWhiteboardCard
                            key={`entity_${ec.id}`} item={ec}
                            initialX={ec.board_x ?? 1500} initialY={ec.board_y ?? 1500}
                            editMode={editMode} selected={selectedCards.has(`entity_${ec.id}`)}
                            onDragEnd={handleEntityDragEnd} onDragMove={handleEntityDragMove}
                            onPress={handleEntityPress} onSelect={handleSelect}
                            setScrollEnabled={setScrollEnabled}
                            onPortDragStart={handlePortDragStart} onPortDragMove={handlePortDragMove} onPortDragEnd={handlePortDragEnd}
                            onHeightChange={handleCardHeight} zoomScaleRef={scale}
                            latestNote={entityNotesMap[String(ec.id)] || null}
                        />
                    ))}

                    {/* ── Plan Cards ── */}
                    {planCards.map(pc => {
                        const planType = pc.type === 'goal' ? 'goal' : pc.type === 'project' ? 'project' : 'habit';
                        return (
                            <PlanWhiteboardCard
                                key={`plan_${pc.id}`} item={pc} planType={planType}
                                initialX={pc.board_x ?? 1500} initialY={pc.board_y ?? 1500}
                                editMode={editMode} selected={selectedCards.has(`plan_${pc.id}`)}
                                onDragEnd={handlePlanDragEnd} onDragMove={handlePlanDragMove}
                                onPress={handlePlanPress} onLongPress={handlePlanLongPress} onSelect={handleSelect}
                                setScrollEnabled={setScrollEnabled}
                                onPortDragStart={handlePortDragStart} onPortDragMove={handlePortDragMove} onPortDragEnd={handlePortDragEnd}
                                onHeightChange={handleCardHeight} zoomScaleRef={scale}
                                compactMode={boardType === 'panorama' && planType === 'project'}
                                actions={boardType === 'panorama' ? (panoramaActionsMap[pc.id] || []) : []}
                            />
                        );
                    })}

                    {/* 径向菜单 */}
                    {radialMenu.visible && (
                        <RadialMenu
                            x={radialMenu.canvasX} y={radialMenu.canvasY}
                            anim={radialAnim} highlightedKey={highlightedKey}
                            onClose={closeRadialMenu}
                        />
                    )}
                </View>
            </ScrollView>
            ) : (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="rgba(99,102,241,0.4)" />
            </View>
            )}
            </View>

            {/* 定位按钮 */}
            {totalCards > 0 && (
                <Bounceable
                    onPress={() => {
                        const allPos = Object.values(cardPosMap.current);
                        if (allPos.length === 0) return;
                        let minX = Infinity, minY = Infinity;
                        for (const p of allPos) {
                            if (p.x < minX) minX = p.x;
                            if (p.y < minY) minY = p.y;
                        }
                        for (const g of groups) {
                            if (g.x < minX) minX = g.x;
                            if (g.y < minY) minY = g.y;
                        }
                        jumpTo(Math.max(0, minX - 40), Math.max(0, minY - 40));
                    }}
                    style={styles.locateBtn}
                    hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                    haptic
                >
                    <Ionicons name="locate-outline" size={26} color={ac.text1} />
                </Bounceable>
            )}

            <ImportCardModal
                visible={importVisible}
                onClose={() => setImportVisible(false)}
                boardId={board?.id}
                existingCardIds={[
                    ...cards.map(c => c.id),
                    ...entityCards.map(ec => `entity_${ec.id}`),
                    ...planCards.map(pc => `plan_${pc.id}`),
                ]}
                onImported={loadAll}
            />

            {radialMenu.visible && (
                <RadialMenu x={radialMenu.x} y={radialMenu.y} anim={radialAnim} highlightedKey={highlightedKey} />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1 },
    toolbar: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: 0, paddingBottom: 12, zIndex: 100, overflow: 'visible',
    },
    headerPillOuter: {
        shadowColor: '#000000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6,
        elevation: 2, borderCurve: 'continuous',
    },
    headerPillInner: {
        flex: 1, overflow: 'hidden', borderCurve: 'continuous',
        borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(120,120,120,0.18)',
    },
    headerPillContent: {
        flex: 1, alignItems: 'center', justifyContent: 'center',
    },
    toolbarActions: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38 },
    pill: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, paddingHorizontal: 16, height: 38 },
    pillTxt: { fontSize: 15, flexShrink: 1, letterSpacing: 0.3 },
    canvas: { width: CANVAS_SIZE, height: CANVAS_SIZE },
    locateBtn: { position: 'absolute', bottom: 44, right: 20, zIndex: 50 },
    flex1: { flex: 1, overflow: 'hidden' },
    // canvasContainer: 已由 useCanvasGesture 的 canvasStyle 替代（居中绝对定位）
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});

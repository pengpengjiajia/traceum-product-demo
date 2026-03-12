import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import {
    View,
    Text,
    Modal,
    TouchableOpacity,
    TextInput,
    Animated,
    PanResponder,
    StyleSheet,
    Alert,
    Dimensions,
    ScrollView,
    Keyboard,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from 'expo-haptics';

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const ROW_HEIGHT = 48;
const INDENT_WIDTH = 24;

/* ─── Helpers ────────────────────────────────────────────── */

function flattenTree(nodes, depth = 0, parentId = null, collapsed = new Set()) {
    const result = [];
    for (const node of nodes) {
        result.push({ ...node, depth, parentId });
        if (!collapsed.has(node.id) && node.children?.length > 0) {
            result.push(...flattenTree(node.children, depth + 1, node.id, collapsed));
        }
    }
    return result;
}

/* ═════════════════════════════════════════════════════════════ */

export default function SubCategoryManagerModal({
    visible,
    category,
    onClose,
    onAddSubCategory,
    onDeleteSubCategory,
    onReorder,
    onRenameSubCategory,
    onDeleteCategory,
    onStackItems,
    onEditDetails,
}) {
    const [editingId, setEditingId] = useState(null);
    const [editingText, setEditingText] = useState("");
    const [collapsedNodes, setCollapsedNodes] = useState(new Set());
    const [dragActiveId, setDragActiveId] = useState(null);
    const [dragTargetIdx, setDragTargetIdx] = useState(-1);

    const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
    const backdropAnim = useRef(new Animated.Value(0)).current;
    const dragTranslateY = useRef(new Animated.Value(0)).current;

    // ─ Refs for drag state (avoid stale closures in PanResponder) ─
    const dragRef = useRef({
        nodeId: null,
        parentId: null,
        siblings: [],      // original sibling list
        startIndex: -1,    // original index in siblings
        currentIndex: -1,  // where the item currently sits
        startY: 0,
    });
    const scrollEnabledRef = useRef(true);
    const [scrollEnabled, setScrollEnabled] = useState(true);
    const onReorderRef = useRef(null);
    useEffect(() => { onReorderRef.current = onReorder; }, [onReorder]);

    // Build flat list
    const flatList = useMemo(() => {
        if (!category?.children) return [];
        return flattenTree(category.children, 0, category.id, collapsedNodes);
    }, [category, collapsedNodes]);

    const flatListRef = useRef([]);
    useEffect(() => { flatListRef.current = flatList; }, [flatList]);

    /* ═══ Animate in/out ════════════════════════════════════ */
    useEffect(() => {
        if (visible) {
            setEditingId(null);
            setDragActiveId(null);
            setDragTargetIdx(-1);
            Animated.parallel([
                Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }),
                Animated.timing(backdropAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 200, useNativeDriver: true }),
                Animated.timing(backdropAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
            ]).start();
        }
    }, [visible]);

    /* ═══ Actions ═══════════════════════════════════════════ */
    const handleClose = () => { Keyboard.dismiss(); setEditingId(null); setDragActiveId(null); setDragTargetIdx(-1); onClose(); };

    const handleAdd = async (parentId) => { if (onAddSubCategory) await onAddSubCategory(parentId); };

    const handleDeleteSub = (subId, subTitle) => {
        Alert.alert("确认删除", `删除「${subTitle}」及其中所有内容？`, [
            { text: "取消", style: "cancel" },
            { text: "删除", style: "destructive", onPress: async () => { if (onDeleteSubCategory) await onDeleteSubCategory(subId); } },
        ]);
    };

    const handleDeleteWhole = () => {
        Alert.alert("删除整个栏目", `删除「${category?.title}」将清空所有内容。`, [
            { text: "取消", style: "cancel" },
            { text: "确认删除", style: "destructive", onPress: () => { handleClose(); if (onDeleteCategory) onDeleteCategory(category.id); } },
        ]);
    };

    const handleStack = () => { handleClose(); if (onStackItems) setTimeout(() => onStackItems(category.id), 100); };

    const startRename = (id, title) => { if (dragActiveId) return; setEditingId(id); setEditingText(title); };

    const finishRename = async () => {
        if (editingId && editingText.trim() && onRenameSubCategory) {
            await onRenameSubCategory(editingId, editingText.trim());
        }
        setEditingId(null); setEditingText("");
    };

    const toggleCollapse = (id) => {
        setCollapsedNodes((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
    };

    /* ═══════════════════════════════════════════════════════
     * DRAG-TO-REORDER — NO array reorder during drag = NO jerk
     *
     * The dragged item follows the finger via translateY.
     * A blue insertion marker shows the target position.
     * Array reordering only happens on release.
     * ═══════════════════════════════════════════════════════ */

    const dragTargetIdxRef = useRef(-1);

    const panResponder = useMemo(
        () =>
            PanResponder.create({
                onStartShouldSetPanResponder: () => true,
                onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dy) > 3,
                onMoveShouldSetPanResponderCapture: (_, gs) => Math.abs(gs.dy) > 8,
                onPanResponderTerminationRequest: () => false,
                onShouldBlockNativeResponder: () => true,

                onPanResponderGrant: () => {
                    dragTranslateY.setValue(0);
                },

                onPanResponderMove: (_, gs) => {
                    const dr = dragRef.current;
                    if (!dr.nodeId || dr.siblings.length <= 1) return;

                    // Simply follow finger — no offset tricks
                    dragTranslateY.setValue(gs.dy);

                    // Calculate target position index (for insertion marker)
                    const rawIdx = dr.startIndex + gs.dy / ROW_HEIGHT;
                    const newIdx = Math.max(0, Math.min(Math.round(rawIdx), dr.siblings.length - 1));

                    if (newIdx !== dragTargetIdxRef.current) {
                        dragTargetIdxRef.current = newIdx;
                        setDragTargetIdx(newIdx);
                    }
                },

                onPanResponderRelease: async () => {
                    const dr = dragRef.current;
                    const targetIdx = dragTargetIdxRef.current;

                    // Animate snap back
                    const snapToY = (targetIdx - dr.startIndex) * ROW_HEIGHT;
                    Animated.spring(dragTranslateY, {
                        toValue: snapToY,
                        useNativeDriver: true,
                        tension: 300,
                        friction: 25,
                    }).start(() => {
                        setDragActiveId(null);
                        setDragTargetIdx(-1);
                        dragTranslateY.setValue(0);
                    });

                    // Commit new order to DB
                    if (dr.nodeId && targetIdx >= 0 && targetIdx !== dr.startIndex && dr.siblings.length > 0) {
                        const newOrder = dr.siblings.map((s) => s.id);
                        const [moved] = newOrder.splice(dr.startIndex, 1);
                        newOrder.splice(targetIdx, 0, moved);
                        if (onReorderRef.current) await onReorderRef.current(newOrder);
                    }

                    // Re-enable scroll
                    scrollEnabledRef.current = true;
                    setScrollEnabled(true);
                    dragTargetIdxRef.current = -1;
                    dragRef.current = { nodeId: null, parentId: null, siblings: [], startIndex: -1, currentIndex: -1, startY: 0 };
                },

                onPanResponderTerminate: () => {
                    Animated.spring(dragTranslateY, { toValue: 0, useNativeDriver: true }).start();
                    setDragActiveId(null);
                    setDragTargetIdx(-1);
                    scrollEnabledRef.current = true;
                    setScrollEnabled(true);
                    dragTargetIdxRef.current = -1;
                    dragRef.current = { nodeId: null, parentId: null, siblings: [], startIndex: -1, currentIndex: -1, startY: 0 };
                },
            }),
        [],
    );

    /** Called when user long-presses a row */
    const startDrag = useCallback((node) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setEditingId(null);

        const fl = flatListRef.current;
        const siblings = fl.filter((n) => n.parentId === node.parentId);
        const startIndex = siblings.findIndex((s) => s.id === node.id);

        dragRef.current = {
            nodeId: node.id,
            parentId: node.parentId,
            siblings: [...siblings],
            startIndex,
            currentIndex: startIndex,
            startY: 0,
        };

        dragTranslateY.setValue(0);
        dragTargetIdxRef.current = startIndex;
        scrollEnabledRef.current = false;
        setScrollEnabled(false);
        setDragActiveId(node.id);
        setDragTargetIdx(startIndex);
    }, []);

    /* ═══ Counts ═════════════════════════════════════════════ */
    const countItems = (cat) => {
        let count = cat.items?.length || 0;
        if (cat.children) for (const c of cat.children) count += countItems(c);
        return count;
    };
    const totalItems = category ? countItems(category) : 0;
    const isDragging = dragActiveId !== null;

    /* ═══ Display list — no reordering during drag ════════════ */
    const displayList = flatList;

    /* ═══ Render a tree node row ════════════════════════════ */
    const renderNode = (node) => {
        const isBeingDragged = dragActiveId === node.id;
        const hasChildren = node.children?.length > 0;
        const isCollapsed = collapsedNodes.has(node.id);
        const paddingLeft = node.depth * INDENT_WIDTH + 12;

        // Insertion marker logic
        let showMarkerBefore = false;
        let showMarkerAfter = false;
        if (isDragging && !isBeingDragged) {
            const dr = dragRef.current;
            // Only show markers among siblings of the dragged item
            if (node.parentId === dr.parentId) {
                const sibIdx = dr.siblings.findIndex((s) => s.id === node.id);
                if (sibIdx >= 0) {
                    // Moving DOWN: show marker AFTER the target
                    if (dragTargetIdx > dr.startIndex && sibIdx === dragTargetIdx) {
                        showMarkerAfter = true;
                    }
                    // Moving UP: show marker BEFORE the target
                    if (dragTargetIdx < dr.startIndex && sibIdx === dragTargetIdx) {
                        showMarkerBefore = true;
                    }
                }
            }
        }

        return (
            <React.Fragment key={node.id}>
                {showMarkerBefore && (
                    <View style={[styles.insertMarker, { marginLeft: paddingLeft + 20 }]} />
                )}

                <Animated.View
                    style={[
                        styles.nodeRow,
                        { paddingLeft },
                        isBeingDragged && {
                            transform: [{ translateY: dragTranslateY }],
                            zIndex: 999,
                            elevation: 12,
                        },
                        isBeingDragged && styles.nodeRowActive,
                    ]}
                    {...(isBeingDragged ? panResponder.panHandlers : {})}
                >
                    {/* Expand/Collapse */}
                    <TouchableOpacity
                        onPress={() => hasChildren && toggleCollapse(node.id)}
                        style={styles.expandBtn}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        disabled={isDragging}
                    >
                        {hasChildren ? (
                            <Ionicons name={isCollapsed ? "chevron-forward" : "chevron-down"} size={14} color="#8E8E93" />
                        ) : (
                            <View style={{ width: 14 }} />
                        )}
                    </TouchableOpacity>

                    {/* Folder icon */}
                    <Ionicons
                        name={hasChildren ? "folder" : "folder-outline"}
                        size={16}
                        color={isBeingDragged ? "#4A90D9" : hasChildren ? "#4A90D9" : "#C7C7CC"}
                        style={{ marginRight: 6 }}
                    />

                    {/* Title — long press to drag */}
                    <TouchableOpacity
                        style={styles.titleArea}
                        activeOpacity={0.6}
                        onPress={() => startRename(node.id, node.title)}
                        onLongPress={() => startDrag(node)}
                        delayLongPress={200}
                        disabled={isDragging && !isBeingDragged}
                    >
                        {editingId === node.id ? (
                            <TextInput
                                style={styles.titleInput}
                                value={editingText}
                                onChangeText={setEditingText}
                                onBlur={finishRename}
                                onSubmitEditing={finishRename}
                                autoFocus
                                returnKeyType="done"
                                selectTextOnFocus
                            />
                        ) : (
                            <Text style={styles.titleText} numberOfLines={1}>{node.title}</Text>
                        )}
                    </TouchableOpacity>

                    {/* Item count */}
                    {(node.items?.length > 0) && (
                        <Text style={styles.countBadge}>{node.items.length}</Text>
                    )}

                    {/* Add child */}
                    <TouchableOpacity
                        onPress={() => handleAdd(node.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                        style={styles.actionBtn}
                        disabled={isDragging}
                    >
                        <Ionicons name="add-circle-outline" size={17} color="#4A90D9" />
                    </TouchableOpacity>

                    {/* Delete */}
                    <TouchableOpacity
                        onPress={() => handleDeleteSub(node.id, node.title)}
                        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                        style={styles.actionBtn}
                        disabled={isDragging}
                    >
                        <Ionicons name="close-circle" size={17} color="#D1D1D6" />
                    </TouchableOpacity>
                </Animated.View>

                {showMarkerAfter && (
                    <View style={[styles.insertMarker, { marginLeft: paddingLeft + 20 }]} />
                )}
            </React.Fragment>
        );
    };

    /* ═══ Main render ════════════════════════════════════════ */
    return (
        <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
            {/* Backdrop */}
            <Animated.View style={[styles.backdrop, {
                opacity: backdropAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.4] }),
            }]}>
                <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleClose} />
            </Animated.View>

            {/* Sheet */}
            <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>
                <View style={styles.handleBar}><View style={styles.handleIndicator} /></View>

                {/* Header */}
                <View style={styles.rootRow}>
                    <View style={styles.rootIconBox}>
                        <Ionicons name="folder-open" size={20} color="#FFF" />
                    </View>
                    <View style={styles.rootInfo}>
                        <Text style={styles.rootTitle}>{category?.title}</Text>
                        <Text style={styles.rootMeta}>
                            {displayList.length} 个子栏 · {totalItems} 个实体
                        </Text>
                    </View>
                    {onEditDetails && (
                        <TouchableOpacity
                            onPress={() => { handleClose(); setTimeout(() => onEditDetails(category?.id), 200); }}
                            style={styles.editBtn}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <Ionicons name="create-outline" size={18} color="#8E8E93" />
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity onPress={handleClose} style={styles.doneBtn}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <Text style={styles.doneBtnText}>完成</Text>
                    </TouchableOpacity>
                </View>

                {/* Tree list */}
                <ScrollView
                    style={styles.treeContainer}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    showsVerticalScrollIndicator={false}
                    scrollEnabled={scrollEnabled}
                    scrollEventThrottle={16}
                >
                    {displayList.map((node) => renderNode(node))}

                    {displayList.length === 0 && (
                        <View style={styles.emptyState}>
                            <Ionicons name="folder-open-outline" size={32} color="#D1D1D6" />
                            <Text style={styles.emptyText}>暂无子栏</Text>
                        </View>
                    )}
                </ScrollView>

                {/* Footer */}
                <View style={styles.footer}>
                    <TouchableOpacity style={styles.addBtn} onPress={() => handleAdd(category?.id)}>
                        <Ionicons name="add" size={16} color="#4A90D9" />
                        <Text style={styles.addBtnText}>增加子栏</Text>
                    </TouchableOpacity>
                    <View style={styles.secondaryActions}>
                        <TouchableOpacity style={styles.secondaryBtn} onPress={handleStack}>
                            <Ionicons name="layers-outline" size={15} color="#8E8E93" />
                            <Text style={styles.secondaryBtnText}>组合到此栏</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.secondaryBtn} onPress={handleDeleteWhole}>
                            <Ionicons name="trash-outline" size={15} color="#FF3B30" />
                            <Text style={[styles.secondaryBtnText, { color: "#FF3B30" }]}>删除该栏</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Animated.View>
        </Modal>
    );
}

/* ═══ Styles ═══════════════════════════════════════════════ */
const styles = StyleSheet.create({
    backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "#000" },
    sheet: {
        position: "absolute", bottom: 0, left: 0, right: 0,
        maxHeight: SCREEN_HEIGHT * 0.75,
        backgroundColor: "#FFFFFF",
        borderTopLeftRadius: 16, borderTopRightRadius: 16,
        overflow: "hidden",
        shadowColor: "#000", shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.08, shadowRadius: 12, elevation: 20,
    },
    handleBar: { alignItems: "center", paddingTop: 10, paddingBottom: 4 },
    handleIndicator: { width: 36, height: 4, borderRadius: 2, backgroundColor: "#E5E5EA" },

    rootRow: {
        flexDirection: "row", alignItems: "center",
        paddingHorizontal: 20, paddingVertical: 14,
        borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#F2F2F7",
    },
    rootIconBox: {
        width: 34, height: 34, borderRadius: 9,
        backgroundColor: "#4A90D9", alignItems: "center", justifyContent: "center",
    },
    rootInfo: { flex: 1, marginLeft: 12 },
    rootTitle: { fontSize: 17, fontWeight: "700", color: "#1C1C1E" },
    rootMeta: { fontSize: 12, color: "#8E8E93", marginTop: 1 },
    doneBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, backgroundColor: "#F2F2F7" },
    doneBtnText: { fontSize: 14, fontWeight: "600", color: "#007AFF" },
    editBtn: { padding: 6, marginRight: 8 },

    treeContainer: { flex: 1, paddingTop: 4 },

    nodeRow: {
        flexDirection: "row", alignItems: "center",
        height: ROW_HEIGHT, paddingRight: 8,
        backgroundColor: "#FFFFFF",
    },
    nodeRowActive: {
        backgroundColor: "#F0F6FF",
        borderRadius: 12,
        shadowColor: "#4A90D9",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
    },

    expandBtn: { width: 20, alignItems: "center", justifyContent: "center", marginRight: 2 },

    titleArea: { flex: 1, justifyContent: "center", marginRight: 4 },
    titleText: { fontSize: 15, fontWeight: "500", color: "#1C1C1E" },
    titleInput: {
        fontSize: 15, fontWeight: "500", color: "#007AFF",
        padding: 0, margin: 0, borderBottomWidth: 1, borderBottomColor: "#007AFF", paddingBottom: 2,
    },

    countBadge: {
        fontSize: 11, color: "#AEAEB2",
        backgroundColor: "#F2F2F7", paddingHorizontal: 5, paddingVertical: 1,
        borderRadius: 6, overflow: "hidden", marginRight: 4,
    },

    actionBtn: { padding: 4 },

    dragHandle: { paddingVertical: 12, paddingHorizontal: 8, marginLeft: 2 },

    insertMarker: {
        height: 2,
        backgroundColor: "#4A90D9",
        borderRadius: 1,
        marginRight: 12,
        marginVertical: 2,
    },

    emptyState: { paddingVertical: 32, alignItems: "center" },
    emptyText: { fontSize: 13, color: "#AEAEB2", marginTop: 8 },

    footer: {
        paddingHorizontal: 20, paddingTop: 10, paddingBottom: 34,
        borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#F2F2F7",
    },
    addBtn: {
        flexDirection: "row", alignItems: "center", justifyContent: "center",
        paddingVertical: 10, borderRadius: 10,
        borderWidth: 1, borderColor: "#E5E5EA", borderStyle: "dashed", marginBottom: 10,
    },
    addBtnText: { fontSize: 14, fontWeight: "500", color: "#4A90D9", marginLeft: 4 },
    secondaryActions: { flexDirection: "row", justifyContent: "center", gap: 24 },
    secondaryBtn: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
    secondaryBtnText: { fontSize: 13, color: "#8E8E93", marginLeft: 4 },
});

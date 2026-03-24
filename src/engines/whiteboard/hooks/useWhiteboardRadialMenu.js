/**
 * useWhiteboardRadialMenu — 白板径向长按菜单逻辑
 *
 * 【职责】
 *   - 径向菜单的状态管理（visible, position, highlighted key）
 *   - 长按识别 + PanResponder（拖选 → 松手执行）
 *   - 菜单动作派发（新卡片、便签、照片、相机、导入）
 *
 * 【Ref-Sync 模式】
 *   PanResponder 通过 useRef(PanResponder.create(...)) 创建，闭包只执行一次。
 *   所有会变化的回调（executeRadialAction, closeRadialMenu, setScrollEnabled）
 *   必须通过 Ref-Sync 传入，否则 PanResponder 永远使用初始闭包。
 *
 * 从 WhiteboardScreen.js 提取，遵循 dev-principles.md 文件大小红线。
 */

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { Alert, Animated, PanResponder } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import {
    insertThought, updateBoardPosition, createBoardNote,
} from '@shared/database';

// 必须与 WhiteboardSubComponents.js 的 RADIAL_ITEMS 保持一致
const RADIAL_RADIUS = 72;
const RADIAL_ITEMS = [
    { key: 'card',   angle:   0 },
    { key: 'note',   angle:  60 },
    { key: 'photo',  angle: 120 },
    { key: 'camera', angle: 180 },
    { key: 'import', angle: 240 },
    { key: 'pin',    angle: 300 },
];

// 纯函数：命中检测，不依赖任何 state
function hitTestRadialItem(fX, fY, cX, cY) {
    const dx = fX - cX, dy = fY - cY;
    if (Math.sqrt(dx * dx + dy * dy) < 30) return null;
    for (const item of RADIAL_ITEMS) {
        const rad = (item.angle * Math.PI) / 180;
        const ix = Math.cos(rad) * RADIAL_RADIUS, iy = Math.sin(rad) * RADIAL_RADIUS;
        if (Math.sqrt((dx - ix) ** 2 + (dy - iy) ** 2) < 42) return item.key;
    }
    return null;
}

export default function useWhiteboardRadialMenu({
    boardId, notesCount, loadCards, loadNotes, setScrollEnabled, setImportVisible,
}) {
    // ═══ State ═══
    const [radialMenu, setRadialMenu] = useState({ visible: false, x: 0, y: 0, canvasX: 0, canvasY: 0 });
    const [highlightedKey, setHighlightedKey] = useState(null);
    const radialAnim = useRef(new Animated.Value(0)).current;
    const radialRef = useRef({ visible: false, x: 0, y: 0, canvasX: 0, canvasY: 0, highlighted: null });
    const longPressTimer = useRef(null);

    // ═══ Ref-Sync：PanResponder 闭包 → Ref 桥接 ═══
    const boardIdRef = useRef(boardId);
    const notesCountRef = useRef(notesCount);
    const loadCardsRef = useRef(loadCards);
    const loadNotesRef = useRef(loadNotes);
    const setScrollEnabledRef = useRef(setScrollEnabled);
    const setImportVisibleRef = useRef(setImportVisible);

    useEffect(() => { boardIdRef.current = boardId; }, [boardId]);
    useEffect(() => { notesCountRef.current = notesCount; }, [notesCount]);
    useEffect(() => { loadCardsRef.current = loadCards; }, [loadCards]);
    useEffect(() => { loadNotesRef.current = loadNotes; }, [loadNotes]);
    useEffect(() => { setScrollEnabledRef.current = setScrollEnabled; }, [setScrollEnabled]);
    useEffect(() => { setImportVisibleRef.current = setImportVisible; }, [setImportVisible]);

    // ═══ Actions（通过 Ref 读取最新值） ═══
    const closeRadialMenu = useCallback(() => {
        Animated.timing(radialAnim, { toValue: 0, duration: 120, useNativeDriver: true })
            .start(() => { setRadialMenu(m => ({ ...m, visible: false })); radialRef.current.visible = false; });
        setHighlightedKey(null);
        radialRef.current.highlighted = null;
    }, [radialAnim]);

    // closeRadialMenu 也需要 Ref-Sync（PanResponder.onTerminate 中使用）
    const closeRef = useRef(closeRadialMenu);
    useEffect(() => { closeRef.current = closeRadialMenu; }, [closeRadialMenu]);

    // 辅助：将图片插入白板为卡片（通过 Ref 读取最新 boardId）
    const insertImageCard = useCallback(async (imageUri, cx, cy) => {
        const now = new Date().toISOString().split('T')[0];
        const id = await insertThought('', '', now, [imageUri], 'seed', 'thought', boardIdRef.current);
        await updateBoardPosition(id, cx, cy);
        loadCardsRef.current();
    }, []); // 无依赖 — 通过 Ref 读取

    const executeRadialAction = useCallback((key, cx, cy) => {
        setRadialMenu(m => ({ ...m, visible: false }));
        radialRef.current.visible = false;
        setHighlightedKey(null);
        radialRef.current.highlighted = null;
        radialAnim.setValue(0);

        const bid = boardIdRef.current;

        const handlers = {
            card: () => {
                Alert.prompt('New Card', 'Title', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Add', onPress: async (text) => {
                        if (!text?.trim()) return;
                        const now = new Date().toISOString().split('T')[0];
                        const id = await insertThought(text.trim(), '', now, [], 'seed', 'thought', bid);
                        await updateBoardPosition(id, cx, cy);
                        loadCardsRef.current();
                    }},
                ], 'plain-text');
            },
            note: () => {
                Alert.prompt('New Note', 'Content', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Add', onPress: async (text) => {
                        if (!text?.trim()) return;
                        const colors = ['yellow', 'blue', 'green', 'pink'];
                        await createBoardNote(bid, text.trim(), cx, cy, colors[notesCountRef.current % colors.length]);
                        loadNotesRef.current();
                    }},
                ], 'plain-text');
            },
            import: () => setImportVisibleRef.current(true),
            pin: () => {
                // 在当前画布位置放置一个别针便签（固定位置提示）
                Alert.prompt('添加别针', '别针内容', [
                    { text: '取消', style: 'cancel' },
                    { text: '固定', onPress: async (text) => {
                        if (!text?.trim()) return;
                        await createBoardNote(bid, text.trim(), cx, cy, 'red');
                        loadNotesRef.current();
                    }},
                ], 'plain-text');
            },
            photo: async () => {
                try {
                    const result = await ImagePicker.launchImageLibraryAsync({
                        mediaTypes: ImagePicker.MediaTypeOptions.Images,
                        allowsMultipleSelection: false,
                        quality: 0.8,
                    });
                    if (!result.canceled && result.assets?.[0]?.uri) {
                        await insertImageCard(result.assets[0].uri, cx, cy);
                    }
                } catch (e) {
                    console.error('[Whiteboard] Pick photo error:', e);
                }
            },
            camera: async () => {
                try {
                    const perm = await ImagePicker.requestCameraPermissionsAsync();
                    if (!perm.granted) {
                        Alert.alert('需要相机权限', '请在设置中允许访问相机');
                        return;
                    }
                    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
                    if (!result.canceled && result.assets?.[0]?.uri) {
                        await insertImageCard(result.assets[0].uri, cx, cy);
                    }
                } catch (e) {
                    console.error('[Whiteboard] Camera error:', e);
                }
            },
        };

        handlers[key]?.();
    }, [radialAnim, insertImageCard]); // 依赖极少 — 通过 Ref 读取实际数据

    // executeRadialAction Ref-Sync
    const execRef = useRef(executeRadialAction);
    useEffect(() => { execRef.current = executeRadialAction; }, [executeRadialAction]);

    // ═══ Canvas PanResponder（闭包固定，通过 Ref 读取最新值） ═══
    const canvasPan = useMemo(() =>
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onStartShouldSetPanResponderCapture: () => false,
            onMoveShouldSetPanResponder: () => radialRef.current.visible,
            onMoveShouldSetPanResponderCapture: () => false,
            onPanResponderTerminationRequest: () => !radialRef.current.visible,
            onPanResponderGrant: (e) => {
                const { pageX, pageY, locationX, locationY } = e.nativeEvent;
                longPressTimer.current = setTimeout(() => {
                    radialRef.current = { visible: true, x: pageX, y: pageY, canvasX: locationX, canvasY: locationY, highlighted: null };
                    radialAnim.setValue(0);
                    setRadialMenu({ visible: true, x: pageX, y: pageY, canvasX: locationX, canvasY: locationY });
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    Animated.spring(radialAnim, { toValue: 1, useNativeDriver: true, damping: 14, stiffness: 180, mass: 0.7 }).start();
                    setScrollEnabledRef.current(false);
                }, 400);
            },
            onPanResponderMove: (e) => {
                if (!radialRef.current.visible) {
                    if (longPressTimer.current) { clearTimeout(longPressTimer.current); longPressTimer.current = null; }
                    return;
                }
                const { pageX, pageY } = e.nativeEvent;
                const key = hitTestRadialItem(pageX, pageY, radialRef.current.x, radialRef.current.y);
                if (key !== radialRef.current.highlighted) {
                    radialRef.current.highlighted = key;
                    setHighlightedKey(key);
                    if (key) Haptics.selectionAsync();
                }
            },
            onPanResponderRelease: () => {
                if (longPressTimer.current) { clearTimeout(longPressTimer.current); longPressTimer.current = null; }
                if (!radialRef.current.visible) return;
                const { highlighted, canvasX, canvasY } = radialRef.current;
                setScrollEnabledRef.current(true);
                if (highlighted) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    execRef.current(highlighted, canvasX, canvasY);
                } else {
                    closeRef.current();
                }
            },
            onPanResponderTerminate: () => {
                if (longPressTimer.current) { clearTimeout(longPressTimer.current); longPressTimer.current = null; }
                setScrollEnabledRef.current(true);
                if (radialRef.current.visible) closeRef.current();
            },
        }),
    []); // 空依赖 — 通过 Ref 读取一切可变值

    return {
        radialMenu, highlightedKey, radialAnim,
        canvasPan, closeRadialMenu,
    };
}

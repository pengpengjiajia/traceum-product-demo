/**
 * DayRecordCard.js — 「当下」页内联「今日记录」面板
 *
 * 两区设计：
 *   ① 上方 — 日记区：LiveMarkdownEditor 长文，auto-save → cat_thought_diary
 *   ② 下方 — 想法区：今日快速想法列表 + 一键新增（insertThought）
 *
 * 接收的 Props:
 *   todayDiary       null | { id, content, title, date }
 *   todayThoughts    [{ id, title, content, created_at }]   — 今日想法列表
 *   selectedDate     string 'YYYY-MM-DD'
 *   onClose          () => void
 *   onDiarySaved     () => void   — 日记 save 后通知父组件刷新
 *   onThoughtSaved   () => void   — 想法 save 后通知父组件刷新
 *   onThoughtPress   (thought) => void — 点击想法条目，进入编辑
 *   ac               AdaptiveColors
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View, Text, Keyboard, KeyboardAvoidingView,
    Platform, StyleSheet, ScrollView, TextInput,
} from 'react-native';
import Bounceable from '@shared/components/ui/Bounceable';
import { Ionicons } from '@expo/vector-icons';
import LiveMarkdownEditor from '@engines/thought-template/LiveMarkdownEditor';
import MarkdownToolbar from '@engines/thought-template/MarkdownToolbar';
import { saveDiaryToThoughtsPile, insertThought } from '@shared/database';

const DEBOUNCE_MS = 1500;

const DayRecordCard = ({
    todayDiary,
    todayThoughts = [],
    selectedDate,
    onClose,
    onDiarySaved,
    onThoughtSaved,
    onThoughtPress,
    initialTab = 'diary',
    ac,
}) => {
    // ── Tab 状态：'diary' | 'thoughts' ──
    const [activeTab, setActiveTab] = useState(initialTab);

    // ── 日记编辑状态 ──
    const [localContent, setLocalContent] = useState(todayDiary?.content || '');
    const [contentSelection, setContentSelection] = useState({ start: 0, end: 0 });
    const [keyboardVisible, setKeyboardVisible] = useState(false);

    // undo/redo
    const undoStackRef = useRef([]);
    const redoStackRef = useRef([]);
    const isUndoRedoRef = useRef(false);

    // debounce + Ref-Sync
    const debounceRef = useRef(null);
    const contentRef = useRef(todayDiary?.content || '');
    const diaryIdRef = useRef(todayDiary?.id || null);
    const methodsRef = useRef(null);

    // ── 快速想法输入 ──
    const [quickThought, setQuickThought] = useState('');
    const thoughtInputRef = useRef(null);

    // ── 键盘监听 ──
    useEffect(() => {
        const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
        const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
        return () => { show.remove(); hide.remove(); };
    }, []);

    // ── todayDiary 外部变化同步（仅空时同步一次）──
    useEffect(() => {
        if (todayDiary?.content && localContent === '') {
            setLocalContent(todayDiary.content);
            contentRef.current = todayDiary.content;
        }
        if (todayDiary?.id) diaryIdRef.current = todayDiary.id;
    }, [todayDiary]);

    // ── 日记保存 ──
    const saveNow = useCallback(async () => {
        const content = contentRef.current;
        const savedId = await saveDiaryToThoughtsPile({
            id: diaryIdRef.current,
            title: content.split('\n')[0]?.slice(0, 40) || '日记',
            content,
            date: selectedDate,
            images: [],
        });
        if (savedId && savedId !== diaryIdRef.current) {
            diaryIdRef.current = savedId;
        }
        onDiarySaved?.();
    }, [selectedDate, onDiarySaved]);

    const handleTextChange = useCallback((text) => {
        if (!isUndoRedoRef.current) {
            undoStackRef.current.push(localContent);
            if (undoStackRef.current.length > 200) undoStackRef.current.shift();
            redoStackRef.current = [];
        }
        setLocalContent(text);
        contentRef.current = text;
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(saveNow, DEBOUNCE_MS);
    }, [localContent, saveNow]);

    const handleUndo = useCallback(() => {
        if (undoStackRef.current.length === 0) return;
        isUndoRedoRef.current = true;
        redoStackRef.current.push(localContent);
        const prev = undoStackRef.current.pop();
        setLocalContent(prev);
        contentRef.current = prev;
        setTimeout(() => { isUndoRedoRef.current = false; }, 50);
    }, [localContent]);

    const handleRedo = useCallback(() => {
        if (redoStackRef.current.length === 0) return;
        isUndoRedoRef.current = true;
        undoStackRef.current.push(localContent);
        const next = redoStackRef.current.pop();
        setLocalContent(next);
        contentRef.current = next;
        setTimeout(() => { isUndoRedoRef.current = false; }, 50);
    }, [localContent]);

    // ── 快速新增想法 ──
    const handleAddThought = useCallback(async () => {
        const text = quickThought.trim();
        if (!text) return;
        await insertThought(
            text.split('\n')[0]?.slice(0, 40) || '想法',
            text,
            selectedDate,
            [], // images
            'seed',
            'thought',
        );
        setQuickThought('');
        onThoughtSaved?.();
    }, [quickThought, selectedDate, onThoughtSaved]);

    // ── 关闭：flush + 关闭 ──
    const handleClose = useCallback(async () => {
        clearTimeout(debounceRef.current);
        await saveNow();
        onClose?.();
    }, [saveNow, onClose]);

    // ── 卸载时 flush ──
    useEffect(() => {
        return () => {
            clearTimeout(debounceRef.current);
            saveDiaryToThoughtsPile({
                id: diaryIdRef.current,
                title: contentRef.current.split('\n')[0]?.slice(0, 40) || '日记',
                content: contentRef.current,
                date: selectedDate,
                images: [],
            }).then(savedId => {
                if (savedId && savedId !== diaryIdRef.current) {
                    diaryIdRef.current = savedId;
                }
                onDiarySaved?.();
            });
        };
    }, []);

    const canUndo = undoStackRef.current.length > 0;
    const canRedo = redoStackRef.current.length > 0;
    const bgColor = ac?.isDark ? 'rgba(28,28,30,0.95)' : '#FFFFFF';
    const borderColor = ac?.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={s.kav}
            keyboardVerticalOffset={0}
        >
            <View style={[s.card, { backgroundColor: bgColor, borderColor }]}>
                {/* ─── 卡片头部 ─── */}
                <View style={s.header}>
                    <View style={s.tabRow}>
                        <Bounceable
                            onPress={() => setActiveTab('diary')}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                            <Text style={[s.tabText, { color: activeTab === 'diary' ? (ac?.text1 || '#1C1C1E') : (ac?.text3 || '#AEAEB2') }]}>
                                日记
                            </Text>
                        </Bounceable>
                        <View style={[s.tabDot, { backgroundColor: ac?.text3 || '#AEAEB2' }]} />
                        <Bounceable
                            onPress={() => setActiveTab('thoughts')}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                            <Text style={[s.tabText, { color: activeTab === 'thoughts' ? (ac?.text1 || '#1C1C1E') : (ac?.text3 || '#AEAEB2') }]}>
                                想法{todayThoughts.length > 0 ? ` · ${todayThoughts.length}` : ''}
                            </Text>
                        </Bounceable>
                    </View>
                    <Bounceable onPress={handleClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                        <Ionicons name="close" size={20} color={ac?.text2 || '#8E8E93'} />
                    </Bounceable>
                </View>

                {/* ─── Tab 内容区 ─── */}
                {activeTab === 'diary' ? (
                    /* ── ① 日记区 ── */
                    <LiveMarkdownEditor
                        style={s.editor}
                        value={localContent}
                        onChangeText={handleTextChange}
                        onSelectionStateChange={setContentSelection}
                        methodsRef={methodsRef}
                        placeholder="此刻想记点什么…"
                        placeholderTextColor={ac?.text3 || '#C7C7CC'}
                        autoFocus={activeTab === 'diary'}
                    />
                ) : (
                    /* ── ② 想法区 ── */
                    <ScrollView
                        style={s.thoughtsScroll}
                        contentContainerStyle={{ paddingBottom: 8 }}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* 快速输入行 */}
                        <View style={[s.quickInputRow, { borderColor }]}>
                            <TextInput
                                ref={thoughtInputRef}
                                style={[s.quickInput, { color: ac?.text1 || '#1C1C1E' }]}
                                placeholder="快速记一个想法…"
                                placeholderTextColor={ac?.text3 || '#C7C7CC'}
                                value={quickThought}
                                onChangeText={setQuickThought}
                                multiline
                                returnKeyType="default"
                                onSubmitEditing={handleAddThought}
                                blurOnSubmit={false}
                                autoFocus={activeTab === 'thoughts'}
                            />
                            <Bounceable
                                onPress={handleAddThought}
                                style={[s.addBtn, { opacity: quickThought.trim() ? 1 : 0.35 }]}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                                <Ionicons name="arrow-up-circle-outline" size={26} color={ac?.text1 || '#1C1C1E'} />
                            </Bounceable>
                        </View>

                        {/* 今日想法列表 */}
                        {todayThoughts.length === 0 ? (
                            <Text style={[s.emptyHint, { color: ac?.text3 || '#AEAEB2' }]}>
                                今日暂无想法，记下脑海中涌现的一切
                            </Text>
                        ) : (
                            todayThoughts.map(t => (
                                <Bounceable
                                    key={t.id}
                                    onPress={() => onThoughtPress?.(t)}
                                    style={[s.thoughtItem, { borderColor }]}
                                >
                                    <Text style={[s.thoughtTitle, { color: ac?.text1 || '#1C1C1E' }]} numberOfLines={1}>
                                        {t.title || t.content?.split('\n')[0] || '无题'}
                                    </Text>
                                    {t.content && t.content !== t.title && (
                                        <Text style={[s.thoughtSnippet, { color: ac?.text3 || '#8E8E93' }]} numberOfLines={2}>
                                            {t.content}
                                        </Text>
                                    )}
                                </Bounceable>
                            ))
                        )}
                    </ScrollView>
                )}
            </View>

            {/* ─── Markdown 工具栏（日记 Tab + 键盘弹起时）── */}
            {activeTab === 'diary' && keyboardVisible && (
                <MarkdownToolbar
                    value={localContent}
                    selection={contentSelection}
                    onChangeText={handleTextChange}
                    onSelectionUpdate={(newSel) => {
                        setContentSelection(newSel);
                        methodsRef.current?.setSelection?.(newSel);
                        methodsRef.current?.focus?.();
                    }}
                    onUndo={handleUndo}
                    onRedo={handleRedo}
                    canUndo={canUndo}
                    canRedo={canRedo}
                    onPickImage={null}
                />
            )}
        </KeyboardAvoidingView>
    );
};

const s = StyleSheet.create({
    kav: { flex: 1 },
    card: {
        flex: 1,
        borderRadius: 20,
        borderWidth: StyleSheet.hairlineWidth,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    tabRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    tabText: {
        fontSize: 15,
        fontWeight: '500',
        letterSpacing: -0.2,
    },
    tabDot: {
        width: 3,
        height: 3,
        borderRadius: 2,
        opacity: 0.4,
    },
    editor: {
        flex: 1,
        fontSize: 16,
        lineHeight: 24,
        letterSpacing: -0.2,
    },
    thoughtsScroll: {
        flex: 1,
    },
    quickInputRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        borderBottomWidth: StyleSheet.hairlineWidth,
        paddingBottom: 12,
        marginBottom: 12,
    },
    quickInput: {
        flex: 1,
        fontSize: 15,
        lineHeight: 22,
        letterSpacing: -0.2,
        minHeight: 36,
        maxHeight: 100,
    },
    addBtn: {
        marginLeft: 8,
        marginBottom: 2,
    },
    emptyHint: {
        fontSize: 13,
        textAlign: 'center',
        marginTop: 24,
        lineHeight: 20,
        letterSpacing: -0.1,
    },
    thoughtItem: {
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    thoughtTitle: {
        fontSize: 14,
        fontWeight: '500',
        letterSpacing: -0.2,
    },
    thoughtSnippet: {
        fontSize: 12,
        marginTop: 2,
        lineHeight: 18,
        letterSpacing: -0.1,
    },
});

export default DayRecordCard;

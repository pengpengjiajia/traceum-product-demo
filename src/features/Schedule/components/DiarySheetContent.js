/**
 * DiarySheetContent — 日记编辑内容（纯业务，不含弹出壳层）
 *
 * 【操作流】
 *   弹出 → 自动聚焦键盘 → 用户编辑 → 1.5s debounce 自动保存
 *   关闭 → BottomSheet 调用 saveNow → 数据落库 → 回调刷新
 *
 * 【存储映射】
 *   saveDiaryToThoughtsPile(bioItem) — 日记堆自动归档
 *
 * 外部通过 ref.saveNow() 触发即时保存（供 BottomSheet.onBeforeClose 调用）
 */

import React, {
    useState, useEffect, useRef, useCallback, useMemo,
    forwardRef, useImperativeHandle,
} from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { saveDiaryToThoughtsPile } from '@shared/database';
import Bounceable from '@shared/components/ui/Bounceable';

const DiarySheetContent = forwardRef(({
    todayDiary, selectedDate, dateHeader, onSaved, onClose,
}, ref) => {
    const inputRef = useRef(null);

    // ── 日记数据 ──
    const [content, setContent] = useState('');
    const autoSaveTimer = useRef(null);
    const isSaving = useRef(false);

    // 日记标题
    const diaryTitle = useMemo(() => {
        if (todayDiary?.title) return todayDiary.title;
        if (dateHeader?.month && dateHeader?.day) {
            return `${dateHeader.month}${dateHeader.day}日 日记`;
        }
        return `${selectedDate} 日记`;
    }, [todayDiary, selectedDate, dateHeader]);

    // ── 打开时加载已有内容 + 自动聚焦 ──
    useEffect(() => {
        setContent(todayDiary?.content || '');
        isFirstEdit.current = true;
        // 延迟聚焦，确保弹簧动画完成
        const t = setTimeout(() => inputRef.current?.focus(), 350);
        return () => clearTimeout(t);
    }, [todayDiary]);

    // ── 核心保存 ──
    const saveNow = useCallback(async () => {
        if (isSaving.current) return;
        const curContent = content;
        if (!curContent.trim()) return;

        isSaving.current = true;
        try {
            await saveDiaryToThoughtsPile({
                id: todayDiary?.id || null,
                title: diaryTitle,
                content: curContent,
                date: selectedDate,
                images: [],
            });
            onSaved?.();
        } catch (e) {
            console.error('[DiarySheet] save failed:', e);
        } finally {
            isSaving.current = false;
        }
    }, [content, todayDiary, diaryTitle, selectedDate, onSaved]);

    // Ref-Sync 供闭包使用
    const saveNowRef = useRef(saveNow);
    saveNowRef.current = saveNow;

    // ── 暴露 saveNow 给 BottomSheet ──
    useImperativeHandle(ref, () => ({
        saveNow: () => saveNowRef.current(),
    }), []);

    // ── debounce 自动保存 ──
    const isFirstEdit = useRef(true);
    useEffect(() => {
        if (isFirstEdit.current) {
            isFirstEdit.current = false;
            return;
        }
        clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = setTimeout(() => {
            saveNowRef.current();
        }, 1500);
        return () => clearTimeout(autoSaveTimer.current);
    }, [content]);

    // ── 完成按钮 ──
    const handleDone = useCallback(() => {
        clearTimeout(autoSaveTimer.current);
        onClose?.();
    }, [onClose]);

    return (
        <View style={s.container}>
            {/* Header */}
            <View style={s.header}>
                <Text style={s.headerTitle}>{diaryTitle}</Text>
                <Bounceable
                    onPress={handleDone}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons name="checkmark-circle" size={28} color="#007AFF" />
                </Bounceable>
            </View>

            {/* 编辑器 */}
            <TextInput
                ref={inputRef}
                style={s.editor}
                value={content}
                onChangeText={setContent}
                placeholder="写下此刻的感受…"
                placeholderTextColor="#C7C7CC"
                multiline
                textAlignVertical="top"
                autoFocus={false}
                scrollEnabled
            />
        </View>
    );
});

DiarySheetContent.displayName = 'DiarySheetContent';
export default React.memo(DiarySheetContent);

const s = StyleSheet.create({
    container: {
        width: '100%',
        minHeight: 250,
        paddingHorizontal: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 4,
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.06)',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.3,
    },
    editor: {
        flex: 1,
        fontSize: 16,
        lineHeight: 24,
        color: '#1C1C1E',
        paddingTop: 16,
        paddingBottom: 16,
    },
});

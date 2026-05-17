/**
 * useThoughtInput — 想法/日记输入状态管理
 * 
 * 职责单一：仅管理输入文本状态、图片选择、编辑状态、CRUD 操作。
 * 
 * @提及逻辑 → useMentionPicker.js
 * STATUS_MAP → @shared/theme/constants.js
 * 
 * 依赖方：ScheduleScreen、ThoughtsScreen。
 */

import { useState, useRef, useCallback } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { getTodayDate } from "@shared/utils/date";
import { useLanguage } from "@shared/i18n";
import {
    THOUGHT_UNCATEGORIZED_ID,
    getThought,
    insertThought,
    updateThought,
    deleteNode,
    deleteDiary,
    syncMentionLinks,
} from '@shared/database';

export default function useThoughtInput({ navigation, loadThoughts, loadDiaries }) {
    const { t } = useLanguage();
    // --- 输入文本状态 ---
    const [inputText, setInputText] = useState('');
    const [diaryTitle, setDiaryTitle] = useState('');
    const [selectedImages, setSelectedImages] = useState([]);
    const [creationDate, setCreationDate] = useState(
        getTodayDate(),
    );

    // --- 编辑状态 ---
    const [editingDiaryId, setEditingDiaryId] = useState(null);
    const [editingItemType, setEditingItemType] = useState('diary');
    const [expandedCardId, setExpandedCardId] = useState(null);
    const [isAddModalVisible, setIsAddModalVisible] = useState(false);
    const [pendingMentionIds, setPendingMentionIds] = useState(new Set());
    const currentLinkedNodes = useRef(new Set());

    // --- 输入处理 ---
    const handleInputChange = useCallback((text) => {
        setInputText(text);
    }, []);

    const pickImage = useCallback(async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.8,
        });
        if (!result.canceled) {
            setSelectedImages((prev) => [...prev, result.assets[0].uri]);
        }
    }, []);

    const removeImage = useCallback((index) => {
        setSelectedImages((prev) => prev.filter((_, i) => i !== index));
    }, []);

    // --- 卡片操作 ---
    const handleAction = useCallback((diary) => {
        setExpandedCardId((prev) => (prev === diary.id ? null : diary.id));
    }, []);

    // --- 保存（通过 BioDetail 统一编辑器） ---
    const handleSaveFromDetail = useCallback(async (newItem) => {
        try {
            const dateStr = newItem.date || getTodayDate();
            let thoughtId = newItem.id;
            const existing = thoughtId ? await getThought(thoughtId) : null;
            const parentId =
                newItem.parent_id ?? newItem.parentId ?? THOUGHT_UNCATEGORIZED_ID;

            if (existing) {
                await updateThought(
                    newItem.id, newItem.title, newItem.content,
                    dateStr, newItem.images, undefined, newItem.color || null,
                    newItem.tag_label ?? newItem.tagLabel ?? null,
                );
            } else {
                thoughtId = await insertThought(
                    newItem.title || t("common.untitled", "无题"), newItem.content,
                    dateStr,
                    newItem.images,
                    undefined,
                    undefined,
                    parentId,
                    newItem.color || null,
                    newItem.tag_label ?? newItem.tagLabel ?? null,
                );
            }

            // 同步@提及 → 关系图谱链接
            await syncMentionLinks(thoughtId, 'thought', newItem.content || '');
            loadThoughts();
            return thoughtId; // ← 必须返回，useBioEditor.liveIdRef 依赖此值更新
        } catch (e) {
            console.error('Save thought failed', e);
            Alert.alert(t("common.saveFailed", "保存失败"));
        }
    }, [loadThoughts, t]);

    // --- 删除 ---
    const handleDeleteFromDetail = useCallback(async (id) => {
        try {
            await deleteNode(id);
            loadThoughts();
        } catch (e) {
            console.error('Delete thought failed', e);
        }
    }, [loadThoughts]);

    const pushBioDetail = useCallback((params) => {
        const stackNavigation =
            typeof navigation.push === 'function' ? navigation : navigation.getParent?.();
        if (typeof stackNavigation?.push === 'function') {
            stackNavigation.push('BioDetail', params);
            return;
        }
        navigation.navigate('BioDetail', params);
    }, [navigation]);

    // --- 编辑（跳转 BioDetail） ---
    const startEditing = useCallback((diary) => {
        pushBioDetail({
            bioItem: diary,
            onSave: handleSaveFromDetail,
            onDelete: handleDeleteFromDetail,
        });
    }, [pushBioDetail, handleSaveFromDetail, handleDeleteFromDetail]);

    // --- 取消编辑 ---
    const cancelEditing = useCallback(() => {
        setIsAddModalVisible(false);
        setDiaryTitle('');
        setInputText('');
        setSelectedImages([]);
        setEditingDiaryId(null);
        setPendingMentionIds(new Set());
        currentLinkedNodes.current.clear();
    }, []);

    // --- 确认删除（带确认弹窗） ---
    const confirmDelete = useCallback((id) => {
        Alert.alert(t("thoughts.selection.deleteTitle", "确认删除"), t("thoughts.input.deleteMessage", "无法恢复"), [
            { text: t("common.cancel", "取消"), style: 'cancel' },
            {
                text: t("common.delete", "删除"),
                style: 'destructive',
                onPress: async () => {
                    await deleteDiary(id);
                    loadDiaries?.();
                    loadThoughts();
                },
            },
        ]);
    }, [loadDiaries, loadThoughts, t]);

    // --- 清空所有输入状态 ---
    const clearInput = useCallback(() => {
        setDiaryTitle('');
        setInputText('');
        setSelectedImages([]);
        setPendingMentionIds(new Set());
        currentLinkedNodes.current.clear();
        setIsAddModalVisible(false);
        setEditingDiaryId(null);
    }, []);

    return {
        // 输入状态
        inputText, setInputText,
        diaryTitle, setDiaryTitle,
        selectedImages, setSelectedImages,
        creationDate, setCreationDate,
        // 编辑状态
        editingDiaryId, setEditingDiaryId,
        editingItemType, setEditingItemType,
        expandedCardId, setExpandedCardId,
        isAddModalVisible, setIsAddModalVisible,
        pendingMentionIds, setPendingMentionIds,
        currentLinkedNodes,
        // Handlers
        handleInputChange, pickImage, removeImage,
        handleAction,
        handleSaveFromDetail, handleDeleteFromDetail,
        startEditing, cancelEditing, confirmDelete,
        clearInput,
    };
}

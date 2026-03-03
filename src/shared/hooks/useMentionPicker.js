/**
 * useMentionPicker — @提及选择器逻辑
 * 
 * 从 useThoughtInput 拆出的职责单一Hook。
 * 仅负责：categoryTree加载、分类展开/折叠、实体选择、确认@引用。
 * 
 * 依赖方：ScheduleScreen、ThoughtsScreen 中的@引用 Modal。
 */

import { useState, useEffect, useCallback } from 'react';
import { getCategoriesWithItems } from '@shared/database';

export default function useMentionPicker({ inputText, setInputText, setPendingMentionIds }) {
    const [isMentionModalVisible, setIsMentionModalVisible] = useState(false);
    const [categoryTree, setCategoryTree] = useState([]);
    const [selectedMentionIds, setSelectedMentionIds] = useState(new Set());
    const [expandedCategories, setExpandedCategories] = useState(new Set());

    // 加载分类树（仅在 Modal 打开时触发）
    const loadCategoryTree = useCallback(async () => {
        const tree = await getCategoriesWithItems();
        setCategoryTree(tree);
    }, []);

    useEffect(() => {
        if (isMentionModalVisible) {
            loadCategoryTree();
        }
    }, [isMentionModalVisible, loadCategoryTree]);

    // 展开/折叠分类
    const toggleCategory = useCallback((id) => {
        setExpandedCategories((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    // 选中/取消选中实体
    const toggleItemSelection = useCallback((item) => {
        setSelectedMentionIds((prev) => {
            const next = new Set(prev);
            if (next.has(item.id)) next.delete(item.id);
            else next.add(item.id);
            return next;
        });
    }, []);

    // 确认提及 — 将选中的实体名称追加到输入文本
    const confirmMentions = useCallback(() => {
        const findName = (id, nodes) => {
            for (const cat of nodes) {
                const foundItem = cat.items?.find((i) => i.id === id);
                if (foundItem) return foundItem.title;
                if (cat.children) {
                    const foundDeep = findName(id, cat.children);
                    if (foundDeep) return foundDeep;
                }
            }
            return null;
        };

        const namesToAppend = [];
        Array.from(selectedMentionIds).forEach((id) => {
            const name = findName(id, categoryTree);
            if (name) namesToAppend.push(name);
        });

        let newText = inputText;
        if (newText.trim().endsWith('@')) {
            newText = newText.substring(0, newText.lastIndexOf('@'));
        }

        const appendString = namesToAppend.map((name) => `@${name} `).join(' ');
        const prefix = newText.length > 0 && !newText.endsWith(' ') ? ' ' : '';
        setInputText(newText + prefix + appendString + ' ');

        setPendingMentionIds((prev) => {
            const next = new Set(prev);
            selectedMentionIds.forEach((id) => next.add(id));
            return next;
        });

        setIsMentionModalVisible(false);
        setSelectedMentionIds(new Set());
    }, [inputText, selectedMentionIds, categoryTree, setInputText, setPendingMentionIds]);

    return {
        isMentionModalVisible, setIsMentionModalVisible,
        categoryTree, loadCategoryTree,
        selectedMentionIds, setSelectedMentionIds,
        expandedCategories, setExpandedCategories,
        toggleCategory,
        toggleItemSelection,
        confirmMentions,
    };
}

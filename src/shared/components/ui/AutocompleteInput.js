/**
 * AutocompleteInput - 带有 @提及 功能的智能输入组件
 * 
 * 功能特性：
 * 1. @提及触发 - 输入 @ 后开始搜索建议
 * 2. 分类建议 - 按想法/实体/目标/项目/行动分类显示
 * 3. Smart Backspace - 删除 @链接 时整体删除
 * 4. 高亮渲染 - @链接 显示为蓝色
 * 5. 光标检测 - 光标在 @链接 内时触发跳转选项
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View, TextInput, Text, StyleSheet
} from 'react-native';
import { searchNodes, getOrCreateNode } from '../../database/database';

// ==================== 类型配置 ====================
// 定义各实体类型的图标、标签和颜色
const TYPE_CONFIG = {
    thought: { icon: 'bulb-outline', label: '想法', color: '#FF9500' },
    item: { icon: 'cube-outline', label: '实体', color: '#bdbdc1ff' },
    goal: { icon: 'flag-outline', label: '长期目标', color: '#FF3B30' },
    project: { icon: 'folder-outline', label: '项目', color: '#007AFF' },
    habit: { icon: 'flash-outline', label: '行动', color: '#34C759' },
    stage: { icon: 'git-branch-outline', label: '阶段', color: '#8E8E93' },
    category: { icon: 'albums-outline', label: '分类', color: '#AF52DE' },
};

// ==================== 默认空状态 ====================
const EMPTY_MENTION_STATE = {
    showSuggestions: false,
    query: '',
    suggestions: [],
    groupedSuggestions: {},
    activeLink: null,
};

// ==================== 主组件 ====================
const AutocompleteInput = ({
    value = '',                    // 当前文本值
    onChangeText,                  // 文本变化回调
    onLinkCreated,                 // 链接创建回调
    style,                         // 自定义样式
    placeholder,                   // 占位符文本
    placeholderTextColor,          // 占位符颜色
    autoFocus,                     // 自动聚焦
    onMentionStateChange,          // @提及状态变化回调
    onSelectionStateChange,        // 光标位置变化回调（给 MarkdownToolbar 用）
    methodsRef,                    // 暴露方法的 ref
    ignoreTitle,                   // 忽略的标题（避免链接自己）
    ...props
}) => {
    // ==================== 状态管理 ====================
    const [query, setQuery] = useState('');
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [selection, setSelection] = useState({ start: 0, end: 0 });
    const [activeLink, setActiveLink] = useState(null);

    // Ref 用于追踪最新值，避免闭包过期问题
    const callbackRef = useRef(onMentionStateChange);
    const selectionRef = useRef(selection);
    const valueRef = useRef(value);
    const skipNextCheckRef = useRef(false); // 用于跳过 Smart Backspace 后的检查

    // 更新 ref
    callbackRef.current = onMentionStateChange;
    selectionRef.current = selection;
    valueRef.current = value;

    // ==================== 工具函数 ====================

    /**
     * 通知父组件状态变化
     * 使用 try-catch 防止回调错误影响主流程
     */
    const notifyParent = useCallback((newState) => {
        try {
            if (callbackRef.current) {
                callbackRef.current(newState);
            }
        } catch (error) {
            console.warn('[AutocompleteInput] notifyParent error:', error);
        }
    }, []);

    /**
     * 在光标位置查找正在输入的 @mention
     * @param {string} text - 当前文本
     * @param {number} cursorPos - 光标位置
     * @returns {Object|null} - { query, atIndex } 或 null
     */
    const findMentionAtCursor = useCallback((text, cursorPos) => {
        // 边界检查
        if (!text || typeof text !== 'string' || cursorPos <= 0) return null;
        if (cursorPos > text.length) cursorPos = text.length;

        // 从光标位置向前查找 @
        const textBeforeCursor = text.substring(0, cursorPos);
        const atIndex = textBeforeCursor.lastIndexOf('@');

        if (atIndex === -1) return null;

        // 获取 @ 后到光标位置的内容
        const queryText = textBeforeCursor.substring(atIndex + 1);

        // 如果包含空格、换行或其他 @，说明不是正在输入的 mention
        if (queryText.includes(' ') || queryText.includes('\n') || queryText.includes('@')) {
            return null;
        }

        // 检查光标后面是否紧跟着非空格字符（说明在已完成的 @tag 中间编辑）
        const charAfterCursor = text[cursorPos];
        if (charAfterCursor && charAfterCursor !== ' ' && charAfterCursor !== '\n') {
            return null;
        }

        return { query: queryText, atIndex };
    }, []);

    /**
     * 计算分组建议
     * @param {Array} results - 搜索结果
     * @returns {Object} - 按类型分组的结果
     */
    const groupSuggestions = useCallback((results) => {
        const grouped = {};
        if (!Array.isArray(results)) return grouped;

        results.forEach(s => {
            if (!s) return;
            const key = s.type === 'plan' ? s.subtype : s.type;
            if (key) {
                if (!grouped[key]) grouped[key] = [];
                grouped[key].push(s);
            }
        });
        return grouped;
    }, []);

    // ==================== 核心处理函数 ====================

    /**
     * 处理文本变化
     * 1. Smart Backspace - 删除 @链接 时整体删除
     * 2. @提及检测 - 触发搜索建议
     */
    const handleTextChange = useCallback(async (text) => {
        try {
            const cursorPos = selectionRef.current.start;
            const currentValue = valueRef.current || '';

            // Smart Backspace Logic - 删除时整体删除 @链接
            if (currentValue.length > text.length) {
                const deletedIndex = cursorPos - 1;
                const matches = [...currentValue.matchAll(/@([^\s@]+)/g)];

                for (const m of matches) {
                    const start = m.index;
                    const end = start + m[0].length;
                    if (deletedIndex >= start && deletedIndex <= end) {
                        const prefix = currentValue.substring(0, start);
                        const suffix = currentValue.substring(end);
                        // 设置标志跳过下一次 checkActiveLink
                        skipNextCheckRef.current = true;
                        onChangeText?.(prefix + suffix);
                        setShowSuggestions(false);
                        setActiveLink(null);
                        notifyParent(EMPTY_MENTION_STATE);
                        return;
                    }
                }
            }

            // 更新文本
            onChangeText?.(text);

            // 计算新光标位置
            const newCursorPos = Math.max(0, cursorPos + (text.length - currentValue.length));

            // 检测 @mention
            const mention = findMentionAtCursor(text, newCursorPos);

            if (mention) {
                const searchText = mention.query;
                setQuery(searchText);
                setShowSuggestions(true);
                setActiveLink(null);

                // 搜索建议
                let results = [];
                if (searchText.length > 0) {
                    try {
                        results = await searchNodes(searchText);
                        // 过滤掉当前想法自身，避免自引用
                        if (ignoreTitle) {
                            results = results.filter(r => r.title !== ignoreTitle);
                        }
                    } catch (error) {
                        console.warn('[AutocompleteInput] searchNodes error:', error);
                        results = [];
                    }
                }
                setSuggestions(results);

                // 通知父组件
                notifyParent({
                    showSuggestions: true,
                    query: searchText,
                    suggestions: results,
                    groupedSuggestions: groupSuggestions(results),
                    activeLink: null,
                });
            } else {
                setShowSuggestions(false);
                setQuery('');
                notifyParent(EMPTY_MENTION_STATE);
            }
        } catch (error) {
            console.warn('[AutocompleteInput] handleTextChange error:', error);
        }
    }, [onChangeText, findMentionAtCursor, groupSuggestions, notifyParent]);

    /**
     * 选择建议中的实体
     * 将 @query 替换为 @实体标题
     */
    const handleSelectNode = useCallback((node) => {
        try {
            if (!node?.title) return;

            const cursorPos = selectionRef.current.start;
            const currentValue = valueRef.current || '';
            const mention = findMentionAtCursor(currentValue, cursorPos);

            if (mention) {
                const prefix = currentValue.substring(0, mention.atIndex);
                const suffix = currentValue.substring(cursorPos);
                const insertion = `@${node.title} `;
                const newText = prefix + insertion + suffix;
                onChangeText?.(newText);
                onLinkCreated?.(node);
            }

            setShowSuggestions(false);
            setQuery('');
            notifyParent(EMPTY_MENTION_STATE);
        } catch (error) {
            console.warn('[AutocompleteInput] handleSelectNode error:', error);
        }
    }, [findMentionAtCursor, onChangeText, onLinkCreated, notifyParent]);

    /**
     * 创建新想法并选择
     */
    const handleCreateNode = useCallback(async (queryText) => {
        try {
            const q = queryText || query;
            if (!q || q.trim() === '') return;

            const newNode = await getOrCreateNode(q.trim(), 'thought');
            if (newNode) {
                handleSelectNode(newNode);
            }
        } catch (error) {
            console.warn('[AutocompleteInput] handleCreateNode error:', error);
        }
    }, [query, handleSelectNode]);

    /**
     * 检测光标是否在已有 @链接 内
     * 使用 activeLinkRef 避免闭包问题
     */
    const activeLinkRef = useRef(activeLink);
    activeLinkRef.current = activeLink;

    const checkActiveLink = useCallback((sel, currentText) => {
        try {
            const cursor = sel.start;
            // 使用传入的 currentText 或 fallback 到 valueRef
            const textToCheck = currentText !== undefined ? currentText : valueRef.current;
            const currentActiveLink = activeLinkRef.current;

            // 如果文本为空，清除 activeLink
            if (!textToCheck) {
                if (currentActiveLink !== null) {
                    setActiveLink(null);
                    notifyParent(EMPTY_MENTION_STATE);
                }
                return;
            }

            // 如果正在输入新的 @，不处理已有链接
            const mention = findMentionAtCursor(textToCheck, cursor);
            if (mention) {
                if (currentActiveLink !== null) {
                    setActiveLink(null);
                    notifyParent(EMPTY_MENTION_STATE);
                }
                return;
            }

            // 检查是否在已有 @链接 内
            const matches = [...textToCheck.matchAll(/@([^\s@]+)/g)];
            const active = matches.find(m => {
                const start = m.index;
                const end = start + m[0].length;
                return cursor >= start && cursor <= end;
            });

            if (active) {
                const title = active[1];
                // 忽略自己
                if (ignoreTitle && title === ignoreTitle) {
                    if (currentActiveLink !== null) {
                        setActiveLink(null);
                        notifyParent(EMPTY_MENTION_STATE);
                    }
                } else if (currentActiveLink !== title) {
                    setActiveLink(title);
                    notifyParent({
                        showSuggestions: false,
                        query: '',
                        suggestions: [],
                        groupedSuggestions: {},
                        activeLink: title,
                    });
                }
            } else {
                // 光标不在任何 @链接 内，清除 activeLink
                if (currentActiveLink !== null) {
                    setActiveLink(null);
                    notifyParent(EMPTY_MENTION_STATE);
                }
            }
        } catch (error) {
            console.warn('[AutocompleteInput] checkActiveLink error:', error);
        }
    }, [ignoreTitle, findMentionAtCursor, notifyParent]);

    // 输入框 ref — 用于 MarkdownToolbar 触发聚焦
    const inputRef = useRef(null);

    // ==================== 暴露方法给父组件 ====================
    useEffect(() => {
        if (methodsRef) {
            methodsRef.current = {
                selectNode: handleSelectNode,
                createNode: handleCreateNode,
                // 供 MarkdownToolbar 更新光标位置
                setSelection: (sel) => {
                    setSelection(sel);
                    selectionRef.current = sel;
                },
                // 供 MarkdownToolbar 触发聚焦
                focus: () => inputRef.current?.focus(),
            };
        }
    }, [handleSelectNode, handleCreateNode]);

    // ==================== 渲染 ====================

    /**
     * 渲染高亮文本层
     * @链接 显示为蓝色背景
     */
    const renderHighlights = () => {
        if (!value) return null;

        try {
            const parts = value.split(/(@[^\s@]+)/g);
            return (
                <Text style={[style, { color: 'transparent', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }]}>
                    {parts.map((part, index) => {
                        if (part.startsWith('@')) {
                            return (
                                <Text key={index} style={styles.highlightedMention}>
                                    {part}
                                </Text>
                            );
                        }
                        return <Text key={index} style={styles.normalText}>{part}</Text>;
                    })}
                </Text>
            );
        } catch (error) {
            console.warn('[AutocompleteInput] renderHighlights error:', error);
            return null;
        }
    };

    return (
        <View style={styles.container}>
            {/* 高亮层 - 不可交互 */}
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.highlightLayer]}>
                {renderHighlights()}
            </View>

            {/* 输入层 - 透明文字 */}
            <TextInput
                ref={inputRef}
                style={[style, styles.inputLayer]}
                value={value}
                onChangeText={handleTextChange}
                onSelectionChange={(e) => {
                    const newSel = e.nativeEvent.selection;
                    setSelection(newSel);
                    selectionRef.current = newSel;
                    // 如果设置了跳过标志，则不调用 checkActiveLink
                    if (skipNextCheckRef.current) {
                        skipNextCheckRef.current = false;
                    } else {
                        // 使用 value prop 而不是 valueRef，因为 value 是最新的
                        checkActiveLink(newSel, value);
                    }
                    // 通知父组件光标位置（给 MarkdownToolbar 用）
                    onSelectionStateChange?.(newSel);
                    props.onSelectionChange?.(e);
                }}
                placeholder={placeholder}
                placeholderTextColor={placeholderTextColor}
                autoFocus={autoFocus}
                {...props}
            />
        </View>
    );
};

// ==================== 样式 ====================
const styles = StyleSheet.create({
    container: {
        flex: 1,
        position: 'relative',
    },
    highlightLayer: {
        zIndex: 0,
    },
    inputLayer: {
        color: 'transparent',
        zIndex: 1,
        backgroundColor: 'transparent',
    },
    highlightedMention: {
        color: '#007AFF',
        fontWeight: '600',
        backgroundColor: '#E8F4FD',
    },
    normalText: {
        color: '#333',
    },
});

export { TYPE_CONFIG };
export default AutocompleteInput;

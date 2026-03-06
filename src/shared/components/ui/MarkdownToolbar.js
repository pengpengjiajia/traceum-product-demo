/**
 * MarkdownToolbar - Markdown 格式化快捷工具栏
 * 
 * 功能：
 * 1. 撤销 / 重做按钮（最左边）
 * 2. 标题 / 加粗 / 斜体 / 删除线
 * 3. 无序列表 / 有序列表 / 任务列表
 * 4. 代码 / @提及 / 分割线
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// 格式化按钮配置
// type: 'wrap' = 包裹选中文本, 'prefix' = 在行首插入, 'insert' = 在光标处插入
const FORMAT_ITEMS = [
    { id: 'heading', label: 'H', icon: null, type: 'prefix', syntax: '## ', color: '#333', fontWeight: '800' },
    { id: 'bold', label: 'B', icon: null, type: 'wrap', syntax: '**', color: '#333', fontWeight: '800' },
    { id: 'italic', label: 'I', icon: null, type: 'wrap', syntax: '*', color: '#333', fontStyle: 'italic' },
    { id: 'strikethrough', label: 'S', icon: null, type: 'wrap', syntax: '~~', color: '#888', textDecorationLine: 'line-through' },
    { id: 'unorderedList', label: null, icon: 'list-outline', type: 'prefix', syntax: '- ', color: '#555' },
    { id: 'orderedList', label: '1.', icon: null, type: 'prefix', syntax: '1. ', color: '#555' },
    { id: 'taskList', label: null, icon: 'checkbox-outline', type: 'prefix', syntax: '- [ ] ', color: '#555' },
    { id: 'code', label: null, icon: 'code-slash-outline', type: 'wrap', syntax: '`', color: '#555' },
    { id: 'mention', label: '@', icon: null, type: 'insert', syntax: '@', color: '#007AFF', fontWeight: '700' },
    { id: 'divider', label: null, icon: 'remove-outline', type: 'insert', syntax: '\n---\n', color: '#999' },
];

/**
 * MarkdownToolbar 组件
 * 
 * @param {string} value - 当前文本内容
 * @param {object} selection - 当前光标位置 { start, end }
 * @param {function} onChangeText - 文本变化回调
 * @param {function} onSelectionUpdate - 更新光标位置的回调
 * @param {function} onUndo - 撤销回调
 * @param {function} onRedo - 重做回调
 * @param {boolean} canUndo - 是否可以撤销
 * @param {boolean} canRedo - 是否可以重做
 */
const MarkdownToolbar = ({
    value = '', selection = { start: 0, end: 0 },
    onChangeText, onSelectionUpdate,
    onUndo, onRedo, canUndo = false, canRedo = false,
}) => {

    /**
     * 核心函数：在光标位置插入 Markdown 语法
     * 
     * Obsidian 风格块级格式化：
     * - wrap 类型（加粗/斜体/删除线/代码）：无选中时只包裹光标所在的「块」（段落）
     * - prefix 类型（标题/列表）：只在当前行首插入
     * - "块" 定义：两个 \n 之间的连续文本（即段落）
     */
    const handleFormat = (item) => {
        const { type, syntax } = item;
        const text = value || '';
        const start = selection.start || 0;
        const end = selection.end || start;

        let newText = '';
        let newCursorPos = start;

        if (type === 'wrap') {
            if (start !== end) {
                // 有选中文本 -> 包裹选中部分
                const selectedText = text.substring(start, end);
                const before = text.substring(0, start);
                const after = text.substring(end);
                newText = before + syntax + selectedText + syntax + after;
                newCursorPos = start + syntax.length + selectedText.length + syntax.length;
            } else {
                // 无选中 -> 找到光标所在的"块"（段落），只格式化该块
                // 块 = 两个 \n 之间的文本
                const blockStart = text.lastIndexOf('\n', start - 1) + 1;
                let blockEnd = text.indexOf('\n', start);
                if (blockEnd === -1) blockEnd = text.length;

                const blockText = text.substring(blockStart, blockEnd);

                if (blockText.length > 0) {
                    // 块有内容 → 包裹该块
                    // 先检查该块是否已有该语法（toggle 效果）
                    if (blockText.startsWith(syntax) && blockText.endsWith(syntax) && blockText.length > syntax.length * 2) {
                        // 已有语法 → 移除（toggle off）
                        const unwrapped = blockText.slice(syntax.length, -syntax.length);
                        newText = text.substring(0, blockStart) + unwrapped + text.substring(blockEnd);
                        newCursorPos = Math.min(start, blockStart + unwrapped.length);
                    } else {
                        // 无语法 → 添加（toggle on）
                        newText = text.substring(0, blockStart) + syntax + blockText + syntax + text.substring(blockEnd);
                        newCursorPos = start + syntax.length;
                    }
                } else {
                    // 空块 → 插入空标记，光标在中间
                    newText = text.substring(0, blockStart) + syntax + syntax + text.substring(blockEnd);
                    newCursorPos = blockStart + syntax.length;
                }
            }
        } else if (type === 'prefix') {
            // 前缀模式：在当前行首插入/移除语法（toggle）
            const lineStart = text.lastIndexOf('\n', start - 1) + 1;
            const lineContent = text.substring(lineStart);
            const lineEnd = lineContent.indexOf('\n');
            const currentLine = lineEnd === -1 ? lineContent : lineContent.substring(0, lineEnd);

            if (currentLine.startsWith(syntax)) {
                // 已有前缀 → 移除（toggle off）
                const before = text.substring(0, lineStart);
                const after = text.substring(lineStart + syntax.length);
                newText = before + after;
                newCursorPos = Math.max(lineStart, start - syntax.length);
            } else {
                // 无前缀 → 添加
                const before = text.substring(0, lineStart);
                const after = text.substring(lineStart);
                newText = before + syntax + after;
                newCursorPos = start + syntax.length;
            }
        } else if (type === 'insert') {
            // 插入模式：在光标位置直接插入
            const before = text.substring(0, start);
            const after = text.substring(start);
            newText = before + syntax + after;
            newCursorPos = start + syntax.length;
        }

        onChangeText?.(newText);
        if (onSelectionUpdate) {
            setTimeout(() => {
                onSelectionUpdate({ start: newCursorPos, end: newCursorPos });
            }, 50);
        }
    };

    return (
        <View style={styles.container}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="always"
            >
                {/* ===== 撤销 / 重做 按钮 ===== */}
                <TouchableOpacity
                    style={[styles.button, !canUndo && styles.buttonDisabled]}
                    onPress={onUndo}
                    disabled={!canUndo}
                    activeOpacity={0.6}
                >
                    <Ionicons name="arrow-undo" size={18} color={canUndo ? '#333' : '#CCC'} />
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.button, !canRedo && styles.buttonDisabled]}
                    onPress={onRedo}
                    disabled={!canRedo}
                    activeOpacity={0.6}
                >
                    <Ionicons name="arrow-redo" size={18} color={canRedo ? '#333' : '#CCC'} />
                </TouchableOpacity>

                {/* 分隔线 */}
                <View style={styles.separator} />

                {/* ===== 格式化按钮 ===== */}
                {FORMAT_ITEMS.map((item) => (
                    <TouchableOpacity
                        key={item.id}
                        style={styles.button}
                        onPress={() => handleFormat(item)}
                        activeOpacity={0.6}
                    >
                        {item.icon ? (
                            <Ionicons name={item.icon} size={20} color={item.color} />
                        ) : (
                            <Text style={[
                                styles.buttonText,
                                { color: item.color },
                                item.fontWeight && { fontWeight: item.fontWeight },
                                item.fontStyle && { fontStyle: item.fontStyle },
                                item.textDecorationLine && { textDecorationLine: item.textDecorationLine },
                            ]}>
                                {item.label}
                            </Text>
                        )}
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#F2F2F7',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: '#D1D1D6',
        paddingVertical: 6,
    },
    scrollContent: {
        paddingHorizontal: 6,
        alignItems: 'center',
    },
    button: {
        width: 36,
        height: 36,
        borderRadius: 8,
        backgroundColor: '#FFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 2,
        elevation: 1,
    },
    buttonDisabled: {
        backgroundColor: '#F5F5F5',
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    separator: {
        width: 1,
        height: 24,
        backgroundColor: '#D1D1D6',
        marginHorizontal: 6,
    },
});

export default MarkdownToolbar;

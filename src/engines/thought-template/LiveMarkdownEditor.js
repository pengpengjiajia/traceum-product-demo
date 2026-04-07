/**
 * LiveMarkdownEditor — Obsidian 风格 Live Preview 编辑器
 *
 * 核心能力：
 * 1. 实时渲染 Markdown 格式（标题、粗体、斜体、删除线、@提及）
 *    → 利用 TextInput 的 styled children 机制，文字按 Markdown 语义着色/缩放
 * 2. 内联图片 Live Preview
 *    → 将 ![alt](uri) 渲染为真实 Image 组件
 * 3. 退化安全
 *    → 无图片时仍使用单个 AutocompleteInput（保留 @提及能力）
 */

import React, { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, Alert } from 'react-native';
import { Image } from 'expo-image';
import AutocompleteInput from './AutocompleteInput';
import Bounceable from '@shared/components/ui/Bounceable';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IMAGE_WIDTH = SCREEN_WIDTH - 40;
const IMAGE_HEIGHT = 200;

const IMG_REGEX = /!\[([^\]]*)\]\(([^)]+)\)/g;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Markdown → 带样式 Text 组件
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * 解析单行内联样式（**粗体**、*斜体*、~~删除线~~、@提及）
 */
function parseInline(line, lineKey) {
    const elements = [];
    // 合并匹配：**bold**, *italic*, ~~strikethrough~~, @mention
    const inlineRegex = /(\*\*(.+?)\*\*)|(\*(.+?)\*)|(\~\~(.+?)\~\~)|(@([^\s@]+))/g;
    let last = 0;
    let match;
    let idx = 0;

    while ((match = inlineRegex.exec(line)) !== null) {
        // 匹配前的普通文字
        if (match.index > last) {
            elements.push(line.slice(last, match.index));
        }

        if (match[1]) {
            // **bold**
            elements.push(
                <Text key={`${lineKey}_b${idx}`} style={md.bold}>{match[1]}</Text>
            );
        } else if (match[3]) {
            // *italic*
            elements.push(
                <Text key={`${lineKey}_i${idx}`} style={md.italic}>{match[3]}</Text>
            );
        } else if (match[5]) {
            // ~~strikethrough~~
            elements.push(
                <Text key={`${lineKey}_s${idx}`} style={md.strikethrough}>{match[5]}</Text>
            );
        } else if (match[7]) {
            // @mention
            elements.push(
                <Text key={`${lineKey}_m${idx}`} style={md.mention}>{match[7]}</Text>
            );
        }

        last = match.index + match[0].length;
        idx++;
    }

    // 剩余文字
    if (last < line.length) {
        elements.push(line.slice(last));
    }

    return elements.length > 0 ? elements : [line];
}

/**
 * 将整段 content 解析为 styled <Text> children
 * 供 TextInput 渲染（Obsidian 风格 live preview）
 */
function markdownToStyledChildren(content) {
    if (!content) return null;

    const lines = content.split('\n');
    const result = [];

    lines.forEach((line, i) => {
        const isLast = i === lines.length - 1;
        const suffix = isLast ? '' : '\n';
        const key = `L${i}`;

        // ── 标题检测 ──
        if (line.startsWith('### ')) {
            result.push(
                <Text key={key} style={md.h3}>{parseInline(line, key)}{suffix}</Text>
            );
        } else if (line.startsWith('## ')) {
            result.push(
                <Text key={key} style={md.h2}>{parseInline(line, key)}{suffix}</Text>
            );
        } else if (line.startsWith('# ')) {
            result.push(
                <Text key={key} style={md.h1}>{parseInline(line, key)}{suffix}</Text>
            );
        } else if (line.startsWith('> ')) {
            // 引用
            result.push(
                <Text key={key} style={md.blockquote}>{parseInline(line, key)}{suffix}</Text>
            );
        } else if (/^[-*] /.test(line)) {
            // 无序列表
            result.push(
                <Text key={key} style={md.listItem}>{parseInline(line, key)}{suffix}</Text>
            );
        } else if (/^\d+\. /.test(line)) {
            // 有序列表
            result.push(
                <Text key={key} style={md.listItem}>{parseInline(line, key)}{suffix}</Text>
            );
        } else {
            // 普通段落 — 仍解析内联样式
            result.push(
                <Text key={key} style={md.paragraph}>{parseInline(line, key)}{suffix}</Text>
            );
        }
    });

    return result;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 图片分割 helpers
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function splitContent(content) {
    if (!content) return [{ type: 'text', value: '', globalStart: 0, globalEnd: 0 }];

    const segments = [];
    let lastIndex = 0;
    const regex = new RegExp(IMG_REGEX.source, 'g');
    let match;

    while ((match = regex.exec(content)) !== null) {
        if (match.index > lastIndex) {
            segments.push({
                type: 'text',
                value: content.slice(lastIndex, match.index),
                globalStart: lastIndex,
                globalEnd: match.index,
            });
        }
        segments.push({
            type: 'image',
            uri: match[2],
            alt: match[1],
            raw: match[0],
            globalStart: match.index,
            globalEnd: match.index + match[0].length,
        });
        lastIndex = match.index + match[0].length;
    }

    segments.push({
        type: 'text',
        value: content.slice(lastIndex),
        globalStart: lastIndex,
        globalEnd: content.length,
    });

    return segments;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 主组件
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const LiveMarkdownEditor = ({
    value = '',
    onChangeText,
    onMentionStateChange,
    onSelectionStateChange,
    methodsRef: externalMethodsRef,
    onPreviewImage,
    style,
    placeholder,
    placeholderTextColor,
    autoFocus,
    ...props
}) => {
    // ★ 所有 hooks 在最顶层无条件调用 ★
    const hasInlineImages = useMemo(() => /!\[([^\]]*)\]\(([^)]+)\)/.test(value), [value]);
    const segments = useMemo(() => hasInlineImages ? splitContent(value) : [], [value, hasInlineImages]);
    const [focusedIdx, setFocusedIdx] = useState(0);
    const segMethodsRefs = useRef({});

    // ── styled children（Obsidian 风格实时渲染）──
    const styledContent = useMemo(() => markdownToStyledChildren(value), [value]);

    const handleSegmentChange = useCallback((segIdx, newText) => {
        const seg = segments[segIdx];
        if (!seg || seg.type !== 'text') return;
        const before = value.substring(0, seg.globalStart);
        const after = value.substring(seg.globalEnd);
        onChangeText?.(before + newText + after);
    }, [segments, value, onChangeText]);

    const handleDeleteImage = useCallback((segIdx) => {
        const seg = segments[segIdx];
        if (!seg || seg.type !== 'image') return;
        Alert.alert('删除图片', '确定从文中删除这张图片？', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除', style: 'destructive', onPress: () => {
                    const before = value.substring(0, seg.globalStart);
                    const after = value.substring(seg.globalEnd);
                    const cleaned = (before + after).replace(/\n{3,}/g, '\n\n');
                    onChangeText?.(cleaned);
                },
            },
        ]);
    }, [segments, value, onChangeText]);

    const handleSegSelChange = useCallback((segIdx, localSel) => {
        const seg = segments[segIdx];
        if (!seg) return;
        const gStart = seg.globalStart + localSel.start;
        const gEnd = seg.globalStart + localSel.end;
        onSelectionStateChange?.({ start: gStart, end: gEnd });
    }, [segments, onSelectionStateChange]);

    useEffect(() => {
        if (!externalMethodsRef) return;
        externalMethodsRef.current = {
            selectNode: (node) => segMethodsRefs.current[focusedIdx]?.selectNode?.(node),
            createNode: (q) => segMethodsRefs.current[focusedIdx]?.createNode?.(q),
            setSelection: (sel) => {
                for (let i = 0; i < segments.length; i++) {
                    const seg = segments[i];
                    if (seg.type === 'text' && sel.start >= seg.globalStart && sel.start <= seg.globalEnd) {
                        const localStart = sel.start - seg.globalStart;
                        const localEnd = Math.min(sel.end - seg.globalStart, seg.value.length);
                        segMethodsRefs.current[i]?.setSelection?.({ start: localStart, end: localEnd });
                        break;
                    }
                }
            },
            focus: () => segMethodsRefs.current[focusedIdx]?.focus?.(),
        };
    }, [externalMethodsRef, focusedIdx, segments]);

    const getMethodsRef = useCallback((idx) => {
        if (!segMethodsRefs.current[idx]) {
            segMethodsRefs.current[idx] = {};
        }
        return { current: segMethodsRefs.current[idx] };
    }, []);

    // ── 无图片 → 单个 AutocompleteInput + styled children ──
    if (!hasInlineImages) {
        return (
            <AutocompleteInput
                style={style}
                multiline
                placeholder={placeholder}
                placeholderTextColor={placeholderTextColor}
                value={value}
                onChangeText={onChangeText}
                textAlignVertical="top"
                onMentionStateChange={onMentionStateChange}
                onSelectionStateChange={onSelectionStateChange}
                methodsRef={externalMethodsRef}
                scrollEnabled={false}
                autoFocus={autoFocus}
                styledChildren={styledContent}
                {...props}
            />
        );
    }

    // ── 有图片 → 拆分渲染（图片 + styled text segments）──
    const firstTextIdx = segments.findIndex(s => s.type === 'text');

    return (
        <View style={[s.container, style]}>
            {segments.map((seg, idx) => {
                if (seg.type === 'image') {
                    return (
                        <Bounceable
                            key={`img_${idx}`}
                            onPress={() => onPreviewImage?.(seg.uri)}
                            onLongPress={() => handleDeleteImage(idx)}
                           
                            style={s.imageWrap}
                        >
                            <Image
                                source={seg.uri}
                                style={s.image}
                                contentFit="cover"
                            />
                        </Bounceable>
                    );
                }

                const isFirst = idx === firstTextIdx;
                const mRef = getMethodsRef(idx);
                const segStyled = markdownToStyledChildren(seg.value);

                return (
                    <AutocompleteInput
                        key={`text_${idx}`}
                        style={s.textInput}
                        value={seg.value}
                        onChangeText={(newText) => handleSegmentChange(idx, newText)}
                        onMentionStateChange={onMentionStateChange}
                        onSelectionStateChange={(localSel) => handleSegSelChange(idx, localSel)}
                        methodsRef={mRef}
                        placeholder={isFirst ? placeholder : undefined}
                        placeholderTextColor={placeholderTextColor}
                        autoFocus={isFirst && autoFocus}
                        multiline
                        scrollEnabled={false}
                        textAlignVertical="top"
                        onFocus={() => setFocusedIdx(idx)}
                        styledChildren={segStyled}
                    />
                );
            })}
        </View>
    );
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 样式
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 铁律：styledChildren 所有行类型必须使用相同的 fontSize + lineHeight
// native TextInput 按这两个值布局光标；若 styledChildren 行高不一致
// 会产生 Y 轴累积偏移，导致光标与视觉文字错位（"当前行看不到" bug）
// 视觉区分仅允许：fontWeight / color / fontStyle / letterSpacing
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const BASE_FONT_SIZE = 17;
const BASE_LINE_HEIGHT = 24;

const md = StyleSheet.create({
    h1: {
        fontSize: BASE_FONT_SIZE,
        lineHeight: BASE_LINE_HEIGHT,
        fontWeight: '800',
        color: '#1C1C1E',
        letterSpacing: -0.3,
    },
    h2: {
        fontSize: BASE_FONT_SIZE,
        lineHeight: BASE_LINE_HEIGHT,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.2,
    },
    h3: {
        fontSize: BASE_FONT_SIZE,
        lineHeight: BASE_LINE_HEIGHT,
        fontWeight: '600',
        color: '#1C1C1E',
    },
    paragraph: {
        fontSize: BASE_FONT_SIZE,
        lineHeight: BASE_LINE_HEIGHT,
        color: '#1C1C1E',
    },
    bold: {
        fontWeight: '700',
        color: '#1C1C1E',
    },
    italic: {
        fontStyle: 'italic',
    },
    strikethrough: {
        textDecorationLine: 'line-through',
        color: '#999',
    },
    mention: {
        color: '#007AFF',
        fontWeight: '500',
    },
    blockquote: {
        fontSize: BASE_FONT_SIZE,
        lineHeight: BASE_LINE_HEIGHT,
        color: '#8E8E93',
        fontStyle: 'italic',
    },
    listItem: {
        fontSize: BASE_FONT_SIZE,
        lineHeight: BASE_LINE_HEIGHT,
        color: '#1C1C1E',
    },
});

const s = StyleSheet.create({
    container: {},
    textInput: {
        fontSize: 17,
        lineHeight: 24,
        color: '#1C1C1E',
        minHeight: 20,
    },
    imageWrap: {
        marginVertical: 6,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#F4F5F9',
        alignSelf: 'center',
    },
    image: {
        width: IMAGE_WIDTH,
        height: IMAGE_HEIGHT,
        borderRadius: 20,
    },
});

export default LiveMarkdownEditor;

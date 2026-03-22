/**
 * MarkdownToolbar - Markdown 格式化快捷工具栏
 * 
 * 分组设计：
 * [撤销|重做] | [H B I S] | [• 1. ☐] | [❝ </> @ ─ 🎙]
 * 
 * H 按钮：点击插入 ##，长按弹出 H1/H2/H3 选择
 * 🎙 按钮：语音转文字 — 实时识别并插入光标处
 */
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';

// 安全导入 expo-speech-recognition（原生模块未构建时不会崩溃）
let ExpoSpeechRecognitionModule = null;
let useSpeechRecognitionEvent = () => { }; // no-op fallback
try {
    const mod = require('expo-speech-recognition');
    ExpoSpeechRecognitionModule = mod.ExpoSpeechRecognitionModule;
    useSpeechRecognitionEvent = mod.useSpeechRecognitionEvent;
} catch (e) {
    // 原生模块未构建，STT 功能降级
}

// ── 标题级别配置 ──
const HEADING_LEVELS = [
    { id: 'h1', label: 'H1', sublabel: '大标题', syntax: '# ', size: 20, weight: '900' },
    { id: 'h2', label: 'H2', sublabel: '中标题', syntax: '## ', size: 17, weight: '800' },
    { id: 'h3', label: 'H3', sublabel: '小标题', syntax: '### ', size: 15, weight: '700' },
];

// ── 格式化按钮分组 ──
const GROUPS = [
    {
        id: 'inline',
        items: [
            { id: 'bold', label: 'B', type: 'wrap', syntax: '**', color: '#1C1C1E', fontWeight: '900', fontSize: 15 },
            { id: 'italic', label: 'I', type: 'wrap', syntax: '*', color: '#48484A', fontWeight: '600', fontStyle: 'italic', fontSize: 15 },
            { id: 'strikethrough', label: 'S', type: 'wrap', syntax: '~~', color: '#8E8E93', fontWeight: '600', textDecorationLine: 'line-through', fontSize: 14 },
        ],
    },
    {
        id: 'lists',
        items: [
            { id: 'unorderedList', icon: 'list-outline', type: 'prefix', syntax: '- ', color: '#636366' },
            { id: 'orderedList', label: '1.', type: 'prefix', syntax: '1. ', color: '#636366', fontWeight: '700', fontSize: 13 },
            { id: 'taskList', icon: 'checkbox-outline', type: 'prefix', syntax: '- [ ] ', color: '#636366' },
        ],
    },
    {
        id: 'extras',
        items: [
            { id: 'blockquote', icon: 'chatbox-outline', type: 'prefix', syntax: '> ', color: '#8E8E93' },
            { id: 'code', icon: 'code-slash-outline', type: 'wrap', syntax: '`', color: '#AF52DE' },
            { id: 'mention', label: '@', type: 'insert', syntax: '@', color: '#007AFF', fontWeight: '800', fontSize: 16 },
            { id: 'divider', icon: 'remove-outline', type: 'insert', syntax: '\n---\n', color: '#8E8E93' },
        ],
    },
];

const MarkdownToolbar = ({
    value = '', selection = { start: 0, end: 0 },
    onChangeText, onSelectionUpdate,
    onUndo, onRedo, canUndo = false, canRedo = false,
    onPickImage,
}) => {
    const [showHeadingPicker, setShowHeadingPicker] = useState(false);
    const headingBtnRef = useRef(null);

    // ── 语音转文字 state ──
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [interimText, setInterimText] = useState('');
    const pulseAnim = useRef(new Animated.Value(1)).current;
    // 记录开始录音时的光标位置和文本
    const sttSnapshot = useRef({ text: '', cursorPos: 0 });

    // ── 语音识别事件 ──
    useSpeechRecognitionEvent('start', () => {
        setIsListening(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    });

    useSpeechRecognitionEvent('end', () => {
        setIsListening(false);
    });

    useSpeechRecognitionEvent('result', (event) => {
        const text = event.results[0]?.transcript || '';
        if (event.isFinal) {
            setTranscript(prev => prev + text);
            setInterimText('');
        } else {
            setInterimText(text);
        }
    });

    useSpeechRecognitionEvent('error', (event) => {
        console.warn('Speech recognition error:', event.error, event.message);
        setIsListening(false);
        setInterimText('');
    });

    // ── 脉冲动画 ──
    useEffect(() => {
        if (isListening) {
            const anim = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.3, duration: 600, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
                ]),
            );
            anim.start();
            return () => anim.stop();
        } else {
            pulseAnim.setValue(1);
        }
    }, [isListening, pulseAnim]);

    // ── 开始语音识别 ──
    const handleStartListening = useCallback(async () => {
        if (!ExpoSpeechRecognitionModule) {
            Alert.alert('需要重新构建', '语音转文字功能需要运行 npx expo run:ios 重新构建原生应用后才能使用。');
            return;
        }
        const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (!result.granted) {
            console.warn('Speech recognition permissions not granted');
            return;
        }
        // 保存当前文本和光标位置快照
        sttSnapshot.current = {
            text: value || '',
            cursorPos: selection.start || 0,
        };
        setTranscript('');
        setInterimText('');

        ExpoSpeechRecognitionModule.start({
            lang: 'zh-CN',
            interimResults: true,
            continuous: true,
            addsPunctuation: true,
            iosTaskHint: 'dictation',
        });
    }, [value, selection]);

    // ── 停止并确认插入 ──
    const handleConfirmStt = useCallback(() => {
        ExpoSpeechRecognitionModule.stop();
        const finalText = transcript + interimText;
        if (finalText.trim()) {
            const { text, cursorPos } = sttSnapshot.current;
            const before = text.substring(0, cursorPos);
            const after = text.substring(cursorPos);
            const newText = before + finalText + after;
            const newCursorPos = cursorPos + finalText.length;
            onChangeText?.(newText);
            if (onSelectionUpdate) {
                setTimeout(() => onSelectionUpdate({ start: newCursorPos, end: newCursorPos }), 50);
            }
        }
        setTranscript('');
        setInterimText('');
        setIsListening(false);
    }, [transcript, interimText, onChangeText, onSelectionUpdate]);

    // ── 取消语音识别 ──
    const handleCancelStt = useCallback(() => {
        ExpoSpeechRecognitionModule.abort();
        setTranscript('');
        setInterimText('');
        setIsListening(false);
    }, []);

    // ── 核心格式化逻辑 ──
    const applyFormat = useCallback((type, syntax) => {
        const text = value || '';
        const start = selection.start || 0;
        const end = selection.end || start;
        let newText = '';
        let newCursorPos = start;

        if (type === 'wrap') {
            if (start !== end) {
                // 有选区：用 syntax 包裹选中文字
                const selectedText = text.substring(start, end);
                const before = text.substring(0, start);
                const after = text.substring(end);
                newText = before + syntax + selectedText + syntax + after;
                newCursorPos = start + syntax.length + selectedText.length + syntax.length;
            } else {
                // 无选区：在光标处插入 syntax|syntax，光标置于中间
                const before = text.substring(0, start);
                const after = text.substring(start);
                newText = before + syntax + syntax + after;
                newCursorPos = start + syntax.length; // 光标在两个 syntax 中间
            }
        } else if (type === 'prefix') {
            const lineStart = text.lastIndexOf('\n', start - 1) + 1;
            const lineContent = text.substring(lineStart);
            const lineEnd = lineContent.indexOf('\n');
            const currentLine = lineEnd === -1 ? lineContent : lineContent.substring(0, lineEnd);

            if (currentLine.startsWith(syntax)) {
                const before = text.substring(0, lineStart);
                const after = text.substring(lineStart + syntax.length);
                newText = before + after;
                newCursorPos = Math.max(lineStart, start - syntax.length);
            } else {
                // 如果是标题语法 → 替换已有标题前缀
                if (syntax.startsWith('#')) {
                    const headingMatch = currentLine.match(/^#{1,3}\s/);
                    if (headingMatch) {
                        const before = text.substring(0, lineStart);
                        const after = text.substring(lineStart + headingMatch[0].length);
                        newText = before + syntax + after;
                        newCursorPos = lineStart + syntax.length + Math.max(0, start - lineStart - headingMatch[0].length);
                    } else {
                        newText = text.substring(0, lineStart) + syntax + text.substring(lineStart);
                        newCursorPos = start + syntax.length;
                    }
                } else {
                    newText = text.substring(0, lineStart) + syntax + text.substring(lineStart);
                    newCursorPos = start + syntax.length;
                }
            }
        } else if (type === 'insert') {
            newText = text.substring(0, start) + syntax + text.substring(start);
            newCursorPos = start + syntax.length;
        }

        onChangeText?.(newText);
        if (onSelectionUpdate) {
            setTimeout(() => onSelectionUpdate({ start: newCursorPos, end: newCursorPos }), 50);
        }
    }, [value, selection, onChangeText, onSelectionUpdate]);

    const handleFormat = useCallback((item) => {
        applyFormat(item.type, item.syntax);
    }, [applyFormat]);

    // ── 标题按钮：点击 = ## ，长按 = 弹出选择 ──
    const handleHeadingPress = useCallback(() => {
        applyFormat('prefix', '## ');
    }, [applyFormat]);

    const handleHeadingLongPress = useCallback(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setShowHeadingPicker(true);
    }, []);

    const handleSelectHeading = useCallback((level) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setShowHeadingPicker(false);
        applyFormat('prefix', level.syntax);
    }, [applyFormat]);

    // ── 渲染按钮 ──
    const renderButton = (item) => (
        <TouchableOpacity
            key={item.id}
            style={s.btn}
            onPress={() => handleFormat(item)}
            activeOpacity={0.5}
        >
            {item.icon ? (
                <Ionicons name={item.icon} size={18} color={item.color} />
            ) : (
                <Text style={[
                    s.btnText,
                    { color: item.color },
                    item.fontWeight && { fontWeight: item.fontWeight },
                    item.fontStyle && { fontStyle: item.fontStyle },
                    item.textDecorationLine && { textDecorationLine: item.textDecorationLine },
                    item.fontSize && { fontSize: item.fontSize },
                ]}>
                    {item.label}
                </Text>
            )}
        </TouchableOpacity>
    );

    // ── 语音面板内容（显示在工具栏中间的预览文字） ──
    const displayText = transcript + interimText;

    return (
        <BlurView intensity={80} tint="systemChromeMaterial" style={s.blurWrap}>
            <View style={s.container}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={s.scrollContent}
                    keyboardShouldPersistTaps="always"
                >
                    {isListening ? (
                        /* ── 语音转文字录音面板 ── */
                        <View style={s.sttPanel}>
                            {/* 红色脉冲指示器 */}
                            <Animated.View style={[s.sttPulse, { transform: [{ scale: pulseAnim }] }]} />
                            {/* 实时识别文字预览 */}
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                style={s.sttTextScroll}
                                contentContainerStyle={{ alignItems: 'center' }}
                            >
                                <Text style={s.sttText} numberOfLines={1}>
                                    {displayText || '正在聆听…'}
                                </Text>
                            </ScrollView>
                            {/* 确认 ✓ */}
                            <TouchableOpacity
                                style={[s.sttActionBtn, { backgroundColor: 'rgba(52,199,89,0.12)' }]}
                                onPress={handleConfirmStt}
                                activeOpacity={0.6}
                            >
                                <Ionicons name="checkmark" size={18} color="#34C759" />
                            </TouchableOpacity>
                            {/* 取消 ✕ */}
                            <TouchableOpacity
                                style={[s.sttActionBtn, { backgroundColor: 'rgba(255,59,48,0.10)' }]}
                                onPress={handleCancelStt}
                                activeOpacity={0.6}
                            >
                                <Ionicons name="close" size={16} color="#FF3B30" />
                            </TouchableOpacity>
                        </View>
                    ) : showHeadingPicker ? (
                        /* ── 标题级别内联选择 ── */
                        <View style={s.group}>
                            {HEADING_LEVELS.map((level) => (
                                <TouchableOpacity
                                    key={level.id}
                                    style={s.inlinePickerBtn}
                                    onPress={() => handleSelectHeading(level)}
                                    activeOpacity={0.5}
                                >
                                    <Text style={[s.btnText, { fontSize: level.size, fontWeight: level.weight, color: '#1C1C1E' }]}>
                                        {level.label}
                                    </Text>
                                    <Text style={{ fontSize: 10, color: '#8E8E93', marginTop: 1 }}>{level.sublabel}</Text>
                                </TouchableOpacity>
                            ))}
                            <TouchableOpacity
                                style={[s.btn, { marginLeft: 4 }]}
                                onPress={() => setShowHeadingPicker(false)}
                                activeOpacity={0.5}
                            >
                                <Ionicons name="close" size={16} color="#8E8E93" />
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <>
                            {/* ── 撤销 / 重做 ── */}
                            <View style={s.group}>
                                <TouchableOpacity
                                    style={[s.btn, !canUndo && s.btnDisabled]}
                                    onPress={onUndo}
                                    disabled={!canUndo}
                                    activeOpacity={0.5}
                                >
                                    <Ionicons name="arrow-undo" size={17} color={canUndo ? '#333' : '#C7C7CC'} />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[s.btn, !canRedo && s.btnDisabled]}
                                    onPress={onRedo}
                                    disabled={!canRedo}
                                    activeOpacity={0.5}
                                >
                                    <Ionicons name="arrow-redo" size={17} color={canRedo ? '#333' : '#C7C7CC'} />
                                </TouchableOpacity>
                            </View>

                            {/* ── 标题 + 行内样式 ── */}
                            <View style={s.group}>
                                <TouchableOpacity
                                    ref={headingBtnRef}
                                    style={s.btn}
                                    onPress={handleHeadingPress}
                                    onLongPress={handleHeadingLongPress}
                                    delayLongPress={300}
                                    activeOpacity={0.5}
                                >
                                    <Text style={[s.btnText, { color: '#1C1C1E', fontWeight: '800', fontSize: 15 }]}>H</Text>
                                </TouchableOpacity>
                                {GROUPS[0].items.map(renderButton)}
                            </View>

                            {/* ── 列表 ── */}
                            <View style={s.group}>
                                {GROUPS[1].items.map(renderButton)}
                            </View>

                            {/* ── 其他 + 图片 + 语音按钮 ── */}
                            <View style={s.group}>
                                {GROUPS[2].items.map(renderButton)}
                                {onPickImage && (
                                    <TouchableOpacity
                                        style={s.btn}
                                        onPress={() => onPickImage(selection)}
                                        activeOpacity={0.5}
                                    >
                                        <Ionicons name="image-outline" size={18} color="#34C759" />
                                    </TouchableOpacity>
                                )}
                                <TouchableOpacity
                                    style={s.btn}
                                    onPress={handleStartListening}
                                    activeOpacity={0.5}
                                >
                                    <Ionicons name="mic-outline" size={18} color="#FF2D55" />
                                </TouchableOpacity>
                            </View>
                        </>
                    )}
                </ScrollView>
            </View>
        </BlurView>
    );
};

const s = StyleSheet.create({
    blurWrap: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(0,0,0,0.1)',
    },
    container: {
        paddingVertical: 6,
    },
    scrollContent: {
        paddingHorizontal: 8,
        alignItems: 'center',
        gap: 6,
    },
    group: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.8)',
        borderRadius: 10,
        padding: 2,
        gap: 1,
    },
    btn: {
        width: 34,
        height: 34,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    btnDisabled: {
        opacity: 0.4,
    },
    btnText: {
        fontSize: 15,
        fontWeight: '600',
    },
    // ── 内联标题级别选择按钮 ──
    inlinePickerBtn: {
        paddingHorizontal: 14,
        height: 34,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },

    // ── 语音转文字面板 ──
    sttPanel: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.9)',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 4,
        gap: 8,
        flex: 1,
        minWidth: 260,
    },
    sttPulse: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#FF3B30',
        flexShrink: 0,
    },
    sttTextScroll: {
        flex: 1,
        maxHeight: 34,
    },
    sttText: {
        fontSize: 13,
        color: '#1C1C1E',
        fontWeight: '500',
    },
    sttActionBtn: {
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        flexShrink: 0,
    },
});

export default MarkdownToolbar;

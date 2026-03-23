/**
 * MomentBubble.js — 轻量级「此刻」录入气泡
 *
 * 底部弹出式 Modal：情绪(4选1) + 一行文字 + 拍照按钮
 * 零摩擦：写一句话 + 选个情绪 = 2 秒完成
 * 使用 iOS 原生 pageSheet 弹窗样式
 */

import React, { useState, useRef, useEffect } from 'react';
import {
    View, Text, TextInput,
    StyleSheet, Keyboard, KeyboardAvoidingView, Platform,
    Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from '@shared/components/ui/Bounceable';
import PageSheetHeader from '@shared/components/ui/PageSheetHeader';

const MOOD_OPTIONS = [
    { value: 1, emoji: '😣' },
    { value: 2, emoji: '😐' },
    { value: 3, emoji: '😊' },
    { value: 4, emoji: '🔥' },
];

const MomentBubble = ({ visible, timePoint, onSubmit, onDismiss }) => {
    const [text, setText] = useState('');
    const [mood, setMood] = useState(null);
    const [images, setImages] = useState([]);
    const inputRef = useRef(null);
    const ac = useAdaptiveColors('schedule');

    // 打开时重置 + 聚焦
    useEffect(() => {
        if (visible) {
            setText('');
            setMood(null);
            setImages([]);
            setTimeout(() => inputRef.current?.focus(), 300);
        }
    }, [visible]);

    const handleDismiss = () => {
        Keyboard.dismiss();
        onDismiss?.();
    };

    const handleSubmit = () => {
        if (!text.trim() && !mood && images.length === 0) {
            handleDismiss();
            return;
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const data = {
            content: text.trim(),
            mood,
            images: images.length > 0 ? JSON.stringify(images) : null,
            timePoint,
        };
        Keyboard.dismiss();
        onSubmit?.(data);
    };

    const handlePickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.8,
            allowsMultipleSelection: false,
        });
        if (!result.canceled && result.assets?.length > 0) {
            setImages(prev => [...prev, result.assets[0].uri]);
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={handleDismiss}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={[s.root, { backgroundColor: ac.isDark ? '#1C1C1E' : '#F9F9F9' }]}
            >
                <PageSheetHeader
                    onClose={handleDismiss}
                    closeLabel="取消"
                    center={
                        <View style={s.timeBadge}>
                            <Text style={s.timeLabel}>📍 {timePoint}</Text>
                        </View>
                    }
                    rightLabel="记录"
                    rightOnPress={handleSubmit}
                    backgroundColor={ac.isDark ? '#1C1C1E' : '#F9F9F9'}
                />

                {/* ── 情绪选择 ── */}
                <View style={s.moodRow}>
                    {MOOD_OPTIONS.map(m => (
                        <Bounceable
                            key={m.value}
                            onPress={() => {
                                setMood(prev => prev === m.value ? null : m.value);
                                Haptics.selectionAsync();
                            }}
                            contentStyle={[
                                s.moodBtn,
                                { backgroundColor: ac.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' },
                                mood === m.value && s.moodBtnActive,
                            ]}
                        >
                            <Text style={s.moodEmoji}>{m.emoji}</Text>
                        </Bounceable>
                    ))}
                </View>

                {/* ── 文字输入 ── */}
                <View style={[s.inputWrap, { backgroundColor: ac.isDark ? '#2C2C2E' : '#FFF' }]}>
                    <TextInput
                        ref={inputRef}
                        style={[s.textInput, { color: ac.text1 }]}
                        placeholder="此刻有什么浮现了…"
                        placeholderTextColor={ac.isDark ? '#636366' : 'rgba(0,0,0,0.25)'}
                        value={text}
                        onChangeText={setText}
                        onSubmitEditing={handleSubmit}
                        returnKeyType="done"
                        maxLength={200}
                        multiline
                    />
                </View>

                {/* ── 底部工具条 ── */}
                <View style={s.toolbar}>
                    <Bounceable onPress={handlePickImage} contentStyle={s.toolBtn}>
                        <Ionicons name="camera-outline" size={22} color={ac.isDark ? '#EBEBF5' : '#3C3C43'} />
                    </Bounceable>
                </View>

                {/* 已选图片预览 */}
                {images.length > 0 && (
                    <View style={s.imagePreviewRow}>
                        {images.map((uri, idx) => (
                            <View key={idx} style={[s.imageThumb, { backgroundColor: ac.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,122,255,0.08)' }]}>
                                <Bounceable
                                    style={s.imageRemove}
                                    onPress={() => setImages(prev => prev.filter((_, i) => i !== idx))}
                                >
                                    <Ionicons name="close-circle" size={16} color="#FF3B30" />
                                </Bounceable>
                            </View>
                        ))}
                    </View>
                )}
            </KeyboardAvoidingView>
        </Modal>
    );
};

const s = StyleSheet.create({
    root: {
        flex: 1,
    },
    // ── Header ──
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerBtn: {
        paddingVertical: 4,
        paddingHorizontal: 4,
    },
    cancelText: {
        fontSize: 16,
    },
    timeBadge: {
        backgroundColor: 'rgba(0,122,255,0.08)',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 8,
    },
    timeLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: '#007AFF',
        fontVariant: ['tabular-nums'],
    },
    sendBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 16,
    },
    sendText: {
        fontSize: 15,
        fontWeight: '600',
    },
    // ── 情绪 ──
    moodRow: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 20,
        paddingTop: 24,
        paddingBottom: 16,
    },
    moodBtn: {
        width: 44,
        height: 44,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    moodBtnActive: {
        backgroundColor: 'rgba(0,122,255,0.12)',
        borderWidth: 2,
        borderColor: 'rgba(0,122,255,0.3)',
    },
    moodEmoji: { fontSize: 22 },
    // ── 输入 ──
    inputWrap: {
        marginHorizontal: 20,
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
        minHeight: 100,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
    },
    textInput: {
        fontSize: 17,
        lineHeight: 24,
    },
    // ── 工具条 ──
    toolbar: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingTop: 12,
        gap: 8,
    },
    toolBtn: {
        width: 40,
        height: 40,
        borderRadius: 16,
        backgroundColor: 'rgba(0,122,255,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    // ── 图片预览 ──
    imagePreviewRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginTop: 12,
        gap: 8,
    },
    imageThumb: {
        width: 48,
        height: 48,
        borderRadius: 8,
        position: 'relative',
    },
    imageRemove: { position: 'absolute', top: -6, right: -6 },
});

export default React.memo(MomentBubble);

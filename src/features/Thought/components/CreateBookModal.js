/**
 * CreateBookModal — 创建册的模态弹窗
 * 
 * 功能：
 * 1. 输入册名称
 * 2. 选择/拍摄封面图片（expo-image-picker）
 * 3. 确认后回调 onCreate(title, coverUri)
 */

import React, { useState, useRef, useEffect } from 'react';
import {
    View, Text, TextInput,
    Modal, StyleSheet, Dimensions, Alert,
    KeyboardAvoidingView, Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from '@shared/components/ui/Bounceable';
import PageSheetHeader from '@shared/components/ui/PageSheetHeader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COVER_WIDTH = SCREEN_WIDTH - 80;
const COVER_HEIGHT = COVER_WIDTH * 0.55;

const CreateBookModal = ({ visible, onClose, onCreate }) => {
    const [title, setTitle] = useState('');
    const [coverUri, setCoverUri] = useState(null);
    const inputRef = useRef(null);
    const ac = useAdaptiveColors('schedule');

    // 打开时自动聚焦
    useEffect(() => {
        if (visible) {
            setTitle('');
            setCoverUri(null);
            setTimeout(() => inputRef.current?.focus(), 300);
        }
    }, [visible]);

    // ── 选择封面图 ──
    const pickCover = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.8,
            allowsEditing: true,
            aspect: [16, 9],
        });
        if (!result.canceled && result.assets?.[0]) {
            setCoverUri(result.assets[0].uri);
        }
    };

    // ── 拍摄封面 ──
    const takeCover = async () => {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
            Alert.alert('需要相机权限', '请在设置中允许访问相机');
            return;
        }
        const result = await ImagePicker.launchCameraAsync({
            quality: 0.8,
            allowsEditing: true,
            aspect: [16, 9],
        });
        if (!result.canceled && result.assets?.[0]) {
            setCoverUri(result.assets[0].uri);
        }
    };

    // ── 选择封面来源 ──
    const handlePickCover = () => {
        Alert.alert('选择封面', null, [
            { text: '相册选取', onPress: pickCover },
            { text: '拍摄照片', onPress: takeCover },
            { text: '取消', style: 'cancel' },
        ]);
    };

    // ── 创建 ──
    const handleCreate = () => {
        const name = title.trim();
        if (!name) {
            Alert.alert('请输入册名称');
            return;
        }
        onCreate?.(name, coverUri);
        onClose?.();
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                style={[s.root, { backgroundColor: ac.isDark ? '#1C1C1E' : '#F9F9F9' }]}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <PageSheetHeader
                    onClose={onClose}
                    closeLabel="取消"
                    title="新建册"
                    rightLabel="创建"
                    rightOnPress={handleCreate}
                    rightDisabled={!title.trim()}
                    backgroundColor={ac.isDark ? '#1C1C1E' : '#F9F9F9'}
                />

                {/* ── 封面选择区 ── */}
                <Bounceable
                    contentStyle={[s.coverWrap, { backgroundColor: ac.isDark ? '#2C2C2E' : '#EBEBF0' }]}
                    onPress={handlePickCover}
                >
                    {coverUri ? (
                        <Image source={coverUri} style={s.coverImage} contentFit="cover" />
                    ) : (
                        <View style={s.coverPlaceholder}>
                            <Ionicons name="image-outline" size={40} color={ac.text3} />
                            <Text style={[s.coverHint, { color: ac.text3 }]}>点击选择封面图片</Text>
                        </View>
                    )}
                    {/* 覆盖的编辑图标 */}
                    {coverUri && (
                        <View style={s.coverEditBadge}>
                            <Ionicons name="camera-outline" size={18} color="#FFF" />
                        </View>
                    )}
                </Bounceable>

                {/* ── 名称输入 ── */}
                <View style={s.nameSection}>
                    <Text style={[s.nameLabel, { color: ac.text3 }]}>册名称</Text>
                    <TextInput
                        ref={inputRef}
                        style={[s.nameInput, { color: ac.text1, borderBottomColor: ac.isDark ? '#48484A' : '#1C1C1E' }]}
                        value={title}
                        onChangeText={setTitle}
                        placeholder="输入册的名称..."
                        placeholderTextColor={ac.isDark ? '#636366' : '#C7C7CC'}
                        maxLength={40}
                        returnKeyType="done"
                        onSubmitEditing={handleCreate}
                    />
                </View>

                {/* ── 提示 ── */}
                <Text style={[s.tipText, { color: ac.text3 }]}>
                    册可以将多个想法按主题整理在一起，方便查阅和管理
                </Text>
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
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
    },
    cancelText: {
        fontSize: 16,
    },
    createBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 16,
    },
    createText: {
        fontSize: 15,
        fontWeight: '600',
    },
    createTextDisabled: {
        opacity: 0.4,
    },
    // ── 封面 ──
    coverWrap: {
        alignSelf: 'center',
        marginTop: 28,
        borderRadius: 16,
        overflow: 'hidden',
    },
    coverImage: {
        width: COVER_WIDTH,
        height: COVER_HEIGHT,
        borderRadius: 16,
    },
    coverPlaceholder: {
        width: COVER_WIDTH,
        height: COVER_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    coverHint: {
        fontSize: 14,
    },
    coverEditBadge: {
        position: 'absolute',
        bottom: 10,
        right: 10,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    // ── 名称 ──
    nameSection: {
        marginTop: 28,
        marginHorizontal: 24,
    },
    nameLabel: {
        fontSize: 13,
        fontWeight: '600',
        marginBottom: 8,
        letterSpacing: 0.3,
    },
    nameInput: {
        fontSize: 22,
        fontWeight: '600',
        paddingVertical: 12,
        borderBottomWidth: 2,
    },
    // ── 提示 ──
    tipText: {
        fontSize: 13,
        textAlign: 'center',
        marginTop: 24,
        marginHorizontal: 40,
        lineHeight: 18,
    },
});

export default CreateBookModal;

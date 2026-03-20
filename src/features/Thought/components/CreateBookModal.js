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
    View, Text, TextInput, TouchableOpacity,
    Modal, StyleSheet, Image, Dimensions, Alert,
    KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COVER_WIDTH = SCREEN_WIDTH - 80;
const COVER_HEIGHT = COVER_WIDTH * 0.55;

const CreateBookModal = ({ visible, onClose, onCreate }) => {
    const [title, setTitle] = useState('');
    const [coverUri, setCoverUri] = useState(null);
    const inputRef = useRef(null);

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
                style={s.root}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                {/* ── 顶部导航 ── */}
                <View style={s.header}>
                    <TouchableOpacity onPress={onClose} style={s.headerBtn}>
                        <Text style={s.cancelText}>取消</Text>
                    </TouchableOpacity>
                    <Text style={s.headerTitle}>新建册</Text>
                    <TouchableOpacity
                        onPress={handleCreate}
                        style={[s.headerBtn, s.createBtn]}
                        disabled={!title.trim()}
                    >
                        <Text style={[s.createText, !title.trim() && s.createTextDisabled]}>
                            创建
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* ── 封面选择区 ── */}
                <TouchableOpacity
                    style={s.coverWrap}
                    onPress={handlePickCover}
                    activeOpacity={0.8}
                >
                    {coverUri ? (
                        <Image source={{ uri: coverUri }} style={s.coverImage} />
                    ) : (
                        <View style={s.coverPlaceholder}>
                            <Ionicons name="image-outline" size={40} color="#C7C7CC" />
                            <Text style={s.coverHint}>点击选择封面图片</Text>
                        </View>
                    )}
                    {/* 覆盖的编辑图标 */}
                    {coverUri && (
                        <View style={s.coverEditBadge}>
                            <Ionicons name="camera-outline" size={18} color="#FFF" />
                        </View>
                    )}
                </TouchableOpacity>

                {/* ── 名称输入 ── */}
                <View style={s.nameSection}>
                    <Text style={s.nameLabel}>册名称</Text>
                    <TextInput
                        ref={inputRef}
                        style={s.nameInput}
                        value={title}
                        onChangeText={setTitle}
                        placeholder="输入册的名称..."
                        placeholderTextColor="#C7C7CC"
                        maxLength={40}
                        returnKeyType="done"
                        onSubmitEditing={handleCreate}
                    />
                </View>

                {/* ── 提示 ── */}
                <Text style={s.tipText}>
                    册可以将多个想法按主题整理在一起，方便查阅和管理
                </Text>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const s = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#F9F9F9',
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
        borderBottomColor: '#E5E5EA',
    },
    headerBtn: {
        paddingVertical: 4,
        paddingHorizontal: 4,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#1C1C1E',
    },
    cancelText: {
        fontSize: 16,
        color: '#8E8E93',
    },
    createBtn: {
        backgroundColor: '#1C1C1E',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 18,
    },
    createText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#FFF',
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
        backgroundColor: '#EBEBF0',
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
        color: '#8E8E93',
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
        color: '#8E8E93',
        marginBottom: 8,
        letterSpacing: 0.3,
    },
    nameInput: {
        fontSize: 22,
        fontWeight: '600',
        color: '#1C1C1E',
        paddingVertical: 12,
        borderBottomWidth: 2,
        borderBottomColor: '#1C1C1E',
    },
    // ── 提示 ──
    tipText: {
        fontSize: 13,
        color: '#AEAEB2',
        textAlign: 'center',
        marginTop: 24,
        marginHorizontal: 40,
        lineHeight: 18,
    },
});

export default CreateBookModal;

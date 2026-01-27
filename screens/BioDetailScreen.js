import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Image, ScrollView, SafeAreaView, Alert, Dimensions, FlatList } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const COLORS = {
    background: '#F7F5F2',
    paper: '#FFF',
    primaryText: '#4A4A4A',
    secondaryText: '#8D9EA5',
    accent: '#9AADBC',
    highlight: '#D9C8B0',
};

export default function BioDetailScreen({ route, navigation }) {
    const { bioItem, onSave, onDelete } = route.params || {};

    // 状态
    const [date, setDate] = useState(bioItem?.date || new Date().toISOString().split('T')[0]);
    const [title, setTitle] = useState(bioItem?.title || '');
    const [content, setContent] = useState(bioItem?.content || '');
    // 兼容旧数据：如果只有 .image (单张)，转为数组；如果有 .images (多张)，直接用
    const [images, setImages] = useState(bioItem?.images || (bioItem?.image ? [bioItem.image] : []));

    // 使用 Refs 来追踪最新状态，以便在退出时保存
    const stateRef = useRef({ date, content, images });

    useEffect(() => {
        stateRef.current = { date, content, images };
    }, [date, content, images]);

    // 取消自动保存，改为手动保存 (Manual Save & Cancel)
    const handlePublish = () => {
        if (content.trim() || images.length > 0 || title.trim()) {
            const newBioItem = {
                id: bioItem?.id || Date.now().toString(),
                title: title,
                date: date,
                content: content,
                images: images,
                image: images[0] || null,
            };
            if (onSave) {
                onSave(newBioItem);
            }
        }
        navigation.goBack();
    };

    const handleCancel = () => {
        // 直接退出不保存
        navigation.goBack();
    };

    const pickImages = async () => {
        if (images.length >= 20) {
            Alert.alert('提示', '最多只能上传20张照片哦');
            return;
        }

        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            quality: 1,
            allowsMultipleSelection: true,
            selectionLimit: 20 - images.length,
        });

        if (!result.canceled) {
            const newUris = result.assets.map(asset => asset.uri);
            setImages(prev => [...prev, ...newUris]);
        }
    };

    const removeImage = (indexToRemove) => {
        setImages(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    const handleDelete = () => {
        Alert.alert('删除回忆', '确定要删除这条记录吗？', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除',
                style: 'destructive',
                onPress: () => {
                    if (onDelete && bioItem) onDelete(bioItem.id);
                    navigation.goBack();
                }
            }
        ]);
    };

    const handleChangeDate = () => {
        // Simple date picker for now
        Alert.prompt(
            '修改日期',
            null,
            [
                { text: '取消', style: 'cancel' },
                { text: '确定', onPress: text => setDate(text) }
            ],
            'plain-text',
            date
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header: Cancel | Publish */}
            <View style={styles.header}>
                <TouchableOpacity onPress={handleCancel}>
                    <Text style={styles.headerCancel}>取消</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}></Text>
                <TouchableOpacity onPress={handlePublish}>
                    <Text style={styles.headerPublish}>发布</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.contentContainer}>
                {/* Title Input */}
                <TextInput
                    style={styles.titleInput}
                    placeholder="标题"
                    placeholderTextColor="#C7C7CC"
                    value={title}
                    onChangeText={setTitle}
                />

                {/* Content Input */}
                <TextInput
                    style={styles.contentInput}
                    multiline
                    placeholder="今天想记录什么?"
                    placeholderTextColor="#C7C7CC"
                    value={content}
                    onChangeText={setContent}
                    autoFocus={false} // Ref: User request "Don't default auto popup keyboard"
                    textAlignVertical="top"
                />

                {/* Image Preview (Horizontal) */}
                {images.length > 0 && (
                    <ScrollView horizontal style={styles.imagePreview} showsHorizontalScrollIndicator={false}>
                        {images.map((uri, index) => (
                            <View key={index} style={styles.previewImageWrapper}>
                                <Image source={{ uri: uri }} style={styles.previewImage} resizeMode="cover" />
                                <TouchableOpacity style={styles.removeImageBtn} onPress={() => removeImage(index)}>
                                    <Text style={styles.removeBtnText}>×</Text>
                                </TouchableOpacity>
                            </View>
                        ))}
                    </ScrollView>
                )}

                {/* Bottom Toolbar */}
                <View style={styles.toolbar}>
                    <TouchableOpacity onPress={pickImages} style={styles.toolBtn}>
                        <Ionicons name="image-outline" size={24} color={COLORS.primaryText} />
                    </TouchableOpacity>

                    <TouchableOpacity onPress={handleChangeDate} style={styles.dateToolBtn}>
                        <Ionicons name="calendar-outline" size={20} color={COLORS.primaryText} />
                        <Text style={styles.dateText}>
                            {date === new Date().toISOString().split('T')[0] ? '今天' : date}
                        </Text>
                    </TouchableOpacity>

                    <View style={{ flex: 1 }} />

                    {bioItem && (
                        <TouchableOpacity onPress={handleDelete} style={{ padding: 8 }}>
                            <Ionicons name="trash-outline" size={22} color="#FF3B30" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF', // Diary uses white/modal bg
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 15,
        backgroundColor: '#FFF',
    },
    headerCancel: {
        fontSize: 16,
        color: COLORS.primaryText,
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.primaryText,
    },
    headerPublish: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.highlight, // Or accent
    },
    contentContainer: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    titleInput: {
        fontSize: 22,
        fontWeight: '700',
        color: COLORS.primaryText,
        paddingVertical: 10,
        marginBottom: 5,
    },
    contentInput: {
        flex: 1,
        fontSize: 16,
        lineHeight: 24,
        color: COLORS.primaryText,
        textAlignVertical: 'top',
        marginBottom: 10,
    },
    imagePreview: {
        maxHeight: 120, // Limit height
        marginBottom: 10,
    },
    previewImageWrapper: {
        width: 100,
        height: 100,
        marginRight: 10,
        borderRadius: 8,
        overflow: 'hidden',
        position: 'relative',
    },
    previewImage: {
        width: '100%',
        height: '100%',
    },
    removeImageBtn: {
        position: 'absolute',
        top: 4,
        right: 4,
        backgroundColor: 'rgba(0,0,0,0.5)',
        width: 20,
        height: 20,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    removeBtnText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: 'bold',
        marginTop: -2,
    },
    toolbar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
        paddingBottom: 20, // Safe area
    },
    toolBtn: {
        padding: 8,
        marginRight: 10,
    },
    dateToolBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F7F7F9',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    dateText: {
        fontSize: 14,
        color: COLORS.primaryText,
        fontWeight: '500',
    },
});

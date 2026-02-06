import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Image, ScrollView, SafeAreaView, Alert, Dimensions, Keyboard, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import AutocompleteInput, { TYPE_CONFIG } from './components/AutocompleteInput';
import { getBacklinks, getOrCreateNode, searchNodes, getNodeWithConnections } from '../database';
import CustomCalendarModal from './components/CustomCalendarModal';
import GraphView from './components/GraphView';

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
    const { bioItem, onSave, onDelete, linkedEntity, defaultTitle, defaultContent } = route.params || {};

    // 状态 - 支持默认值（用于阶段想法）
    const [date, setDate] = useState(bioItem?.date || new Date().toISOString().split('T')[0]);
    const [title, setTitle] = useState(bioItem?.title || defaultTitle || '');
    const [content, setContent] = useState(bioItem?.content || defaultContent || '');
    const [images, setImages] = useState(() => {
        let imgs = bioItem?.images;
        if (typeof imgs === 'string') {
            try { imgs = JSON.parse(imgs); } catch (e) { imgs = []; }
        }
        if (!Array.isArray(imgs)) {
            imgs = bioItem?.image ? [bioItem.image] : [];
        }
        return imgs;
    });
    const [backlinks, setBacklinks] = useState([]);

    // 是否为阶段想法（标题只读）
    const isStageThought = !!linkedEntity && linkedEntity.type === 'stage';

    // @提及状态
    const [mentionState, setMentionState] = useState(null);
    const [keyboardVisible, setKeyboardVisible] = useState(false);
    const methodsRef = useRef(null);

    // 图片预览状态
    const [previewImage, setPreviewImage] = useState(null);
    // 日历 Modal 状态
    const [isCalendarVisible, setIsCalendarVisible] = useState(false);
    // 迷你图谱 Modal 状态
    const [isMiniGraphVisible, setIsMiniGraphVisible] = useState(false);
    const [miniGraphData, setMiniGraphData] = useState({ nodes: [], links: [] });

    // 监听键盘显示/隐藏
    useEffect(() => {
        const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
        const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, []);

    // Fetch Backlinks
    useEffect(() => {
        if (bioItem?.id) {
            getBacklinks(bioItem.id).then(links => setBacklinks(links));
        }
    }, [bioItem?.id]);

    // 发布保存
    const handlePublish = async () => {
        try {
            if (content.trim() || images.length > 0 || title.trim()) {
                const newBioItem = {
                    id: bioItem?.id || null, // 新建时传 null，让数据库生成真正的 ID
                    title: title,
                    date: date,
                    content: content,
                    images: images,
                    image: images[0] || null,
                };
                // 等待保存完成后再返回
                if (onSave) {
                    await onSave(newBioItem);
                }
            }
            navigation.goBack();
        } catch (error) {
            console.error('[handlePublish] Error:', error);
            Alert.alert('保存失败', error.message || '请重试');
        }
    };

    const handleCancel = () => navigation.goBack();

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
        setIsCalendarVisible(true);
    };

    // 跳转到实体
    const handleJumpToEntity = async (entityTitle) => {
        const results = await searchNodes(entityTitle);
        const exactMatch = results.find(r => r.title === entityTitle);

        if (exactMatch) {
            if (exactMatch.type === 'thought') {
                navigation.push('BioDetail', {
                    bioItem: { id: exactMatch.id, title: exactMatch.title },
                    onSave: onSave,
                });
            } else if (exactMatch.type === 'item') {
                navigation.navigate('AddItem', { itemId: exactMatch.id });
            } else if (exactMatch.type === 'plan') {
                Alert.alert('跳转', `即将跳转到: ${entityTitle}`);
            }
        } else {
            Alert.alert('未找到', `没有找到名为"${entityTitle}"的内容`);
        }
    };

    // 创建新想法
    const handleCreateNewThought = async () => {
        if (!mentionState?.query) return;
        const newNode = await getOrCreateNode(mentionState.query, 'thought');
        if (newNode && methodsRef.current) {
            methodsRef.current.selectNode(newNode);
        }
    };

    // 选择已有实体
    const handleSelectSuggestion = (item) => {
        if (methodsRef.current) {
            methodsRef.current.selectNode(item);
        }
    };

    // 计算工具栏状态
    const getToolbarContent = () => {
        if (mentionState?.activeLink) {
            return { type: 'jump', query: mentionState.activeLink };
        } else if (mentionState?.showSuggestions && mentionState?.query) {
            return { type: 'create', query: mentionState.query };
        }
        return null;
    };

    const toolbarContent = getToolbarContent();

    // 打开迷你图谱
    const handleOpenMiniGraph = async () => {
        if (!bioItem?.id) {
            Alert.alert('提示', '请先保存想法后再查看关系图谱');
            return;
        }
        const graphData = await getNodeWithConnections(String(bioItem.id), 'thought');
        setMiniGraphData(graphData);
        setIsMiniGraphVisible(true);
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={handleCancel}>
                    <Text style={styles.headerCancel}>取消</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}></Text>
                <TouchableOpacity onPress={handlePublish}>
                    <Text style={styles.headerPublish}>发布</Text>
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={0}
            >
                <ScrollView
                    style={styles.scrollContainer}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Title Input */}
                    <TextInput
                        style={styles.titleInput}
                        placeholder="标题"
                        placeholderTextColor="#C7C7CC"
                        value={title}
                        onChangeText={setTitle}
                    />

                    {/* Content Input with Autocomplete */}
                    <View style={{ minHeight: 200, marginBottom: 10 }}>
                        <AutocompleteInput
                            style={styles.contentInput}
                            multiline
                            placeholder={route.params?.placeholder || "写点什么... (可用 @ 关联)"}
                            placeholderTextColor="#C7C7CC"
                            value={content}
                            onChangeText={setContent}
                            autoFocus={false}
                            textAlignVertical="top"
                            onMentionStateChange={setMentionState}
                            methodsRef={methodsRef}
                        />
                    </View>

                    {/* Image Preview */}
                    {Array.isArray(images) && images.length > 0 && (
                        <ScrollView horizontal style={styles.imagePreview} showsHorizontalScrollIndicator={false}>
                            {images.map((uri, index) => (
                                <View key={index} style={styles.previewImageWrapper}>
                                    {/* 点击打开全屏预览，长按删除 */}
                                    <TouchableOpacity
                                        onPress={() => setPreviewImage(uri)}
                                        onLongPress={() => {
                                            Alert.alert(
                                                '删除图片',
                                                '确定要删除这张图片吗？',
                                                [
                                                    { text: '取消', style: 'cancel' },
                                                    { text: '删除', style: 'destructive', onPress: () => removeImage(index) }
                                                ]
                                            );
                                        }}
                                        delayLongPress={500}
                                    >
                                        <Image source={{ uri: uri }} style={styles.previewImage} resizeMode="cover" />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </ScrollView>
                    )}

                    {/* Backlinks Section */}
                    {backlinks.length > 0 && (
                        <View style={styles.backlinksContainer}>
                            <Text style={styles.backlinksHeader}>被以下想法提及 ({backlinks.length})</Text>
                            {backlinks.map((link) => (
                                <TouchableOpacity
                                    key={link.id}
                                    style={styles.backlinkItem}
                                    onPress={() => navigation.push('BioDetail', { bioItem: link, onSave: onSave })}
                                >
                                    <Ionicons name="link-outline" size={16} color="#666" style={{ marginRight: 8 }} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.backlinkTitle} numberOfLines={1}>{link.title || '无题'}</Text>
                                        <Text style={styles.backlinkDate}>{link.date}</Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </ScrollView>

                {/* 底部工具栏 + 键盘上方工具栏 */}
                <View style={styles.bottomContainer}>
                    {/* 建议列表 - 在键盘上方 */}
                    {mentionState?.showSuggestions && (
                        <View style={styles.suggestionsContainer}>
                            <ScrollView
                                style={{ maxHeight: 180 }}
                                keyboardShouldPersistTaps="always"
                            >
                                {Object.entries(mentionState.groupedSuggestions || {}).map(([type, items]) => {
                                    const config = TYPE_CONFIG[type] || { icon: 'help-circle-outline', label: type, color: '#666' };
                                    return (
                                        <View key={type}>
                                            <View style={styles.groupHeader}>
                                                <Ionicons name={config.icon} size={14} color={config.color} />
                                                <Text style={[styles.groupTitle, { color: config.color }]}>{config.label}</Text>
                                            </View>
                                            {items.map((item) => (
                                                <TouchableOpacity
                                                    key={item.id}
                                                    style={styles.suggestionItem}
                                                    onPress={() => handleSelectSuggestion(item)}
                                                >
                                                    <Text style={styles.suggestionText}>{item.title}</Text>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    );
                                })}

                                {mentionState.suggestions?.length === 0 && mentionState.query?.length > 0 && (
                                    <View style={styles.emptyHint}>
                                        <Text style={styles.emptyText}>没有找到匹配的内容</Text>
                                    </View>
                                )}
                            </ScrollView>
                        </View>
                    )}

                    {/* 键盘工具栏：新建想法 或 跳转 */}
                    {toolbarContent && (
                        <View style={styles.keyboardToolbar}>
                            {toolbarContent.type === 'create' ? (
                                <TouchableOpacity
                                    style={styles.keyboardToolbarBtn}
                                    onPress={handleCreateNewThought}
                                >
                                    <Ionicons name="add-circle" size={22} color="#007AFF" />
                                    <Text style={styles.keyboardToolbarText}>
                                        新建想法: "{toolbarContent.query}"
                                    </Text>
                                </TouchableOpacity>
                            ) : toolbarContent.type === 'jump' ? (
                                <TouchableOpacity
                                    style={styles.keyboardToolbarBtn}
                                    onPress={() => handleJumpToEntity(toolbarContent.query)}
                                >
                                    <Ionicons name="arrow-forward-circle" size={22} color="#34C759" />
                                    <Text style={[styles.keyboardToolbarText, { color: '#34C759' }]}>
                                        跳转到: "{toolbarContent.query}"
                                    </Text>
                                </TouchableOpacity>
                            ) : null}
                        </View>
                    )}

                    {/* 底部普通工具栏 */}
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

                        {/* 关系图谱按钮 */}
                        <TouchableOpacity onPress={handleOpenMiniGraph} style={styles.toolBtn}>
                            <Ionicons name="git-network-outline" size={22} color={COLORS.accent} />
                        </TouchableOpacity>

                        <View style={{ flex: 1 }} />

                        {bioItem && (
                            <TouchableOpacity onPress={handleDelete} style={{ padding: 8 }}>
                                <Ionicons name="trash-outline" size={22} color="#FF3B30" />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </KeyboardAvoidingView>

            {/* 全屏图片预览 Modal */}
            <Modal
                visible={!!previewImage}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setPreviewImage(null)}
            >
                <View style={styles.imageModalContainer}>
                    <TouchableOpacity
                        style={styles.imageModalCloseArea}
                        activeOpacity={1}
                        onPress={() => setPreviewImage(null)}
                    >
                        <Image
                            source={{ uri: previewImage }}
                            style={styles.fullScreenImage}
                            resizeMode="contain"
                        />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.imageModalCloseBtn}
                        onPress={() => setPreviewImage(null)}
                    >
                        <Ionicons name="close-circle" size={36} color="#FFF" />
                    </TouchableOpacity>
                </View>
            </Modal>

            {/* Custom Calendar Modal */}
            <CustomCalendarModal
                visible={isCalendarVisible}
                onClose={() => setIsCalendarVisible(false)}
                selectedDate={date}
                onDateSelect={(day) => {
                    setDate(day); // CustomCalendarModal returns date string directly as 'YYYY-MM-DD'
                    setIsCalendarVisible(false);
                }}
                title="选择日期"
            />

            {/* 迷你图谱 Modal */}
            <Modal
                visible={isMiniGraphVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setIsMiniGraphVisible(false)}
            >
                <SafeAreaView style={styles.miniGraphContainer}>
                    <View style={styles.miniGraphHeader}>
                        <Text style={styles.miniGraphTitle}>关系图谱</Text>
                        <TouchableOpacity onPress={() => setIsMiniGraphVisible(false)}>
                            <Ionicons name="close" size={28} color={COLORS.primaryText} />
                        </TouchableOpacity>
                    </View>
                    <View style={{ flex: 1 }}>
                        {miniGraphData.nodes.length > 0 ? (
                            <GraphView
                                nodes={miniGraphData.nodes}
                                links={miniGraphData.links}
                                onNodePress={(node) => {
                                    // 点击节点时的操作（可选：跳转到该节点）
                                    console.log('Node pressed:', node);
                                }}
                            />
                        ) : (
                            <View style={styles.emptyGraphContainer}>
                                <Ionicons name="git-network-outline" size={48} color="#CCC" />
                                <Text style={styles.emptyGraphText}>暂无关联节点</Text>
                                <Text style={styles.emptyGraphHint}>使用 @ 关联其他想法或物品</Text>
                            </View>
                        )}
                    </View>
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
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
        color: COLORS.highlight,
    },
    scrollContainer: {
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
    readOnlyTitle: {
        color: COLORS.secondaryText,
        backgroundColor: '#F5F5F5',
        borderRadius: 8,
        paddingHorizontal: 10,
    },
    contentInput: {
        flex: 1,
        fontSize: 16,
        lineHeight: 24,
        color: COLORS.primaryText,
        textAlignVertical: 'top',
        minHeight: 150,
    },
    bottomContainer: {
        backgroundColor: '#FFF',
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
    },
    // 建议列表样式
    suggestionsContainer: {
        backgroundColor: '#FFF',
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
    },
    groupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: '#F9F9FB',
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    groupTitle: {
        fontSize: 12,
        fontWeight: '600',
        marginLeft: 6,
    },
    suggestionItem: {
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#F0F0F0',
    },
    suggestionText: {
        fontSize: 15,
        color: '#333',
    },
    emptyHint: {
        padding: 16,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 14,
        color: '#999',
    },
    // 键盘工具栏
    keyboardToolbar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 16,
        backgroundColor: '#E8F4FD',
        borderTopWidth: 1,
        borderTopColor: '#D0E8F7',
    },
    keyboardToolbarBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    keyboardToolbarText: {
        fontSize: 15,
        color: '#007AFF',
        fontWeight: '600',
        marginLeft: 8,
    },
    // 其他样式
    imagePreview: {
        maxHeight: 120,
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
        paddingHorizontal: 16,
        backgroundColor: '#FFF',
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
        marginLeft: 4,
    },
    backlinksContainer: {
        marginTop: 20,
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#EEE',
        marginBottom: 20,
    },
    backlinksHeader: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.secondaryText,
        marginBottom: 10,
    },
    backlinkItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        backgroundColor: '#F9F9F9',
        marginBottom: 6,
        paddingHorizontal: 10,
        borderRadius: 8,
    },
    backlinkTitle: {
        fontSize: 14,
        color: '#333',
        fontWeight: '500',
    },
    backlinkDate: {
        fontSize: 12,
        color: '#999',
        marginTop: 2,
    },
    // 全屏图片预览样式
    imageModalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.95)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageModalCloseArea: {
        flex: 1,
        width: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullScreenImage: {
        width: width,
        height: '80%',
    },
    imageModalCloseBtn: {
        position: 'absolute',
        top: 50,
        right: 20,
        zIndex: 10,
    },
    // 迷你图谱样式
    miniGraphContainer: {
        flex: 1,
        backgroundColor: '#F7F5F2',
    },
    miniGraphHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: '#FFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5EA',
    },
    miniGraphTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.primaryText,
    },
    emptyGraphContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingBottom: 100,
    },
    emptyGraphText: {
        fontSize: 16,
        color: '#999',
        marginTop: 16,
    },
    emptyGraphHint: {
        fontSize: 13,
        color: '#BBB',
        marginTop: 8,
    },
});

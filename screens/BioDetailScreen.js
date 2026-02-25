import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Image, ScrollView, SafeAreaView, Alert, Dimensions, Keyboard, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import Markdown from 'react-native-markdown-display';
import AutocompleteInput, { TYPE_CONFIG } from './components/AutocompleteInput';
import MarkdownToolbar from './components/MarkdownToolbar';
import { getBacklinks, getOrCreateNode, searchNodes, getNodeWithConnections, addThoughtLog, getThoughtLogs, deleteThoughtLog } from '../database';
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
    // 迭代历史记录
    const [iterationLogs, setIterationLogs] = useState([]);

    // 是否为阶段想法（标题只读）
    const isStageThought = !!linkedEntity && linkedEntity.type === 'stage';

    // @提及状态
    const [mentionState, setMentionState] = useState(null);
    const [keyboardVisible, setKeyboardVisible] = useState(false);

    // ========== 统一编辑器状态 ==========
    const [contentSelection, setContentSelection] = useState({ start: 0, end: 0 });
    const [isEditMode, setIsEditMode] = useState(!content || !content.trim()); // 默认：如果没有内容就直接进入编辑模式
    const methodsRef = useRef(null);

    // 全局撤销/重做堆栈
    const undoStackRef = useRef([]);
    const redoStackRef = useRef([]);
    const isUndoRedoActionRef = useRef(false);

    // 图片预览状态
    const [previewImage, setPreviewImage] = useState(null);
    // 日历 Modal 状态
    const [isCalendarVisible, setIsCalendarVisible] = useState(false);
    // 迷你图谱 Modal 状态
    const [isMiniGraphVisible, setIsMiniGraphVisible] = useState(false);
    const [miniGraphData, setMiniGraphData] = useState({ nodes: [], links: [] });
    // 迭代详情 Modal 状态
    const [selectedIterationLog, setSelectedIterationLog] = useState(null);

    // 监听键盘显示/隐藏
    useEffect(() => {
        const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
        const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, []);

    // 加载反向链接
    useEffect(() => {
        if (bioItem?.id) {
            getBacklinks(bioItem.id).then(links => setBacklinks(links));
        }
    }, [bioItem?.id]);

    // 加载迭代历史
    useEffect(() => {
        if (bioItem?.id) {
            getThoughtLogs(bioItem.id).then(logs => setIterationLogs(logs));
        }
    }, [bioItem?.id]);

    // ========== 编辑器处理逻辑 ==========

    const handleTextChange = useCallback((newText) => {
        if (!isUndoRedoActionRef.current) {
            undoStackRef.current.push(content);
            redoStackRef.current = [];
            if (undoStackRef.current.length > 200) undoStackRef.current.shift();
        }
        setContent(newText);
        isUndoRedoActionRef.current = false;
    }, [content]);

    const handleUndo = useCallback(() => {
        if (undoStackRef.current.length > 0) {
            const prev = undoStackRef.current.pop();
            redoStackRef.current.push(content);
            isUndoRedoActionRef.current = true;
            setContent(prev);
        }
    }, [content]);

    const handleRedo = useCallback(() => {
        if (redoStackRef.current.length > 0) {
            const next = redoStackRef.current.pop();
            undoStackRef.current.push(content);
            isUndoRedoActionRef.current = true;
            setContent(next);
        }
    }, [content]);

    const handleIterate = async () => {
        if (!bioItem?.id) {
            Alert.alert('\u63d0\u793a', '\u8bf7\u5148\u4fdd\u5b58\u540e\u518d\u8fdb\u884c\u8fed\u4ee3');
            return;
        }
        const currentContent = getCurrentContent();
        if (!currentContent.trim() && images.length === 0) {
            Alert.alert('\u63d0\u793a', '\u5f53\u524d\u6ca1\u6709\u5185\u5bb9\u53ef\u4ee5\u8fed\u4ee3');
            return;
        }

        Alert.alert(
            '确认迭代',
            '当前内容将被归档为历史版本，编辑区会清空以便你撰写新版本。',
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '迭代',
                    onPress: async () => {
                        const log = await addThoughtLog(bioItem.id, title, currentContent, date, images);
                        if (log) {
                            setIterationLogs(prev => [log, ...prev]);
                            setContent('');
                            setImages([]);
                        }
                    }
                }
            ]
        );
    };

    // 删除迭代记录
    const handleDeleteLog = () => {
        if (!selectedIterationLog) return;
        Alert.alert(
            '删除历史版本',
            '确定要删除这条迭代记录吗？',
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '删除',
                    style: 'destructive',
                    onPress: async () => {
                        const success = await deleteThoughtLog(selectedIterationLog.id);
                        if (success) {
                            setIterationLogs(prev => prev.filter(log => log.id !== selectedIterationLog.id));
                            setSelectedIterationLog(null);
                        } else {
                            Alert.alert('删除失败', '请稍后重试');
                        }
                    }
                }
            ]
        );
    };

    // 发布保存
    const handlePublish = async () => {
        try {
            const finalContent = content;
            if (finalContent.trim() || images.length > 0 || title.trim()) {
                const newBioItem = {
                    id: bioItem?.id || null,
                    title: title,
                    date: date,
                    content: finalContent,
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

    // 创建新实体
    const handleCreateNewEntity = async () => {
        if (!mentionState?.query) return;
        const newNode = await getOrCreateNode(mentionState.query, 'item');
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


                    {/* ===== Unified Editor ===== */}
                    <View style={styles.editorContainer}>
                        {isEditMode ? (
                            <AutocompleteInput
                                style={styles.editorInput}
                                multiline
                                placeholder="点击此处开始编写..."
                                placeholderTextColor="#C7C7CC"
                                value={content}
                                onChangeText={handleTextChange}
                                textAlignVertical="top"
                                onMentionStateChange={setMentionState}
                                onSelectionStateChange={setContentSelection}
                                methodsRef={methodsRef}
                                scrollEnabled={false} // Let the outer ScrollView handle scrolling to ensure it resizes smoothly
                                autoFocus={true}
                            />
                        ) : (
                            <TouchableOpacity
                                activeOpacity={0.7}
                                onPress={() => setIsEditMode(true)}
                                style={{ minHeight: 120 }}
                            >
                                <Markdown style={markdownStyles}>
                                    {content}
                                </Markdown>
                            </TouchableOpacity>
                        )}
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

                    {/* 迭代历史时间线 */}
                    {iterationLogs.length > 0 && (
                        <View style={styles.iterationContainer}>
                            <View style={styles.iterationHeader}>
                                <Ionicons name="time-outline" size={16} color={COLORS.secondaryText} />
                                <Text style={styles.iterationHeaderText}>迭代历史 ({iterationLogs.length})</Text>
                            </View>
                            {iterationLogs.map((log, index) => (
                                <View key={log.id} style={styles.iterationCard}>
                                    {/* 时间线连接线 */}
                                    <View style={styles.timelineTrack}>
                                        <View style={styles.timelineDot} />
                                        {index < iterationLogs.length - 1 && <View style={styles.timelineLine} />}
                                    </View>
                                    {/* 卡片内容 - 点击查看详情 */}
                                    <TouchableOpacity
                                        activeOpacity={0.7}
                                        onPress={() => setSelectedIterationLog(log)}
                                        style={styles.iterationContent}
                                    >
                                        <View style={styles.iterationMeta}>
                                            <Text style={styles.iterationDate}>
                                                {log.date || new Date(log.created_at).toISOString().split('T')[0]}
                                            </Text>
                                        </View>
                                        {log.title ? (
                                            <Text style={styles.iterationTitle} numberOfLines={2}>{log.title}</Text>
                                        ) : null}
                                        {log.content ? (
                                            <Text style={styles.iterationText} numberOfLines={4}>{log.content}</Text>
                                        ) : null}
                                        {/* 归档图片缩略图 */}
                                        {Array.isArray(log.images) && log.images.length > 0 && (
                                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iterationImages}>
                                                {log.images.map((uri, imgIdx) => (
                                                    <Image key={imgIdx} source={{ uri }} style={styles.iterationThumb} />
                                                ))}
                                            </ScrollView>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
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

                    {/* 键盘工具栏：新建想法/实体 或 跳转 */}
                    {toolbarContent && (
                        <View style={styles.keyboardToolbar}>
                            {toolbarContent.type === 'create' ? (
                                <View style={{ flexDirection: 'row', flex: 1 }}>
                                    {/* 新建想法按钮 */}
                                    <TouchableOpacity
                                        style={[styles.keyboardToolbarBtn, { flex: 1, marginRight: 8 }]}
                                        onPress={handleCreateNewThought}
                                    >
                                        <Ionicons name="add-circle" size={20} color="#FF9500" />
                                        <Text style={[styles.keyboardToolbarText, { color: '#FF9500' }]} numberOfLines={1}>
                                            新建想法: "{toolbarContent.query}"
                                        </Text>
                                    </TouchableOpacity>
                                    {/* 新建实体按钮 */}
                                    <TouchableOpacity
                                        style={[styles.keyboardToolbarBtn, { flex: 1 }]}
                                        onPress={handleCreateNewEntity}
                                    >
                                        <Ionicons name="add-circle" size={20} color="#5856D6" />
                                        <Text style={[styles.keyboardToolbarText, { color: '#5856D6' }]} numberOfLines={1}>
                                            新建实体: "{toolbarContent.query}"
                                        </Text>
                                    </TouchableOpacity>
                                </View>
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

                    {/* Markdown toolbar */}
                    {keyboardVisible && (
                        <MarkdownToolbar
                            value={content}
                            selection={contentSelection}
                            onChangeText={handleTextChange}
                            onSelectionUpdate={(newSel) => {
                                setContentSelection(newSel);
                                if (methodsRef.current?.setSelection) {
                                    methodsRef.current.setSelection(newSel);
                                }
                                if (methodsRef.current?.focus) {
                                    methodsRef.current.focus();
                                }
                            }}
                            onUndo={handleUndo}
                            onRedo={handleRedo}
                            canUndo={undoStackRef.current.length > 0}
                            canRedo={redoStackRef.current.length > 0}
                        />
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

                        {/* 迭代按钮 - 仅在编辑已有内容时显示 */}
                        {bioItem?.id && (
                            <TouchableOpacity onPress={handleIterate} style={styles.toolBtn}>
                                <Ionicons name="layers-outline" size={22} color="#FF9500" />
                            </TouchableOpacity>
                        )}

                        {/* 关系图谱按钮 */}
                        <TouchableOpacity onPress={handleOpenMiniGraph} style={styles.toolBtn}>
                            <Ionicons name="git-network-outline" size={22} color={COLORS.accent} />
                        </TouchableOpacity>

                        {/* 预览/编辑 切换按钮 */}
                        <TouchableOpacity
                            onPress={() => {
                                if (isEditMode) {
                                    Keyboard.dismiss();
                                }
                                setIsEditMode(!isEditMode);
                            }}
                            style={styles.toolBtn}
                        >
                            <Ionicons
                                name={isEditMode ? "eye-outline" : "create-outline"}
                                size={22}
                                color={isEditMode ? "#34C759" : COLORS.primaryText}
                            />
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
                                <Text style={styles.emptyGraphHint}>使用 @ 关联其他想法或实体</Text>
                            </View>
                        )}
                    </View>
                </SafeAreaView>
            </Modal>

            {/* 迭代详情 Modal */}
            <Modal
                visible={!!selectedIterationLog}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setSelectedIterationLog(null)}
            >
                <SafeAreaView style={styles.iterationDetailContainer}>
                    {/* 头部 */}
                    <View style={styles.iterationDetailHeader}>
                        <TouchableOpacity onPress={() => setSelectedIterationLog(null)}>
                            <Ionicons name="chevron-back" size={28} color={COLORS.primaryText} />
                        </TouchableOpacity>
                        <View style={styles.iterationDetailBadge}>
                            <Text style={styles.iterationDetailBadgeText}>
                                {selectedIterationLog?.date || ''}
                            </Text>
                        </View>
                        <TouchableOpacity onPress={handleDeleteLog}>
                            <Ionicons name="trash-outline" size={24} color="#FF3B30" />
                        </TouchableOpacity>
                    </View>

                    {/* 内容区域 */}
                    <ScrollView style={styles.iterationDetailScroll} showsVerticalScrollIndicator={false}>
                        {/* 标题 */}
                        {selectedIterationLog?.title ? (
                            <Text style={styles.iterationDetailTitle}>{selectedIterationLog.title}</Text>
                        ) : null}

                        {/* 正文 */}
                        {selectedIterationLog?.content ? (
                            <Text style={styles.iterationDetailText}>{selectedIterationLog.content}</Text>
                        ) : (
                            <Text style={styles.iterationDetailEmpty}>（此版本无文字内容）</Text>
                        )}

                        {/* 图片 */}
                        {Array.isArray(selectedIterationLog?.images) && selectedIterationLog.images.length > 0 && (
                            <View style={styles.iterationDetailImages}>
                                {selectedIterationLog.images.map((uri, imgIdx) => (
                                    <TouchableOpacity
                                        key={imgIdx}
                                        onPress={() => setPreviewImage(uri)}
                                        style={styles.iterationDetailImageWrap}
                                    >
                                        <Image source={{ uri }} style={styles.iterationDetailImage} resizeMode="cover" />
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}

                        <View style={{ height: 40 }} />
                    </ScrollView>
                </SafeAreaView>
            </Modal>
        </SafeAreaView >
    );
}

// ==================== Markdown 渲染样式 ====================
// 这些样式控制 Markdown 预览模式下各元素的外观
const markdownStyles = StyleSheet.create({
    body: {
        fontSize: 16,
        lineHeight: 26,
        color: '#4A4A4A',
    },
    heading1: {
        fontSize: 26,
        fontWeight: '800',
        color: '#1C1C1E',
        marginTop: 16,
        marginBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5EA',
        paddingBottom: 8,
    },
    heading2: {
        fontSize: 22,
        fontWeight: '700',
        color: '#1C1C1E',
        marginTop: 14,
        marginBottom: 6,
    },
    heading3: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginTop: 12,
        marginBottom: 4,
    },
    strong: {
        fontWeight: '700',
        color: '#1C1C1E',
    },
    em: {
        fontStyle: 'italic',
        color: '#555',
    },
    s: {
        textDecorationLine: 'line-through',
        color: '#999',
    },
    blockquote: {
        backgroundColor: '#F7F5F2',
        borderLeftWidth: 4,
        borderLeftColor: '#D9C8B0',
        paddingHorizontal: 14,
        paddingVertical: 10,
        marginVertical: 8,
        borderRadius: 4,
    },
    code_inline: {
        backgroundColor: '#F0F0F5',
        color: '#D63384',
        fontSize: 14,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    code_block: {
        backgroundColor: '#F5F5F5',
        padding: 12,
        borderRadius: 8,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        fontSize: 13,
        lineHeight: 20,
        marginVertical: 8,
    },
    fence: {
        backgroundColor: '#F5F5F5',
        padding: 12,
        borderRadius: 8,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        fontSize: 13,
        lineHeight: 20,
        marginVertical: 8,
    },
    list_item: {
        flexDirection: 'row',
        marginVertical: 3,
        alignItems: 'flex-start',
    },
    bullet_list: {
        marginVertical: 4,
    },
    bullet_list_icon: {
        fontSize: 16,
        lineHeight: 26,
        marginRight: 8,
        color: '#4A4A4A',
    },
    ordered_list: {
        marginVertical: 4,
    },
    ordered_list_icon: {
        fontSize: 16,
        lineHeight: 26,
        marginRight: 8,
        color: '#4A4A4A',
    },
    hr: {
        backgroundColor: '#E5E5EA',
        height: 1,
        marginVertical: 16,
    },
    link: {
        color: '#007AFF',
        textDecorationLine: 'underline',
    },
});

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
    },
    editorContainer: {
        marginTop: 10,
        minHeight: 200, // Ensure there is always tap space
        paddingBottom: 40,
    },
    editorInput: {
        fontSize: 16,
        lineHeight: 26,
        color: '#4A4A4A',
        minHeight: 120, // To give a comfortable initial area
    },
    addBlockArea: {
        minHeight: 80,
        justifyContent: 'flex-start',
        paddingTop: 12,
    },
    addBlockText: {
        fontSize: 16,
        color: '#C7C7CC',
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
    // 迭代历史样式
    iterationContainer: {
        marginTop: 24,
        marginBottom: 20,
    },
    iterationHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    iterationHeaderText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#8D9EA5',
        marginLeft: 6,
    },
    iterationCard: {
        flexDirection: 'row',
        marginBottom: 0,
    },
    timelineTrack: {
        width: 24,
        alignItems: 'center',
    },
    timelineDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#FF9500',
        marginTop: 4,
    },
    timelineLine: {
        width: 2,
        flex: 1,
        backgroundColor: '#F0E6D6',
        marginTop: 4,
    },
    iterationContent: {
        flex: 1,
        backgroundColor: '#FAFAF8',
        borderRadius: 12,
        padding: 14,
        marginLeft: 8,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#F0EDE8',
    },
    iterationMeta: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    iterationDate: {
        fontSize: 12,
        color: '#8D9EA5',
        fontWeight: '500',
    },
    iterationVersion: {
        fontSize: 11,
        color: '#FF9500',
        fontWeight: '700',
        backgroundColor: '#FFF5E6',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
    },
    iterationTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#4A4A4A',
        marginBottom: 4,
    },
    iterationText: {
        fontSize: 14,
        lineHeight: 20,
        color: '#6B6B6B',
    },
    iterationImages: {
        marginTop: 8,
    },
    iterationThumb: {
        width: 56,
        height: 56,
        borderRadius: 8,
        marginRight: 6,
    },
    // 迭代详情 Modal 样式
    iterationDetailContainer: {
        flex: 1,
        backgroundColor: '#FFF',
    },
    iterationDetailHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    iterationDetailBadge: {
        backgroundColor: '#FFF5E6',
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 16,
    },
    iterationDetailBadgeText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FF9500',
    },
    iterationDetailScroll: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    iterationDetailTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#333',
        marginBottom: 16,
        lineHeight: 32,
    },
    iterationDetailText: {
        fontSize: 16,
        lineHeight: 26,
        color: '#4A4A4A',
    },
    iterationDetailEmpty: {
        fontSize: 15,
        color: '#BBB',
        fontStyle: 'italic',
        marginTop: 10,
    },
    iterationDetailImages: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 20,
        gap: 8,
    },
    iterationDetailImageWrap: {
        borderRadius: 10,
        overflow: 'hidden',
    },
    iterationDetailImage: {
        width: (width - 56) / 3,
        height: (width - 56) / 3,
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

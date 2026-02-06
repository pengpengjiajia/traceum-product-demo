import React, { useState, useEffect, useLayoutEffect, useCallback } from 'react';
import { View, Text, TextInput, Switch, StyleSheet, TouchableOpacity, ScrollView, Alert, Image, SafeAreaView, LayoutAnimation, Platform, UIManager, Modal, FlatList, Dimensions, PanResponder, Animated } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { captureRef } from 'react-native-view-shot';
import { calculateItemMetrics } from '../utils/itemHelper';
import { getMentionsByItemId, getCategoriesWithItems, insertItem, addGoalMilestone, getItemLogs, updateItemLog, deleteItemLog, insertThought, updateThought, deleteNode, createLink, deleteLink, getBacklinks } from '../database';
import ContextPicker from './components/ContextPicker';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const COLORS = {
    background: '#F7F5F2',
    inputBg: '#FFF',
    border: '#E0E0E0',
    primaryText: '#4A4A4A',
    secondaryText: '#8D9EA5',
    accent: '#9AADBC',
    delete: '#D4A5A5',
    highlight: '#D9C8B0',
};

const ImageCropModal = ({ visible, imageUri, onClose, onConfirm }) => {
    const screenWidth = Dimensions.get('window').width;
    const cropSize = screenWidth; // Full width square crop

    // Ref to capture the crop view
    const viewRef = React.useRef();

    // Animated Values
    const scale = React.useRef(new Animated.Value(1)).current;
    const translateX = React.useRef(new Animated.Value(0)).current;
    const translateY = React.useRef(new Animated.Value(0)).current;

    // Gesture State references for continuity
    const gestureValues = React.useRef({
        scale: 1,
        lastScale: 1,
        x: 0,
        y: 0,
        lastX: 0,
        lastY: 0,
        initialDistance: 0,
    });

    const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
    const [initialRenderSize, setInitialRenderSize] = useState({ width: cropSize, height: cropSize });

    useEffect(() => {
        if (imageUri) {
            Image.getSize(imageUri, (w, h) => {
                setImageSize({ width: w, height: h });
                // Calculate initial fit dimensions (contain)
                const aspectRatio = w / h;
                let initW = cropSize;
                let initH = cropSize;
                if (aspectRatio > 1) {
                    initW = cropSize;
                    initH = cropSize / aspectRatio;
                } else {
                    initH = cropSize;
                    initW = cropSize * aspectRatio;
                }
                setInitialRenderSize({ width: initW, height: initH });

                // Reset transforms
                scale.setValue(1);
                translateX.setValue(0);
                translateY.setValue(0);
                gestureValues.current = {
                    scale: 1, lastScale: 1, x: 0, y: 0, lastX: 0, lastY: 0, initialDistance: 0
                };
            });
        }
    }, [imageUri]);

    const calcDistance = (x1, y1, x2, y2) => {
        const dx = x1 - x2;
        const dy = y1 - y2;
        return Math.sqrt(dx * dx + dy * dy);
    };

    const panResponder = React.useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderGrant: (evt) => {
                if (evt.nativeEvent.touches.length === 2) {
                    const t1 = evt.nativeEvent.touches[0];
                    const t2 = evt.nativeEvent.touches[1];
                    gestureValues.current.initialDistance = calcDistance(t1.pageX, t1.pageY, t2.pageX, t2.pageY);
                }
            },
            onPanResponderMove: (evt, gestureState) => {
                if (evt.nativeEvent.touches.length === 1) {
                    // Pan
                    const newX = gestureValues.current.lastX + gestureState.dx;
                    const newY = gestureValues.current.lastY + gestureState.dy;
                    gestureValues.current.x = newX;
                    gestureValues.current.y = newY;
                    translateX.setValue(newX);
                    translateY.setValue(newY);
                } else if (evt.nativeEvent.touches.length === 2) {
                    // Pinch
                    const t1 = evt.nativeEvent.touches[0];
                    const t2 = evt.nativeEvent.touches[1];
                    const dist = calcDistance(t1.pageX, t1.pageY, t2.pageX, t2.pageY);
                    if (gestureValues.current.initialDistance > 0) {
                        const factor = dist / gestureValues.current.initialDistance;
                        const newScale = gestureValues.current.lastScale * factor;
                        // Limit minimum scale generally, but allow some freedom
                        const constrainedScale = Math.max(0.1, newScale);
                        gestureValues.current.scale = constrainedScale;
                        scale.setValue(constrainedScale);
                    }
                }
            },
            onPanResponderRelease: (evt, gestureState) => {
                // If single finger pan ended
                if (evt.nativeEvent.touches.length === 0) {
                    gestureValues.current.lastX = gestureValues.current.x;
                    gestureValues.current.lastY = gestureValues.current.y;
                    gestureValues.current.lastScale = gestureValues.current.scale;
                }
            },
            onPanResponderTerminate: () => {
                // Usually commit
            }
        })
    ).current;

    if (!imageUri) return null;

    const handleConfirm = async () => {
        try {
            const resultUri = await captureRef(viewRef, {
                format: 'jpg',
                quality: 0.9,
                result: 'tmpfile'
            });
            onConfirm(resultUri);
        } catch (error) {
            console.log("Crop failed", error);
            Alert.alert("裁剪失败", "请重试");
        }
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 16, zIndex: 10 }}>
                    <TouchableOpacity onPress={onClose}><Text style={{ color: '#FFF', fontSize: 18 }}>取消</Text></TouchableOpacity>
                    <Text style={{ color: '#FFF', fontSize: 18, fontWeight: 'bold' }}>自由裁剪</Text>
                    <TouchableOpacity onPress={handleConfirm}><Text style={{ color: '#FFD700', fontSize: 18 }}>完成</Text></TouchableOpacity>
                </View>

                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    {/* The Capture Container */}
                    <View
                        ref={viewRef}
                        style={{
                            width: cropSize,
                            height: cropSize,
                            overflow: 'hidden',
                            backgroundColor: '#FFF'
                        }}
                        {...panResponder.panHandlers}
                    >
                        <Animated.Image
                            source={{ uri: imageUri }}
                            style={{
                                width: initialRenderSize.width,
                                height: initialRenderSize.height,
                                // Center initially
                                marginLeft: (cropSize - initialRenderSize.width) / 2,
                                marginTop: (cropSize - initialRenderSize.height) / 2,
                                transform: [
                                    { translateX: translateX },
                                    { translateY: translateY },
                                    { scale: scale }
                                ]
                            }}
                            resizeMode="contain"
                        />
                    </View>
                    <Text style={{ color: '#999', marginTop: 20 }}>单指拖动，双指缩放</Text>
                </View>
            </SafeAreaView>
        </Modal>
    );
};

const toggleTag = (currentTags, setTags, tag) => {
    if (currentTags.includes(tag)) {
        setTags(currentTags.filter(t => t !== tag));
    } else {
        setTags([...currentTags, tag]);
    }
};

const addCustomTag = (setTags) => {
    Alert.prompt(
        '新建标签',
        '请输入标签名称',
        [
            { text: '取消', style: 'cancel' },
            {
                text: '添加',
                onPress: (text) => {
                    const newTag = text.trim();
                    if (newTag) {
                        setTags(prev => [...prev, newTag]);
                    }
                }
            }
        ],
        'plain-text'
    );
};

const TagSection = ({ label, placeholder, textValue, setTextValue, tags, setTags, presets }) => {
    // Merge presets and current tags to show all relevant options, ensuring unique
    // Presets first, then any custom tags that are currently selected but not in presets
    const visibleTags = [...presets];
    tags.forEach(t => {
        if (!visibleTags.includes(t)) visibleTags.push(t);
    });

    return (
        <View style={styles.formGroup}>
            <Text style={styles.reflectionLabel}>{label}</Text>

            <View style={styles.tagContainer}>
                {visibleTags.map(tag => {
                    const isSelected = tags.includes(tag);
                    return (
                        <TouchableOpacity
                            key={tag}
                            style={[styles.tagButton, isSelected && styles.tagButtonSelected]}
                            onPress={() => toggleTag(tags, setTags, tag)}
                        >
                            <Text style={[styles.tagText, isSelected && styles.tagTextSelected]}>{tag}</Text>
                        </TouchableOpacity>
                    );
                })}
                <TouchableOpacity
                    style={[styles.tagButton, styles.addTagButton]}
                    onPress={() => addCustomTag(setTags)}
                >
                    <Text style={[styles.tagText, { color: COLORS.secondaryText }]}>+ 自定义</Text>
                </TouchableOpacity>
            </View>

            <TextInput
                style={styles.reflectionInput}
                placeholder={placeholder}
                placeholderTextColor={COLORS.secondaryText + '80'}
                value={textValue}
                onChangeText={setTextValue}
                multiline
                numberOfLines={2}
            />
        </View>
    );
};

export default function AddItemScreen({ route, navigation }) {
    const { onSave, onDelete, item, categoryTitle } = route.params || {};
    const initialStatus = item?.status;

    const [isBasicInfoExpanded, setIsBasicInfoExpanded] = useState(!item);

    const [name, setName] = useState(item?.title || '');
    const [image, setImage] = useState(item?.image || null);
    // --- Context & Task Mode State (Unified Gravity System) ---
    const [mode, setMode] = useState('item'); // 'item' | 'task'
    const [context, setContext] = useState(null); // { type, id, title }
    const [isContextPickerVisible, setIsContextPickerVisible] = useState(false);
    const [taskDate, setTaskDate] = useState(new Date().toISOString().split('T')[0]);

    const [date, setDate] = useState(item?.date || '');
    const [price, setPrice] = useState(item?.price || '');
    // Replace old status logic with direct status state
    const [status, setStatus] = useState(item?.status || '正在使用');

    // Category Picker State for Wishlist -> Purchased flow
    const [categories, setCategories] = useState([]);
    const [isCategoryPickerVisible, setCategoryPickerVisible] = useState(false);
    const targetCategoryIdRef = React.useRef(null);
    useEffect(() => {
        getCategoriesWithItems().then(cats => setCategories(cats));
    }, []);
    // statusHistory format: [{ status: '冷落期', date: '2023-01-01' }, { status: '正在使用', date: '2023-05-01' }, ...]
    const [statusHistory, setStatusHistory] = useState(item?.statusHistory || []);
    const [dailyCost, setDailyCost] = useState(null);
    const [heldDays, setHeldDays] = useState(null); // 新增：持有天数
    const [biography, setBiography] = useState(item?.biography || []);
    const [autoLogs, setAutoLogs] = useState([]); // Auto-generated logs

    useEffect(() => {
        if (item?.id) {
            getItemLogs(item.id).then(logs => setAutoLogs(logs || []));
        }
    }, [item?.id]);
    // 新增：记录图片的宽高比 (默认为 1，即正方形)
    const [imageRatio, setImageRatio] = useState(1);

    // 新增：日记提及
    const [mentionedDiaries, setMentionedDiaries] = useState([]);

    // 新增：初心与期待
    const [purchaseReason, setPurchaseReason] = useState(item?.purchaseReason || '');
    const [expectedValue, setExpectedValue] = useState(item?.expectedValue || '');
    // New: Structured Tags
    const [purchaseTags, setPurchaseTags] = useState(item?.purchaseTags || []);
    const [expectedTags, setExpectedTags] = useState(item?.expectedTags || []);

    // Cooling-off Period State
    const [coolingOffDate, setCoolingOffDate] = useState(item?.cooling_off_date || null);
    const [isCoolingOffEnabled, setIsCoolingOffEnabled] = useState(!!item?.cooling_off_date);

    // Helper to set cooling off days
    const handleSetCoolingOff = (days) => {
        if (days === 0) {
            setCoolingOffDate(null);
            return;
        }
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + days);
        const dateStr = targetDate.toISOString().split('T')[0];
        setCoolingOffDate(dateStr);
    };

    // Crop Modal State
    const [isCropModalVisible, setIsCropModalVisible] = useState(false);
    const [tempImageUri, setTempImageUri] = useState(null);

    useFocusEffect(
        useCallback(() => {
            if (item?.id) {
                // Fetch both legacy mentions (diary_mentions table) and new neural links (links table)
                Promise.all([
                    // Legacy mentions mostly migrated, but we check backlinks from unified thoughts
                    getBacklinks(item.id)
                ]).then(([linkedBacklinks]) => {
                    setMentionedDiaries(linkedBacklinks);
                });
            }
        }, [item?.id])
    );

    // Refs for form data to access in stable handleSubmit without re-running effect
    const nameRef = React.useRef(name);
    const dateRef = React.useRef(date);
    const priceRef = React.useRef(price);
    const statusRef = React.useRef(status);
    const biographyRef = React.useRef(biography);
    const imageRef = React.useRef(image);
    const statusHistoryRef = React.useRef(statusHistory);
    const purchaseReasonRef = React.useRef(purchaseReason);
    const expectedValueRef = React.useRef(expectedValue);
    const purchaseTagsRef = React.useRef(purchaseTags);
    const expectedTagsRef = React.useRef(expectedTags);
    const modeRef = React.useRef(mode);
    const contextRef = React.useRef(context);
    const taskDateRef = React.useRef(taskDate);

    // Sync refs
    useEffect(() => { nameRef.current = name; }, [name]);
    useEffect(() => { dateRef.current = date; }, [date]);
    useEffect(() => { priceRef.current = price; }, [price]);
    useEffect(() => { statusRef.current = status; }, [status]);
    useEffect(() => { biographyRef.current = biography; }, [biography]);
    useEffect(() => { imageRef.current = image; }, [image]);
    useEffect(() => { statusHistoryRef.current = statusHistory; }, [statusHistory]);
    useEffect(() => { purchaseReasonRef.current = purchaseReason; }, [purchaseReason]);
    useEffect(() => { expectedValueRef.current = expectedValue; }, [expectedValue]);
    useEffect(() => { purchaseTagsRef.current = purchaseTags; }, [purchaseTags]);
    useEffect(() => { expectedTagsRef.current = expectedTags; }, [expectedTags]);
    useEffect(() => { modeRef.current = mode; }, [mode]);
    useEffect(() => { contextRef.current = context; }, [context]);
    useEffect(() => { taskDateRef.current = taskDate; }, [taskDate]);

    useEffect(() => {
        // 只要有日期就计算持有天数，有价格才计算成本
        if (date) calculateHoldingCost(price, date);
        else {
            setDailyCost(null);
            setHeldDays(null);
        }
    }, [price, date]);

    // 新增：自动获取图片宽高比，确保显示时不被裁切
    useEffect(() => {
        if (image) {
            Image.getSize(image, (width, height) => {
                const ratio = width / height;
                setImageRatio(ratio);
            }, (error) => {
                console.log('获取图片尺寸失败:', error);
                setImageRatio(1);
            });
        }
    }, [image]);

    // Stable Header Input Component
    const HeaderTitleInput = React.useMemo(() => {
        return ({ initialName, onNameChange, placeholder }) => {
            return (
                <TextInput
                    style={{
                        fontSize: 17,
                        fontWeight: '600',
                        color: COLORS.primaryText,
                        minWidth: 150,
                        textAlign: 'center'
                    }}
                    placeholder={placeholder}
                    placeholderTextColor={COLORS.secondaryText}
                    defaultValue={initialName}
                    onChangeText={(text) => {
                        onNameChange(text);
                    }}
                    returnKeyType="done"
                />
            );
        };
    }, []);

    const saveData = useCallback(() => {
        const currentName = nameRef.current?.trim();
        if (!currentName) return;

        const newItem = {
            id: item?.id,
            title: currentName,
            image: imageRef.current,
            date: dateRef.current,
            price: priceRef.current,
            status: statusRef.current,
            biography: biographyRef.current,
            statusHistory: statusHistoryRef.current,
            purchaseReason: purchaseReasonRef.current,
            expectedValue: expectedValueRef.current,
            purchaseTags: purchaseTagsRef.current,
            expectedTags: expectedTagsRef.current,
            cooling_off_date: isCoolingOffEnabled ? coolingOffDate : null,
            categoryId: targetCategoryIdRef.current,
        };

        if (onSave) {
            onSave(newItem);
        }
    }, [item, onSave, isCoolingOffEnabled, coolingOffDate]);

    // Auto-Save for Edit Mode
    useEffect(() => {
        if (!item) return; // Only for Edit Mode

        const unsubscribe = navigation.addListener('beforeRemove', (e) => {
            saveData();
        });

        return unsubscribe;
    }, [navigation, item, saveData]);

    const handleSubmit = async () => {
        const currentName = nameRef.current;
        const currentMode = modeRef.current;

        if (!currentName) {
            Alert.alert('提示', currentMode === 'task' ? '请填写行动名称' : '请至少填写物品名称');
            return;
        }

        if (currentMode === 'task') {
            const currentContext = contextRef.current;
            const currentTaskDate = taskDateRef.current;

            if (!currentContext) {
                Alert.alert('提示', '请先选择关联的目标或项目');
                setIsContextPickerVisible(true);
                return;
            }

            try {
                const planId = currentContext.id;
                const rootVisionId = currentContext.rootId || (currentContext.type === 'vision' ? currentContext.id : null);

                await addGoalMilestone(
                    planId,
                    currentName,
                    currentTaskDate,
                    null, // startDate
                    null, // endDate
                    'checklist', // type for Task
                    rootVisionId
                );

                Alert.alert('成功', '行动已创建');
                navigation.goBack();
            } catch (error) {
                console.error("Task creation failed", error);
                Alert.alert('错误', '创建行动失败');
            }
            return;
        }

        // Item Logic (Manual Save for New Item)
        saveData();
        navigation.goBack();
    };

    // --- Header Configuration ---
    useLayoutEffect(() => {
        navigation.setOptions({
            headerTitle: item ? '编辑物品' : '添加物品',
            headerRight: () => (
                item ? null : (
                    <TouchableOpacity onPress={handleSubmit} style={{ marginRight: 10 }}>
                        <Text style={{ color: COLORS.accent, fontSize: 16, fontWeight: '600' }}>保存</Text>
                    </TouchableOpacity>
                )
            ),
        });
    }, [navigation, item, handleSubmit]);

    const calculateHoldingCost = (priceVal, dateVal) => {
        const { heldDays: days, dailyCost: cost } = calculateItemMetrics(priceVal, dateVal, statusHistory, status);
        setHeldDays(days);
        setDailyCost(cost);
    };

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false, // 禁用系统编辑，使用自定义裁剪
            quality: 1,
        });
        if (!result.canceled) {
            setTempImageUri(result.assets[0].uri);
            setIsCropModalVisible(true);
        }
    };

    const takePhoto = async () => {
        // Request camera permissions first if needed (Expo usually handles this, but good to keep in mind)
        const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

        if (permissionResult.granted === false) {
            Alert.alert("需要权限", "请允许访问相机以拍摄照片");
            return;
        }

        let result = await ImagePicker.launchCameraAsync({
            allowsEditing: false, // 禁用系统编辑，使用自定义裁剪
            quality: 1,
        });

        if (!result.canceled) {
            setTempImageUri(result.assets[0].uri);
            setIsCropModalVisible(true);
        }
    };

    const handleAddImage = () => {
        Alert.alert(
            "上传照片",
            "请选择方式",
            [
                { text: "拍摄", onPress: takePhoto },
                { text: "从相册选择", onPress: pickImage },
                { text: "取消", style: "cancel" }
            ]
        );
    };

    const toggleBasicInfo = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setIsBasicInfoExpanded(!isBasicInfoExpanded);
    };

    const handleStatusChange = (newStatus) => {
        // 1. Farewell Logic (告别)
        if (newStatus === '告别') {
            if (status === '告别') return; // Already in farewell

            const today = new Date().toISOString().split('T')[0];
            Alert.prompt(
                '确认告别?',
                '真的不再使用该物品了吗？\n请确认告别的时间：',
                [
                    { text: '取消', style: 'cancel' },
                    {
                        text: '确认告别',
                        onPress: (dateText) => {
                            // Update Status & History
                            setStatus('告别');
                            setStatusHistory(prev => [...prev, { status: '告别', date: dateText }]);

                            // Invite to Bio
                            setTimeout(() => {
                                Alert.alert(
                                    '👋 告别时刻',
                                    '已确认告别，是否要最后记录下该物品最后的模样?',
                                    [
                                        { text: '否', style: 'cancel' },
                                        { text: '去记录', onPress: goToAddBio }
                                    ]
                                );
                            }, 500);
                        }
                    }
                ],
                'plain-text',
                today
            );
            return;
        }

        // 2. Tracked Switch Logic (In Use <-> Dusty)
        // If switching between tracked statuses (Dusty <-> In Use)
        const isTrackedSwitch = (newStatus === '冷落期' && status === '正在使用') ||
            (newStatus === '正在使用' && status === '冷落期');

        if (isTrackedSwitch) {
            const today = new Date().toISOString().split('T')[0];
            const promptTitle = newStatus === '冷落期' ? '进入落灰期' : '再次使用';
            const promptMessage = newStatus === '冷落期' ? '请填写开始落灰的时间' : '请填写再次开始使用的时间';

            Alert.prompt(
                promptTitle,
                promptMessage,
                [
                    { text: '取消', style: 'cancel' },
                    {
                        text: '确定',
                        onPress: (dateText) => {
                            setStatus(newStatus);
                            setStatusHistory(prev => [...prev, { status: newStatus, date: dateText }]);
                        }
                    }
                ],
                'plain-text',
                today
            );
            return;
        }

        // 3. Fallback for other cases (e.g. initial set or non-tracked switches if any)
        if (newStatus !== status) {
            setStatus(newStatus);
        }
    };

    const handleDelete = () => {
        Alert.alert(
            '删除物品',
            '确定要删除这个物品吗？操作无法撤销。',
            [
                { text: '取消', style: 'cancel' },
                {
                    text: '确定删除',
                    style: 'destructive',
                    onPress: () => {
                        if (onDelete) {
                            onDelete();
                            navigation.goBack();
                        }
                    }
                }
            ]
        );
    };

    const goToAddBio = () => {
        navigation.navigate('BioDetail', {
            onSave: async (newBioItem) => {
                if (item?.id) {
                    // Existing Item: Save as Diary + Link
                    if (item?.id) {
                        // Existing Item: Save as Thought (Node) + Link to Item
                        try {
                            const thoughtId = await insertThought(newBioItem.title || '物品小记', newBioItem.content, newBioItem.date, newBioItem.images);
                            // Explicit Link: Thought -> Item
                            await createLink(thoughtId, 'thought', item.id, 'item');

                            // Refresh
                            const mentions = await getBacklinks(item.id);
                            setMentionedDiaries(mentions);
                        } catch (e) {
                            console.error("Failed to add thought note", e);
                            Alert.alert("保存失败", "无法创建记录");
                        }
                    }
                } else {
                    // New Item (Draft): Local State
                    setBiography(prev => [newBioItem, ...prev]);
                }
            }
        });
    };

    const goToEditBio = (bioItem) => {
        navigation.navigate('BioDetail', {
            bioItem,
            onSave: async (updatedBioItem) => {
                if (bioItem.source === 'auto') {
                    // Update Auto Log
                    await updateItemLog(updatedBioItem.id, updatedBioItem.content, updatedBioItem.date, updatedBioItem.images, updatedBioItem.title);
                    const logs = await getItemLogs(item.id);
                    setAutoLogs(logs || []);
                    return;
                }

                if (bioItem.source === 'diary' || bioItem.source === 'thought') {
                    // Update Thought
                    try {
                        // updateThought(id, title, content, date, images)
                        // Note: old diary might not have title, use fallback
                        await updateThought(bioItem.id, updatedBioItem.title || '物品小记', updatedBioItem.content, updatedBioItem.date, updatedBioItem.images);

                        const mentions = await getBacklinks(item.id);
                        setMentionedDiaries(mentions);
                    } catch (e) {
                        console.error("Failed to update thought", e);
                    }
                    return;
                }

                setBiography(prev => prev.map(item => item.id === updatedBioItem.id ? updatedBioItem : item));
            },
            onDelete: async (bioId) => {
                if (bioItem.source === 'auto') {
                    await deleteItemLog(bioId);
                    const logs = await getItemLogs(item.id);
                    setAutoLogs(logs || []);
                    return;
                }
                if (bioItem.source === 'diary' || bioItem.source === 'thought') {
                    try {
                        await deleteNode(bioId); // unified delete
                        const mentions = await getBacklinks(item.id);
                        setMentionedDiaries(mentions);
                    } catch (e) {
                        console.error("Failed to delete thought", e);
                    }
                    return;
                }
                setBiography(prev => prev.filter(item => item.id !== bioId));
            }
        });
    };



    const combinedNotes = React.useMemo(() => {
        const bios = biography.map(b => ({ ...b, source: 'user' }));
        const autos = autoLogs.map(l => ({
            id: l.id,
            date: l.date,
            content: l.content,
            source: 'auto',
            emotion: null,
            images: []
        }));
        // Merge mentionedDiaries (Linked Thoughts/Diaries)
        const mentions = mentionedDiaries.map(d => ({
            ...d,
            source: d.type || 'thought' // 'diary' or 'thought' or 'node'
        }));

        // Deduplicate by ID just in case
        const allItems = [...bios, ...autos, ...mentions];
        const uniqueItems = [];
        const seenIds = new Set();

        for (const item of allItems) {
            if (item.id && seenIds.has(item.id)) continue;
            if (item.id) seenIds.add(item.id);
            uniqueItems.push(item);
        }

        return uniqueItems.sort((a, b) => new Date(b.date) - new Date(a.date));
    }, [biography, autoLogs, mentionedDiaries]);

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
            <ScrollView contentContainerStyle={styles.container}>

                {/* 0. Segmented Control */}
                {!item && (
                    <View style={styles.segmentedControl}>
                        <TouchableOpacity
                            style={[styles.segmentBtn, mode === 'item' && styles.segmentBtnActive]}
                            onPress={() => setMode('item')}
                        >
                            <Text style={[styles.segmentText, mode === 'item' && styles.segmentTextActive]}>物品 (Inbox)</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.segmentBtn, mode === 'task' && styles.segmentBtnActive]}
                            onPress={() => setMode('task')}
                        >
                            <Text style={[styles.segmentText, mode === 'task' && styles.segmentTextActive]}>行动 (Action)</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* 1. 物品/任务名称 (Shared) */}
                <View style={styles.nameInputContainer}>

                    <TextInput
                        style={styles.nameHeaderInput} // Reusing/Updating style
                        placeholder={mode === 'task' ? "输入行动名称" : "输入物品名称"}
                        placeholderTextColor={COLORS.secondaryText}
                        value={name}
                        onChangeText={(text) => {
                            nameRef.current = text;
                            setName(text);
                        }}
                        returnKeyType="done"
                    />
                </View>

                {/* Task UI */}
                {mode === 'task' && (
                    <View style={styles.card}>
                        {/* Context Link */}
                        <TouchableOpacity
                            style={styles.actionRow}
                            onPress={() => setIsContextPickerVisible(true)}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Ionicons name="link-outline" size={20} color={COLORS.accent} />
                                <Text style={styles.actionLabel}>关联目标</Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Text style={[styles.actionValue, { color: context ? COLORS.accent : '#8E8E93' }]}>
                                    {context ? context.title : '无 (Inbox)'}
                                </Text>
                                <Ionicons name="chevron-forward" size={16} color={COLORS.secondaryText} />
                            </View>
                        </TouchableOpacity>

                        {/* Date */}
                        <View style={[styles.actionRow, { borderBottomWidth: 0 }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Ionicons name="calendar-outline" size={20} color={COLORS.accent} />
                                <Text style={styles.actionLabel}>截止日期</Text>
                            </View>
                            <TextInput
                                style={[styles.actionValue, { textAlign: 'right', minWidth: 100 }]}
                                value={taskDate}
                                onChangeText={setTaskDate}
                                placeholder="YYYY-MM-DD"
                                keyboardType="number-pad"
                            />
                        </View>

                        <ContextPicker
                            visible={isContextPickerVisible}
                            onClose={() => setIsContextPickerVisible(false)}
                            onSelect={setContext}
                            selectedId={context?.id}
                        />
                    </View>
                )}

                {/* Item UI (Conditional) */}
                {mode === 'item' && (
                    <>
                        {/* 2. 图片 (Image) */}
                        {/* 正方形裁剪后正方形显示 */}
                        <TouchableOpacity
                            style={[styles.imagePicker, { aspectRatio: 1 }]}
                            onPress={handleAddImage}
                        >
                            {image ? (
                                <Image source={{ uri: image }} style={styles.imagePreview} />
                            ) : (
                                <View style={styles.placeholder}>
                                    <Text style={styles.plusIcon}>+</Text>
                                    <Text style={styles.placeholderText}>上传照片</Text>
                                </View>
                            )}
                        </TouchableOpacity>

                        {/* 3. 物品状态 (Item Status) - Always Visible */}
                        <View style={styles.card}>
                            <Text style={styles.label}>物品状态</Text>
                            <View style={styles.statusContainer}>
                                {(initialStatus === '待购买' || status === '待购买') ? (
                                    // Wishlist Mode
                                    [
                                        { key: '待购买', label: '🛒 未购买', color: '#FFF' },
                                        { key: '已购买', label: '✅ 已购买', color: '#E8F5E9' }
                                    ].map((option) => (
                                        <TouchableOpacity
                                            key={option.key}
                                            style={[
                                                styles.statusButton,
                                                { backgroundColor: option.color },
                                                status === option.key && styles.statusButtonSelected
                                            ]}
                                            onPress={() => {
                                                if (option.key === '已购买') {
                                                    if (!date) {
                                                        setDate(new Date().toISOString().split('T')[0]);
                                                    }
                                                    setCategoryPickerVisible(true);
                                                } else {
                                                    setStatus('待购买');
                                                }
                                            }}
                                        >
                                            <Text style={[
                                                styles.statusText,
                                                status === option.key && styles.statusTextSelected
                                            ]}>{option.label}</Text>
                                        </TouchableOpacity>
                                    ))
                                ) : (
                                    // Standard Mode
                                    [
                                        { key: '正在使用', label: '✨ 使用中', color: '#FFF' },
                                        { key: '冷落期', label: '🍂 落灰期', color: '#F5F5F5' },
                                        { key: '告别', label: '👋 告别', color: '#F3E5AB' }
                                    ].map((option) => (
                                        <TouchableOpacity
                                            key={option.key}
                                            style={[
                                                styles.statusButton,
                                                { backgroundColor: option.color },
                                                status === option.key && styles.statusButtonSelected
                                            ]}
                                            onPress={() => handleStatusChange(option.key)}
                                        >
                                            <Text style={[
                                                styles.statusText,
                                                status === option.key && styles.statusTextSelected
                                            ]}>{option.label}</Text>
                                        </TouchableOpacity>
                                    ))
                                )}
                            </View>
                            <Text style={styles.statusHint}>
                                {status === '正在使用' && '物品崭新光亮，发挥价值中'}
                                {status === '冷落期' && '稍显陈旧，暂时被遗忘'}
                                {status === '告别' && '变成一张泛黄的旧照片，封存回忆'}
                            </Text>
                        </View>

                        {/* 4. 基本信息卡片 (Collapsible) */}
                        <View style={styles.card}>
                            <TouchableOpacity
                                onPress={toggleBasicInfo}
                                style={{
                                    flexDirection: 'row',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginBottom: isBasicInfoExpanded ? 15 : 0 // Add margin only when expanded
                                }}
                            >
                                <Text style={[styles.label, { marginBottom: 0 }]}>详细信息</Text>
                                <Ionicons
                                    name={isBasicInfoExpanded ? "chevron-up" : "chevron-down"}
                                    size={20}
                                    color={COLORS.secondaryText}
                                />
                            </TouchableOpacity>

                            {isBasicInfoExpanded && (
                                <View>
                                    {/* Conditional Rendering for Date and Price - Hide if '待购买' */}
                                    {status !== '待购买' && (
                                        <>
                                            <View style={styles.formGroup}>
                                                <Text style={styles.label}>开始使用</Text>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="YYYY-MM-DD"
                                                    placeholderTextColor={COLORS.secondaryText}
                                                    value={date}
                                                    onChangeText={(text) => {
                                                        // Auto-format YYYY-MM-DD
                                                        const cleanText = text.replace(/[^0-9]/g, '');
                                                        let formatted = cleanText;
                                                        if (cleanText.length > 4) {
                                                            formatted = cleanText.slice(0, 4) + '-' + cleanText.slice(4);
                                                        }
                                                        if (cleanText.length > 6) {
                                                            formatted = formatted.slice(0, 7) + '-' + formatted.slice(7);
                                                        }
                                                        // Limit length
                                                        if (formatted.length > 10) formatted = formatted.slice(0, 10);

                                                        setDate(formatted);
                                                    }}
                                                    keyboardType="number-pad"
                                                    maxLength={10}
                                                />
                                            </View>

                                            <View style={styles.formGroup}>
                                                <Text style={styles.label}>购买价格 (元)</Text>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="0.00"
                                                    placeholderTextColor={COLORS.secondaryText}
                                                    keyboardType="numeric"
                                                    value={price}
                                                    onChangeText={setPrice}
                                                />
                                                {(dailyCost || heldDays) && (
                                                    <View style={styles.costContainer}>
                                                        {heldDays && (
                                                            <>
                                                                <Text style={styles.costLabel}>已持有</Text>
                                                                <Text style={[styles.costValue, { marginRight: 15 }]}>{heldDays} 天</Text>
                                                                {/* 如果也有价格信息，再加一个分隔竖线或者空格 */}
                                                            </>
                                                        )}
                                                        {dailyCost && (
                                                            <>
                                                                <Text style={styles.costLabel}>日均</Text>
                                                                <Text style={styles.costValue}>{dailyCost} 元</Text>
                                                            </>
                                                        )}
                                                    </View>
                                                )}
                                            </View>

                                            {/* --- Dynamic Status History Iteration --- */}

                                            {/* 1. Base Period (Start Use -> First History Event or Today) */}
                                            {date && (
                                                <View style={styles.formGroup}>
                                                    <Text style={styles.label}>使用期</Text>
                                                    <View style={[styles.input, { borderBottomWidth: 0, paddingVertical: 0, flexDirection: 'row', alignItems: 'center' }]}>
                                                        <Text style={{ fontSize: 16, color: COLORS.primaryText, paddingVertical: 8 }}>
                                                            {date} ~{' '}
                                                        </Text>
                                                        <Text style={{ fontSize: 16, color: COLORS.primaryText, paddingVertical: 8 }}>
                                                            {statusHistory.length > 0 ? statusHistory[0].date : new Date().toISOString().split('T')[0]}
                                                        </Text>
                                                    </View>
                                                </View>
                                            )}

                                            {/* 2. History Periods */}
                                            {statusHistory.map((historyItem, index) => {
                                                const nextItem = statusHistory[index + 1];
                                                const endDate = nextItem ? nextItem.date : new Date().toISOString().split('T')[0];

                                                // Title Logic
                                                let title = '';
                                                if (historyItem.status === '冷落期') {
                                                    title = index === 0 ? '落灰期' : '再次落灰期';
                                                } else if (historyItem.status === '正在使用') {
                                                    title = '再次使用期'; // Usually index is never 0 for 'In Use' in history if we start with 'In Use'
                                                } else {
                                                    title = historyItem.status; // Fallback
                                                }

                                                return (
                                                    <View key={index} style={styles.formGroup}>
                                                        <Text style={styles.label}>{title}</Text>
                                                        <View style={[styles.input, { borderBottomWidth: 0, paddingVertical: 0, flexDirection: 'row', alignItems: 'center' }]}>
                                                            {/* Allow editing the Start Date of this period (which is historyItem.date) */}
                                                            <TextInput
                                                                style={{ fontSize: 16, color: COLORS.primaryText, paddingVertical: 8, minWidth: 100 }}
                                                                value={historyItem.date}
                                                                onChangeText={(text) => {
                                                                    // Update date in history array
                                                                    const cleanText = text.replace(/[^0-9-]/g, ''); // Allow digits and dash only
                                                                    setStatusHistory(prev => {
                                                                        const newHist = [...prev];
                                                                        newHist[index] = { ...newHist[index], date: cleanText };
                                                                        return newHist;
                                                                    });
                                                                }}
                                                                keyboardType="number-pad"
                                                                maxLength={10}
                                                            />
                                                            <Text style={{ fontSize: 16, color: COLORS.primaryText, paddingVertical: 8 }}>
                                                                {' '}~ {endDate}
                                                            </Text>
                                                        </View>
                                                    </View>
                                                );
                                            })}
                                        </>
                                    )}

                                    {/* 3. 初心与期待 (Purchase Reason) - Always Rendered but visually separated */}
                                    <View style={{ marginTop: status !== '待购买' ? 5 : 0 }}>
                                        <TagSection
                                            label="购买动机"
                                            placeholder="补充更多想法..."
                                            textValue={purchaseReason}
                                            setTextValue={setPurchaseReason}
                                            tags={purchaseTags}
                                            setTags={setPurchaseTags}
                                            presets={['#日常使用', '#提升效率', '#增加幸福感', '#收藏纪念', '#冲动消费', '#礼物馈赠', '#替换旧物']}
                                        />
                                    </View>

                                    {/* 4. 冷静期 (Cooling-off Period) */}
                                    {status === '待购买' && (
                                        <View style={{ marginTop: 20 }}>
                                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                                <Text style={styles.label}>开启冷静期?</Text>
                                                <Switch
                                                    value={isCoolingOffEnabled}
                                                    onValueChange={(val) => {
                                                        setIsCoolingOffEnabled(val);
                                                        if (val && !coolingOffDate) {
                                                            handleSetCoolingOff(7); // Default 7 days
                                                        } else if (!val) {
                                                            setCoolingOffDate(null);
                                                        }
                                                    }}
                                                    trackColor={{ false: '#E0E0E0', true: COLORS.accent }}
                                                />
                                            </View>
                                            {isCoolingOffEnabled && (
                                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                                                    {[3, 7, 30].map(days => (
                                                        <TouchableOpacity
                                                            key={days}
                                                            style={[
                                                                styles.tagButton,
                                                                coolingOffDate && new Date(coolingOffDate).getDate() === new Date(new Date().setDate(new Date().getDate() + days)).getDate() && styles.tagButtonSelected
                                                            ]}
                                                            onPress={() => handleSetCoolingOff(days)}
                                                        >
                                                            <Text style={[styles.tagText, coolingOffDate && styles.tagTextSelected]}>{days}天</Text>
                                                        </TouchableOpacity>
                                                    ))}
                                                    <View style={{ width: '100%', marginTop: 5 }}>
                                                        <Text style={{ color: COLORS.secondaryText }}>
                                                            将在 {coolingOffDate} 解锁购买提醒
                                                        </Text>
                                                    </View>
                                                </View>
                                            )}
                                        </View>
                                    )}
                                </View>
                            )}
                        </View>

                        {/* 5. 传记 (Biography) - Only in Standard Mode */}
                        {status !== '待购买' && (
                            <View style={styles.card}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
                                    <Text style={styles.label}>物品小记</Text>
                                    <TouchableOpacity onPress={goToAddBio}>
                                        <Ionicons name="add-circle-outline" size={24} color={COLORS.accent} />
                                    </TouchableOpacity>
                                </View>

                                {combinedNotes.length === 0 ? (
                                    <View style={styles.emptyBio}>
                                        <Text style={styles.emptyBioText}>还没有记录，去写下关于它的故事吧~</Text>
                                    </View>
                                ) : (
                                    combinedNotes.map((noteItem) => (
                                        <TouchableOpacity
                                            key={noteItem.id}
                                            style={{
                                                flexDirection: 'row',
                                                padding: 12,
                                                backgroundColor: '#FFF',
                                                borderRadius: 10,
                                                marginBottom: 10,
                                                borderWidth: 1,
                                                borderColor: '#EEE',
                                                // Shadow style
                                                shadowColor: "#000",
                                                shadowOffset: { width: 0, height: 1 },
                                                shadowOpacity: 0.05,
                                                shadowRadius: 2,
                                                elevation: 1
                                            }}
                                            onPress={() => goToEditBio(noteItem)}
                                        >
                                            {/* Icon Column */}
                                            <View style={{ marginRight: 10, marginTop: 2 }}>
                                                <Ionicons
                                                    name={noteItem.source === 'auto' ? "time-outline" : "document-text-outline"}
                                                    size={18}
                                                    color={noteItem.source === 'auto' ? COLORS.secondaryText : COLORS.accent}
                                                />
                                            </View>

                                            {/* Content Column */}
                                            <View style={{ flex: 1 }}>
                                                {/* Header Row: Title/Date */}
                                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                                        <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.primaryText, marginRight: 6 }} numberOfLines={1}>
                                                            {noteItem.title || '物品小记'}
                                                        </Text>
                                                        {noteItem.source === 'auto' && (
                                                            <View style={{ backgroundColor: '#F0F0F0', paddingHorizontal: 4, borderRadius: 3 }}>
                                                                <Text style={{ fontSize: 10, color: '#999' }}>自动</Text>
                                                            </View>
                                                        )}
                                                    </View>
                                                    <Text style={{ fontSize: 12, color: COLORS.secondaryText }}>{noteItem.date}</Text>
                                                </View>

                                                {/* Content */}
                                                <Text style={{ fontSize: 14, color: '#666', lineHeight: 20 }} numberOfLines={3}>
                                                    {noteItem.content}
                                                </Text>

                                                {/* Images (Preserve existing image logic) */}
                                                {noteItem.images && Array.isArray(noteItem.images) && noteItem.images.length > 0 && (
                                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                                                        {noteItem.images.map((img, idx) => (
                                                            <Image key={idx} source={{ uri: img }} style={{ width: 60, height: 60, borderRadius: 6, marginRight: 8, backgroundColor: '#FAFAFA' }} />
                                                        ))}
                                                    </ScrollView>
                                                )}
                                            </View>
                                        </TouchableOpacity>
                                    ))
                                )}
                            </View>
                        )}



                        {/* 6. Delete Button */}
                        {item && (
                            <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
                                <Text style={styles.deleteButtonText}>删除物品</Text>
                            </TouchableOpacity>
                        )}

                        <View style={{ height: 40 }} />
                    </>
                )}
            </ScrollView>

            <ImageCropModal
                visible={isCropModalVisible}
                imageUri={tempImageUri}
                onClose={() => setIsCropModalVisible(false)}
                onConfirm={async (croppedUri) => {
                    try {
                        // 使用时间戳确保文件名唯一，避免覆盖
                        const timestamp = Date.now();
                        const originalFilename = croppedUri.split('/').pop();
                        const extension = originalFilename.split('.').pop() || 'jpg';
                        const uniqueFilename = `item_${timestamp}.${extension}`;
                        const permanentPath = FileSystem.documentDirectory + uniqueFilename;

                        // 复制到持久化目录
                        await FileSystem.copyAsync({
                            from: croppedUri,
                            to: permanentPath
                        });

                        // 验证文件确实存在
                        const fileInfo = await FileSystem.getInfoAsync(permanentPath);
                        if (fileInfo.exists) {
                            setImage(permanentPath);
                            console.log('[Image] Saved permanently to:', permanentPath);
                        } else {
                            throw new Error('文件复制后不存在');
                        }
                    } catch (e) {
                        console.error('Save image failed', e);
                        // 不再使用临时路径作为 fallback，而是提示用户重试
                        Alert.alert('保存失败', '图片保存失败，请重新选择图片');
                    }
                    setIsCropModalVisible(false);
                }}
            />
            {/* Category Picker Modal */}
            <Modal
                visible={isCategoryPickerVisible}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setCategoryPickerVisible(false)}
            >
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                    <View style={{ backgroundColor: '#FFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '50%' }}>
                        <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' }}>归入分类</Text>
                        <FlatList
                            data={categories}
                            keyExtractor={item => item.id}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={{ padding: 15, borderBottomWidth: 1, borderBottomColor: '#EEE' }}
                                    onPress={() => {
                                        targetCategoryIdRef.current = item.id;
                                        setCategoryPickerVisible(false);
                                        setStatus('正在使用'); // Commit status change
                                    }}
                                >
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <Text style={{ fontSize: 24, marginRight: 10 }}>{item.icon}</Text>
                                        <Text style={{ fontSize: 16 }}>{item.title}</Text>
                                    </View>
                                </TouchableOpacity>
                            )}
                        />
                        <TouchableOpacity
                            style={{ padding: 15, marginTop: 10, alignItems: 'center' }}
                            onPress={() => setCategoryPickerVisible(false)}
                        >
                            <Text style={{ color: COLORS.secondaryText }}>取消</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 20,
    },
    // Top Name Input
    nameInputContainer: {
        marginBottom: 20,
        alignItems: 'center',
    },
    nameHeaderInput: {
        fontSize: 24,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        textAlign: 'center',
        borderWidth: 1, // Full border
        borderColor: COLORS.border,
        borderRadius: 8, // Rounded corners
        minWidth: 200,
        padding: 5, // Internal padding
        paddingVertical: 8, // Ensure vertical spacing
    },
    // Image Picker
    imagePicker: {
        width: '100%',
        backgroundColor: '#FFF',
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        overflow: 'hidden',
        // Shadow for depth
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    imagePreview: {
        width: '100%',
        height: '100%',
        resizeMode: 'contain', // Changed to contain for white padding effect (logic handled by crop but display here too)
    },
    placeholder: {
        alignItems: 'center',
    },
    plusIcon: {
        fontSize: 40,
        color: COLORS.accent,
        marginBottom: 10,
    },
    placeholderText: {
        fontSize: 14,
        color: COLORS.secondaryText,
    },
    // Cards
    card: {
        backgroundColor: '#FFF',
        borderRadius: 15,
        padding: 20,
        marginBottom: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    label: {
        fontSize: 14,
        color: COLORS.secondaryText,
        marginBottom: 10,
        fontWeight: '600',
    },
    formGroup: {
        marginBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        paddingBottom: 5,
    },
    input: {
        fontSize: 16,
        color: COLORS.primaryText,
        paddingVertical: 5,
    },
    // Status Buttons
    statusContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    statusButton: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#EEE',
        marginHorizontal: 4,
    },
    statusButtonSelected: {
        borderColor: COLORS.accent,
        // backgroundColor set inline
    },
    statusText: {
        fontSize: 14,
        color: COLORS.secondaryText,
    },
    statusTextSelected: {
        color: COLORS.primaryText,
        fontWeight: 'bold',
    },
    statusHint: {
        fontSize: 12,
        color: COLORS.secondaryText,
        fontStyle: 'italic',
        marginTop: 5,
        textAlign: 'center',
    },
    // Metrics
    costContainer: {
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#F5F5F5',
        flexDirection: 'row',
        justifyContent: 'flex-start',
    },
    costLabel: {
        fontSize: 12,
        color: COLORS.secondaryText,
        marginRight: 5,
    },
    costValue: {
        fontSize: 14,
        color: COLORS.accent,
        fontWeight: 'bold',
    },
    // Tags
    tagContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 10,
        gap: 8,
    },
    tagButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        backgroundColor: '#F5F5F5',
    },
    tagButtonSelected: {
        backgroundColor: COLORS.highlight,
    },
    addTagButton: {
        backgroundColor: '#FFF',
        borderWidth: 1,
        borderColor: '#E0E0E0',
        borderStyle: 'dashed',
    },
    tagText: {
        fontSize: 12,
        color: COLORS.secondaryText,
    },
    tagTextSelected: {
        color: '#5D4037', // dark brown for contrast
        fontWeight: '600',
    },
    reflectionLabel: {
        fontSize: 14,
        color: COLORS.secondaryText,
        marginBottom: 8,
    },
    reflectionInput: {
        fontSize: 15,
        color: COLORS.primaryText,
        padding: 10,
        backgroundColor: '#FAFAFA',
        borderRadius: 10,
        textAlignVertical: 'top',
        minHeight: 60,
    },
    // Bio list
    emptyBio: {
        padding: 20,
        alignItems: 'center',
    },
    emptyBioText: {
        color: COLORS.secondaryText,
    },
    bioItem: {
        marginBottom: 15,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    bioDate: {
        fontSize: 12,
        color: COLORS.secondaryText,
    },
    bioEmotion: {
        fontSize: 12,
        marginBottom: 5,
    },
    bioContent: {
        fontSize: 14,
        color: COLORS.primaryText,
        lineHeight: 20,
    },
    deleteButton: {
        alignItems: 'center',
        padding: 15,
    },
    deleteButtonText: {
        color: COLORS.delete,
        fontSize: 14,
    },
    // Segmented Control
    segmentedControl: {
        flexDirection: 'row',
        backgroundColor: '#E0E0E0',
        borderRadius: 12,
        padding: 4,
        marginBottom: 20,
    },
    segmentBtn: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: 10,
    },
    segmentBtnActive: {
        backgroundColor: '#FFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    segmentText: {
        fontSize: 14,
        color: '#8E8E93',
        fontWeight: '600',
    },
    segmentTextActive: {
        color: '#000',
        fontWeight: '700',
    },
    // Task UI Actions
    actionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    actionLabel: {
        fontSize: 16,
        color: '#4A4A4A',
        marginLeft: 10,
        fontWeight: '500',
    },
    actionValue: {
        fontSize: 16,
        color: '#8E8E93',
        marginRight: 5,
    },
});

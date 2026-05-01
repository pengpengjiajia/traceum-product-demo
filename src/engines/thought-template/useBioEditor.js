/**
 * useBioEditor — BioDetailScreen 的数据逻辑 Hook
 *
 * 提取自 BioDetailScreen.js（P0 性能拆分）
 * 包含：所有 useState、useEffect、handlers、编辑器逻辑
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { persistImageUri, persistImageUris } from '@shared/utils/persistImageUris';
import { getTodayDate } from "@shared/utils/date";
import {
    normalizeThoughtTagColor,
    normalizeThoughtTagLabel,
} from '@shared/theme/constants';
import { resolveMarkdownNewlineEdit } from './newlineContinuation';
import { getMentionToolbarContent } from './useMentionBridge';
import {
    getBacklinks, getOrCreateNode, searchNodes, getNodeWithConnections,
    addThoughtLog, getThoughtLogs, deleteThoughtLog, insertPlan,
    createPlantLink, getLinkedPlansForThought, getCustomColorLabels,
    updateThought, insertThought, syncMentionLinks, getThought, getItem,
    getPlanById, getStageById, getOrCreateCategoryBoard, getOrCreateUncategorizedBoard,
} from '@shared/database';

const normalizeMentionSourceType = (type) => {
    if (!type || type === 'diary' || type === 'moment') return 'thought';
    return type;
};

const resolveMentionSourceType = (bioItem, linkedEntity) => {
    if (bioItem?.source === 'auto' || bioItem?.source === 'user') return null;
    return normalizeMentionSourceType(
        bioItem?.source_type ||
        bioItem?.sourceType ||
        bioItem?.type ||
        linkedEntity?.type,
    );
};

export default function useBioEditor({ bioItem, onSave, onDelete, linkedEntity, defaultTitle, defaultContent, defaultParentId, navigation, readOnly = false }) {
    // ===== Core State =====
    const [date, setDate] = useState(bioItem?.date || getTodayDate());
    const [title, setTitle] = useState(bioItem?.title || defaultTitle || '');
    const [content, setContent] = useState(bioItem?.content || defaultContent || '');
    const [images, setImages] = useState(() => {
        let imgs = bioItem?.images;
        if (typeof imgs === 'string') { try { imgs = JSON.parse(imgs); } catch (_error) { imgs = []; } }
        if (!Array.isArray(imgs)) { imgs = bioItem?.image ? [bioItem.image] : []; }
        return imgs;
    });
    const [backlinks, setBacklinks] = useState([]);
    const [iterationLogs, setIterationLogs] = useState([]);
    const [plantedPlans, setPlantedPlans] = useState([]);
    const [showPlantMenu, setShowPlantMenu] = useState(false);

    // Thought tag state: tag_label is the semantic label; color is only its visual attribute.
    const [thoughtColor, setThoughtColor] = useState(() => normalizeThoughtTagColor(bioItem?.color));
    const [thoughtTagLabel, setThoughtTagLabel] = useState(() =>
        normalizeThoughtTagLabel(bioItem?.tag_label ?? bioItem?.tagLabel, bioItem?.color),
    );
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [customColorInput, setCustomColorInput] = useState('');
    const [customLabelInput, setCustomLabelInput] = useState('');
    const [userLabels, setUserLabels] = useState([]);
    const [showAddSection, setShowAddSection] = useState(false);

    // Mention & keyboard state
    const [mentionState, setMentionState] = useState(null);
    const [keyboardVisible, setKeyboardVisible] = useState(false);

    // Editor state
    const [contentSelection, setContentSelection] = useState({ start: 0, end: 0 });
    const contentSelectionRef = useRef(contentSelection);
    contentSelectionRef.current = contentSelection;
    const [isEditMode, setIsEditMode] = useState(!content || !content.trim());
    const methodsRef = useRef(null);

    // Undo/Redo
    const undoStackRef = useRef([]);
    const redoStackRef = useRef([]);
    const isUndoRedoActionRef = useRef(false);
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);

    // Modals
    const [previewImage, setPreviewImage] = useState(null);
    const [isCalendarVisible, setIsCalendarVisible] = useState(false);
    const [isMiniGraphVisible, setIsMiniGraphVisible] = useState(false);
    const [miniGraphData, setMiniGraphData] = useState({ nodes: [], links: [] });
    const [selectedIterationLog, setSelectedIterationLog] = useState(null);

    const isStageThought = !!linkedEntity && linkedEntity.type === 'stage';
    const resolvedMentionSourceType = useMemo(
        () => resolveMentionSourceType(bioItem, linkedEntity),
        [bioItem, linkedEntity],
    );
    const isThoughtBacked = resolvedMentionSourceType === 'thought';
    const backlinkTargetType = resolvedMentionSourceType;

    // ===== Effects =====
    const loadUserLabels = useCallback(async () => {
        try {
            const rows = await getCustomColorLabels();
            setUserLabels(rows || []);
        } catch (e) {
            console.error('[useBioEditor] loadUserLabels failed:', e);
            Alert.alert('加载失败', '颜色标签加载失败，请稍后重试。');
        }
    }, []);

    useEffect(() => { loadUserLabels(); }, [loadUserLabels]);

    // ── 核心：从 DB 重新加载完整数据，确保内容不丢失 ──
    // 部分调用方可能只传了 { id, title }，没有 content/images
    useEffect(() => {
        if (!bioItem?.id || !isThoughtBacked) return;
        (async () => {
            try {
                const full = await getThought(bioItem.id);
                if (!full) return;
                // 只在初始值为空时回填，避免覆盖调用方特意传入的值
                if (!title && full.title) setTitle(full.title);
                if (!content && full.content) {
                    setContent(full.content);
                    setIsEditMode(!full.content.trim());
                }
                if (images.length === 0 && full.images) {
                    let parsed = full.images;
                    if (typeof parsed === 'string') {
                        try { parsed = JSON.parse(parsed); } catch (_error) { parsed = []; }
                    }
                    if (Array.isArray(parsed) && parsed.length > 0) setImages(parsed);
                }
                if (full.color && !thoughtColor) setThoughtColor(normalizeThoughtTagColor(full.color));
                if ((full.tag_label || full.color) && !thoughtTagLabel) {
                    setThoughtTagLabel(normalizeThoughtTagLabel(full.tag_label, full.color));
                }
            } catch (e) {
                console.error('[useBioEditor] initial full load failed:', e);
            }
        })();
    }, [bioItem?.id, isThoughtBacked]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (!bioItem?.id || !backlinkTargetType) {
            setBacklinks([]);
            return;
        }
        getBacklinks(bioItem.id, backlinkTargetType)
            .then(links => setBacklinks(links))
            .catch((e) => console.error('[useBioEditor] load backlinks failed:', e));
    }, [bioItem?.id, backlinkTargetType]);

    useEffect(() => {
        if (!bioItem?.id || !isThoughtBacked) {
            setIterationLogs([]);
            return;
        }
        if (bioItem?.id) {
            getThoughtLogs(bioItem.id)
                .then(logs => setIterationLogs(logs))
                .catch((e) => console.error('[useBioEditor] load thought logs failed:', e));
        }
    }, [bioItem?.id, isThoughtBacked]);

    useEffect(() => {
        if (!bioItem?.id || !isThoughtBacked) {
            setPlantedPlans([]);
            return;
        }
        if (bioItem?.id) {
            getLinkedPlansForThought(bioItem.id)
                .then(plans => setPlantedPlans(plans || []))
                .catch((e) => console.error('[useBioEditor] load planted plans failed:', e));
        }
    }, [bioItem?.id, isThoughtBacked]);

    // ===== Editor logic =====
    // ── Ref-Sync：所有表单字段镜像到 ref（对齐 AddItemScreen 模式）──
    // saveNow 必须从 ref 读取，不能依赖 useCallback 闭包（闭包在 beforeRemove 时可能是旧值）
    // 使用内联赋值（而非 useEffect）确保每次 render 同步更新，不会滞后
    const titleRef = useRef(title);
    titleRef.current = title;
    const contentRef = useRef(content);
    contentRef.current = content;
    const imagesRef = useRef(images);
    imagesRef.current = images;
    const dateRef = useRef(date);
    dateRef.current = date;
    const thoughtColorRef = useRef(thoughtColor);
    thoughtColorRef.current = thoughtColor;
    const thoughtTagLabelRef = useRef(thoughtTagLabel);
    thoughtTagLabelRef.current = thoughtTagLabel;
    const onSaveRef = useRef(onSave);
    onSaveRef.current = onSave;
    const parentIdRef = useRef(defaultParentId || null);
    parentIdRef.current = defaultParentId || null;
    const mentionSourceTypeRef = useRef(resolvedMentionSourceType);
    mentionSourceTypeRef.current = resolvedMentionSourceType;
    const readOnlyRef = useRef(readOnly);
    readOnlyRef.current = readOnly;

    const handleTextChange = useCallback((newText, meta = null) => {
        if (readOnlyRef.current) return;
        const oldText = contentRef.current || '';

        if (!isUndoRedoActionRef.current) {
            undoStackRef.current.push(oldText);
            redoStackRef.current = [];
            if (undoStackRef.current.length > 200) undoStackRef.current.shift();
            setCanUndo(true);
            setCanRedo(false);
        }

        if (meta?.source === 'thought-document-editor') {
            setContent(newText);
            isUndoRedoActionRef.current = false;
            return;
        }

        const newlineEdit = resolveMarkdownNewlineEdit(
            oldText,
            newText,
            contentSelectionRef.current,
        );
        setContent(newlineEdit.text);
        if (newlineEdit.selection) {
            setContentSelection(newlineEdit.selection);
            setTimeout(() => {
                methodsRef.current?.setSelection?.(newlineEdit.selection);
                methodsRef.current?.focus?.();
            }, 0);
        }
        isUndoRedoActionRef.current = false;
    }, []);

    const handleUndo = useCallback(() => {
        if (readOnlyRef.current) return;
        if (undoStackRef.current.length > 0) {
            const prev = undoStackRef.current.pop();
            redoStackRef.current.push(contentRef.current);
            isUndoRedoActionRef.current = true;
            setContent(prev);
            setCanUndo(undoStackRef.current.length > 0);
            setCanRedo(true);
        }
    }, []);

    const handleRedo = useCallback(() => {
        if (readOnlyRef.current) return;
        if (redoStackRef.current.length > 0) {
            const next = redoStackRef.current.pop();
            undoStackRef.current.push(contentRef.current);
            isUndoRedoActionRef.current = true;
            setContent(next);
            setCanUndo(true);
            setCanRedo(redoStackRef.current.length > 0);
        }
    }, []);

    // ===== Handlers =====
    const handleIterate = useCallback(async () => {
        if (!bioItem?.id) { Alert.alert('提示', '请先保存后再进行迭代'); return; }
        if (!content.trim() && images.length === 0) { Alert.alert('提示', '当前没有内容可以迭代'); return; }
        Alert.alert('确认迭代', '当前内容将被归档为历史版本，编辑区会清空以便你撰写新版本。', [
            { text: '取消', style: 'cancel' },
            {
                text: '迭代', onPress: async () => {
                    const log = await addThoughtLog(bioItem.id, title, content, date, images);
                    if (log) { setIterationLogs(prev => [log, ...prev]); setContent(''); setImages([]); }
                },
            },
        ]);
    }, [bioItem, content, images, title, date]);

    const plantAs = useCallback(async (type) => {
        setShowPlantMenu(false);
        if (!bioItem?.id) { Alert.alert('提示', '请先保存想法后再种植'); return; }
        try {
            const today = getTodayDate();
            const newPlan = await insertPlan(
                type,                       // type: habit | project | goal
                title || '未命名想法',       // title
                content,                    // content
                today,                      // startDate
                null,                       // endDate
                null,                       // parentId
                0,                          // targetValue
                'pure',                     // colorType
                null,                       // unitTemplate
                'daily',                    // freqType
                null,                       // freqValue
                null,                       // startTime
                null,                       // endTime
                String(bioItem.id),         // rootThoughtId ← 种植根
            );
            if (!newPlan) { Alert.alert('失败', '创建规划失败'); return; }
            await createPlantLink(String(bioItem.id), 'thought', String(newPlan.id), type);
            setPlantedPlans(prev => [...prev, newPlan]);
            const typeNames = { habit: '行动', project: '项目', goal: '目标' };
            Alert.alert('🌱 种植成功', `已种植为${typeNames[type] || type}：${newPlan.title}`);
        } catch (e) {
            console.error('[plantAs] Error:', e);
            Alert.alert('失败', '种植失败，请重试');
        }
    }, [bioItem, title, content]);

    const handleDeleteLog = useCallback(() => {
        if (!selectedIterationLog) return;
        Alert.alert('删除历史版本', '确定要删除这条迭代记录吗？', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除', style: 'destructive',
                onPress: async () => {
                    const success = await deleteThoughtLog(selectedIterationLog.id);
                    if (success) {
                        setIterationLogs(prev => prev.filter(log => log.id !== selectedIterationLog.id));
                        setSelectedIterationLog(null);
                    } else { Alert.alert('删除失败', '请稍后重试'); }
                },
            },
        ]);
    }, [selectedIterationLog]);

    // ── Auto-Save 架构 ──
    // liveIdRef: 新建 thought 首次保存后获得 id，后续 autoSave 用 update 而非 insert
    const liveIdRef = useRef(bioItem?.id || null);
    const autoSaveTimer = useRef(null);
    const isSaving = useRef(false);

    // 核心保存函数（不含 goBack）— 从 ref 读取所有字段，确保 beforeRemove 时数据最新
    const saveNow = useCallback(async () => {
        if (readOnlyRef.current) return;
        if (isSaving.current) return;
        const curTitle = titleRef.current;
        const curContent = contentRef.current;
        const curImages = imagesRef.current;
        const curDate = dateRef.current;
        const curColor = thoughtColorRef.current;
        const curTagLabel = thoughtTagLabelRef.current;

        // 空内容不保存
        if (!curContent.trim() && curImages.length === 0 && !curTitle.trim()) return;

        isSaving.current = true;
        try {
            const newBioItem = {
                id: liveIdRef.current,
                title: curTitle, date: curDate, content: curContent, images: curImages,
                image: curImages[0] || null,
                parent_id: parentIdRef.current,
                parentId: parentIdRef.current,
                color: curColor,
                tag_label: curTagLabel,
                tagLabel: curTagLabel,
            };
            const mentionSourceType = mentionSourceTypeRef.current;
            let didSave = false;
            if (onSaveRef.current) {
                if (mentionSourceType === 'thought' && newBioItem.id) {
                    await updateThought(
                        newBioItem.id, newBioItem.title, newBioItem.content,
                        newBioItem.date, newBioItem.images, undefined,
                        newBioItem.color || null, newBioItem.tag_label || null,
                    );
                    didSave = true;
                }
                const returnedId = await onSaveRef.current(newBioItem);
                if (returnedId) {
                    newBioItem.id = returnedId;
                    liveIdRef.current = returnedId;
                }
                didSave = true;
            } else {
                if (newBioItem.id) {
                    await updateThought(
                        newBioItem.id, newBioItem.title, newBioItem.content,
                        newBioItem.date, newBioItem.images, undefined,
                        newBioItem.color || null, newBioItem.tag_label || null,
                    );
                } else {
                    const thoughtId = await insertThought(
                        newBioItem.title || '无题', newBioItem.content,
                        newBioItem.date, newBioItem.images, undefined, undefined,
                        parentIdRef.current, newBioItem.color || null,
                        newBioItem.tag_label || null,
                    );
                    newBioItem.id = thoughtId;
                    liveIdRef.current = thoughtId;
                }
                didSave = true;
            }
            if (didSave && newBioItem.id && mentionSourceType) {
                await syncMentionLinks(newBioItem.id, mentionSourceType, newBioItem.content || '');
            }
        } catch (error) {
            console.error('[autoSave] Error:', error);
        } finally {
            isSaving.current = false;
        }
    }, []); // 无 state 依赖 — 全部从 ref 读取

    // Ref-Sync saveNow 以便 useEffect/cleanup 中使用最新版本
    const saveNowRef = useRef(saveNow);
    saveNowRef.current = saveNow;

    // ── debounce auto-save: 内容变化后 1.5s 自动保存 ──
    const isFirstRender = useRef(true);
    useEffect(() => {
        // 跳过首次渲染（初始化/DB回填不算用户编辑）
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = setTimeout(() => {
            saveNowRef.current();
        }, 1500);
        return () => clearTimeout(autoSaveTimer.current);
    }, [title, content, images, date, thoughtColor, thoughtTagLabel]);

    // 返回：立即保存 + goBack
    const handleGoBack = useCallback(async () => {
        clearTimeout(autoSaveTimer.current);
        await saveNowRef.current();
        navigation.goBack();
    }, [navigation]);

    const pickImages = useCallback(async () => {
        if (images.length >= 20) { Alert.alert('提示', '最多只能上传20张照片哦'); return; }
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false, quality: 1,
            allowsMultipleSelection: true,
            selectionLimit: 20 - images.length,
        });
        if (!result.canceled) {
            try {
                const newUris = await persistImageUris(
                    result.assets.map(asset => asset.uri),
                    'thought_image',
                );
                setImages(prev => [...prev, ...newUris]);
            } catch (e) {
                console.error('[useBioEditor] persist picked images failed:', e);
                Alert.alert('保存失败', '图片暂时没有保存到应用内部，请稍后重试。');
            }
        }
    }, [images]);

    const removeImage = useCallback((indexToRemove) => {
        setImages(prev => prev.filter((_, index) => index !== indexToRemove));
    }, []);

    // ── Obsidian 风格：在光标处插入内联图片 ──
    const pickInlineImage = useCallback(async (sel) => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            quality: 0.8,
            allowsMultipleSelection: false,
        });
        if (result.canceled || !result.assets?.length) return;
        let uri = result.assets[0].uri;
        try {
            uri = await persistImageUri(uri, 'thought_inline');
        } catch (e) {
            console.error('[useBioEditor] persist inline image failed:', e);
            Alert.alert('插入失败', '图片暂时没有保存到应用内部，请稍后重试。');
            return;
        }
        const mdTag = `\n![](${uri})\n`;
        if (methodsRef.current?.insertInlineImage) {
            methodsRef.current.insertInlineImage(uri);
            methodsRef.current.focus?.();
            return;
        }

        const text = content || '';
        const cursorPos = sel?.start ?? text.length;
        const before = text.substring(0, cursorPos);
        const after = text.substring(cursorPos);
        const newText = before + mdTag + after;
        const newCursorPos = cursorPos + mdTag.length;
        handleTextChange(newText);
        // 延迟更新光标
        if (methodsRef.current?.setSelection) {
            setTimeout(() => {
                methodsRef.current.setSelection({ start: newCursorPos, end: newCursorPos });
                methodsRef.current.focus?.();
            }, 100);
        }
    }, [content, handleTextChange]);

    const handleDelete = useCallback(() => {
        if (readOnlyRef.current) return;
        Alert.alert('删除回忆', '确定要删除这条记录吗？', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除', style: 'destructive',
                onPress: async () => {
                    const deleteTargetId = liveIdRef.current || bioItem?.id;
                    if (onDelete && bioItem) {
                        onDelete(deleteTargetId);
                    } else if (deleteTargetId) {
                        // 兜底：直接调用数据库删除（例如从图谱进入时没有传 onDelete）
                        const { deleteThought: dbDeleteThought } = require('@shared/database');
                        await dbDeleteThought(deleteTargetId);
                    }
                    navigation.goBack();
                },
            },
        ]);
    }, [onDelete, bioItem, navigation]);

    const handleChangeDate = useCallback(() => setIsCalendarVisible(true), []);

    const handleJumpToEntity = useCallback(async (target) => {
        try {
            const targetTitle = typeof target === 'string' ? target : target?.title;
            const normalizedTitle = String(targetTitle || '').trim().toLowerCase();
            const exactMatchFromNode =
                target && typeof target === 'object' && target.id && target.type
                    ? target
                    : null;
            const results = exactMatchFromNode ? [] : await searchNodes(targetTitle);
            const exactMatch = exactMatchFromNode || results.find(
                r => String(r.title || '').trim().toLowerCase() === normalizedTitle,
            );
            if (exactMatch) {
                if (exactMatch.type === 'thought') {
                    const fullThought = await getThought(exactMatch.id);
                    navigation.push('BioDetail', {
                        bioItem: fullThought
                            ? { ...fullThought, type: fullThought.type || 'thought' }
                            : { id: exactMatch.id, title: exactMatch.title, type: 'thought' },
                        onSave: null,
                        onDelete: null,
                    });
                } else if (exactMatch.type === 'item') {
                    const fullItem = await getItem(exactMatch.id);
                    if (fullItem) {
                        navigation.navigate('AddItem', { item: fullItem });
                    } else {
                        Alert.alert('提示', `找不到实体 "${targetTitle}" 的数据`);
                    }
                } else if (exactMatch.type === 'plan') {
                    const planRow = await getPlanById(exactMatch.id);
                    if (planRow) {
                        navigation.navigate('Main', {
                            screen: 'Schedule',
                            params: { openPlan: planRow, openType: planRow.type },
                        });
                    } else {
                        Alert.alert('提示', `找不到规划 "${targetTitle}" 的数据`);
                    }
                } else if (exactMatch.type === 'stage') {
                    const stageRow = await getStageById(exactMatch.id);
                    const parentPlan = stageRow?.plan_id ? await getPlanById(stageRow.plan_id) : null;
                    if (parentPlan) {
                        navigation.navigate('Main', {
                            screen: 'Schedule',
                            params: { openPlan: parentPlan, openType: parentPlan.type },
                        });
                    } else {
                        Alert.alert('提示', `找不到阶段 "${targetTitle}" 所属规划`);
                    }
                } else if (exactMatch.type === 'category') {
                    const board = exactMatch.id === '__all__' || exactMatch.id === '__uncategorized__'
                        ? await getOrCreateUncategorizedBoard()
                        : await getOrCreateCategoryBoard(exactMatch.id, exactMatch.title);
                    if (board) {
                        navigation.navigate({
                            name: 'Whiteboard',
                            params: {
                                board,
                                categoryId: exactMatch.id === '__all__' || exactMatch.id === '__uncategorized__'
                                    ? '__uncategorized__'
                                    : exactMatch.id,
                            },
                            key: exactMatch.id === '__all__' || exactMatch.id === '__uncategorized__'
                                ? 'wb_uncategorized'
                                : `wb_${exactMatch.id}`,
                        });
                    } else {
                        Alert.alert('提示', `找不到分类 "${targetTitle}" 的白板`);
                    }
                }
                setMentionState(null);
            } else {
                Alert.alert('未找到', `没有找到名为"${targetTitle}"的内容`);
            }
        } catch (e) {
            console.error('[useBioEditor] handleJumpToEntity failed:', e);
            const failedTitle = typeof target === 'string' ? target : target?.title;
            Alert.alert('跳转失败', `无法打开 "${failedTitle}"，请稍后重试。`);
        }
    }, [navigation, setMentionState]);

    const handleCreateNewThought = useCallback(async () => {
        const query = mentionState?.query;
        if (!query) return;
        setMentionState(null);
        try {
            const newNode = await getOrCreateNode(query, 'thought');
            if (newNode && methodsRef.current) {
                methodsRef.current.selectNode(newNode);
            }
        } catch (e) {
            console.error('[useBioEditor] handleCreateNewThought failed:', e);
            setMentionState(null);
            Alert.alert('创建失败', '新想法创建失败，请稍后重试。');
        }
    }, [mentionState, setMentionState]);

    const handleCreateNewEntity = useCallback(async () => {
        const query = mentionState?.query;
        if (!query) return;
        setMentionState(null);
        try {
            const newNode = await getOrCreateNode(query, 'item');
            if (newNode && methodsRef.current) {
                methodsRef.current.selectNode(newNode);
            }
        } catch (e) {
            console.error('[useBioEditor] handleCreateNewEntity failed:', e);
            setMentionState(null);
            Alert.alert('创建失败', '新实体创建失败，请稍后重试。');
        }
    }, [mentionState, setMentionState]);

    const handleSelectSuggestion = useCallback((item) => {
        setMentionState(null);
        if (methodsRef.current) methodsRef.current.selectNode(item);
    }, [setMentionState]);

    const toolbarContent = useMemo(
        () => getMentionToolbarContent(mentionState),
        [mentionState],
    );

    const handleOpenMiniGraph = useCallback(async () => {
        if (!bioItem?.id) { Alert.alert('提示', '请先保存想法后再查看关系图谱'); return; }
        const graphData = await getNodeWithConnections(String(bioItem.id), 'thought');
        setMiniGraphData(graphData);
        setIsMiniGraphVisible(true);
    }, [bioItem]);

    return {
        // State
        date, setDate, title, setTitle, content, setContent,
        images, setImages, backlinks, iterationLogs, setIterationLogs,
        plantedPlans, showPlantMenu, setShowPlantMenu,
        thoughtColor, setThoughtColor,
        thoughtTagLabel, setThoughtTagLabel,
        showColorPicker, setShowColorPicker,
        customColorInput, setCustomColorInput,
        customLabelInput, setCustomLabelInput,
        userLabels, showAddSection, setShowAddSection,
        mentionState, setMentionState,
        keyboardVisible, setKeyboardVisible,
        contentSelection, setContentSelection,
        isEditMode, setIsEditMode,
        methodsRef,
        previewImage, setPreviewImage,
        isCalendarVisible, setIsCalendarVisible,
        isMiniGraphVisible, setIsMiniGraphVisible,
        miniGraphData,
        selectedIterationLog, setSelectedIterationLog,
        isStageThought, toolbarContent,

        // Handlers
        handleTextChange, handleUndo, handleRedo,
        canUndo, canRedo,
        undoStackRef, redoStackRef,
        handleIterate, plantAs, handleDeleteLog,
        handleGoBack, saveNowRef,
        pickImages, pickInlineImage, removeImage, handleDelete,
        handleChangeDate, handleJumpToEntity,
        handleCreateNewThought, handleCreateNewEntity,
        handleSelectSuggestion, handleOpenMiniGraph,
        loadUserLabels,
    };
}

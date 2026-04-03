/**
 * useBioEditor — BioDetailScreen 的数据逻辑 Hook
 *
 * 提取自 BioDetailScreen.js（P0 性能拆分）
 * 包含：所有 useState、useEffect、handlers、编辑器逻辑
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
    getBacklinks, getOrCreateNode, searchNodes, getNodeWithConnections,
    addThoughtLog, getThoughtLogs, deleteThoughtLog, insertPlan,
    createPlantLink, getLinkedPlansForThought, getCustomColorLabels,
    addColorLabel, deleteColorLabel,
    updateThought, insertThought, syncMentionLinks, getThought,
} from '@shared/database';

export default function useBioEditor({ bioItem, onSave, onDelete, linkedEntity, defaultTitle, defaultContent, defaultParentId, navigation }) {
    // ===== Core State =====
    const [date, setDate] = useState(bioItem?.date || new Date().toISOString().split('T')[0]);
    const [title, setTitle] = useState(bioItem?.title || defaultTitle || '');
    const [content, setContent] = useState(bioItem?.content || defaultContent || '');
    const [images, setImages] = useState(() => {
        let imgs = bioItem?.images;
        if (typeof imgs === 'string') { try { imgs = JSON.parse(imgs); } catch (e) { imgs = []; } }
        if (!Array.isArray(imgs)) { imgs = bioItem?.image ? [bioItem.image] : []; }
        return imgs;
    });
    const [backlinks, setBacklinks] = useState([]);
    const [iterationLogs, setIterationLogs] = useState([]);
    const [plantedPlans, setPlantedPlans] = useState([]);
    const [showPlantMenu, setShowPlantMenu] = useState(false);

    // Color label state
    const [thoughtColor, setThoughtColor] = useState(bioItem?.color || null);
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

    // ===== Effects =====
    const loadUserLabels = useCallback(async () => {
        const rows = await getCustomColorLabels();
        setUserLabels(rows || []);
    }, []);

    useEffect(() => { loadUserLabels(); }, []);

    // ── 核心：从 DB 重新加载完整数据，确保内容不丢失 ──
    // 部分调用方可能只传了 { id, title }，没有 content/images
    useEffect(() => {
        if (!bioItem?.id) return;
        (async () => {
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
                    try { parsed = JSON.parse(parsed); } catch (e) { parsed = []; }
                }
                if (Array.isArray(parsed) && parsed.length > 0) setImages(parsed);
            }
            if (full.color && !thoughtColor) setThoughtColor(full.color);
        })();
    }, [bioItem?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (bioItem?.id) { getBacklinks(bioItem.id).then(links => setBacklinks(links)); }
    }, [bioItem?.id]);

    useEffect(() => {
        if (bioItem?.id) { getThoughtLogs(bioItem.id).then(logs => setIterationLogs(logs)); }
    }, [bioItem?.id]);

    useEffect(() => {
        if (bioItem?.id) { getLinkedPlansForThought(bioItem.id).then(plans => setPlantedPlans(plans || [])); }
    }, [bioItem?.id]);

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
    const onSaveRef = useRef(onSave);
    onSaveRef.current = onSave;
    const parentIdRef = useRef(defaultParentId || null);
    parentIdRef.current = defaultParentId || null;

    const handleTextChange = useCallback((newText) => {
        const oldText = contentRef.current || '';

        if (!isUndoRedoActionRef.current) {
            undoStackRef.current.push(oldText);
            redoStackRef.current = [];
            if (undoStackRef.current.length > 200) undoStackRef.current.shift();
            setCanUndo(true);
            setCanRedo(false);
        }

        // ── Markdown 列表自动续号 ──
        // 仅当刚好插入了一个字符（换行符）时触发
        // 增加 IME 保护：中文输入法组合阶段 diff 不可靠，仅当确认插入 '\n' 时才处理
        if (newText.length === oldText.length + 1) {
            // 精确找到差异位置
            let diffPos = -1;
            for (let i = 0; i < newText.length; i++) {
                if (i >= oldText.length || newText[i] !== oldText[i]) {
                    diffPos = i;
                    break;
                }
            }
            // 只在差异字符确实是换行符时才触发列表续号
            // 这可以防止 IME 组合阶段的误触发
            if (diffPos >= 0 && newText[diffPos] === '\n') {
                // 同时验证：diffPos 后面的内容与 oldText diffPos 开始的内容一致
                // 这排除了 IME 替换字符导致的误判
                const suffixMatch = newText.substring(diffPos + 1) === oldText.substring(diffPos);
                if (suffixMatch) {
                    const lineStart = newText.lastIndexOf('\n', diffPos - 1) + 1;
                    const prevLine = newText.substring(lineStart, diffPos);

                    // 匹配列表/引用前缀（不匹配标题 # 等）
                    const patterns = [
                        { regex: /^(\s*)- \[ \] $/, next: null },                              // 空任务列表 → 清除
                        { regex: /^(\s*)- \[[ x]\] (.+)/, next: (m) => `${m[1]}- [ ] ` },     // 任务列表续行
                        { regex: /^(\s*)- $/, next: null },                                     // 空无序列表 → 清除
                        { regex: /^(\s*)- (.+)/, next: (m) => `${m[1]}- ` },                   // 无序列表续行
                        { regex: /^(\s*)(\d+)\. $/, next: null },                               // 空有序列表 → 清除
                        { regex: /^(\s*)(\d+)\. (.+)/, next: (m) => `${m[1]}${parseInt(m[2]) + 1}. ` }, // 有序列表续号
                        { regex: /^(\s*)> $/, next: null },                                     // 空引用 → 清除
                        { regex: /^(\s*)> (.+)/, next: (m) => `${m[1]}> ` },                   // 引用续行
                    ];

                    for (const { regex, next } of patterns) {
                        const match = prevLine.match(regex);
                        if (match) {
                            if (next === null) {
                                // 空列表行：删除前缀，光标留在行首
                                const cleaned = newText.substring(0, lineStart) + newText.substring(diffPos + 1);
                                setContent(cleaned);
                                isUndoRedoActionRef.current = false;
                                return;
                            }
                            const prefix = next(match);
                            const finalText = newText.substring(0, diffPos + 1) + prefix + newText.substring(diffPos + 1);
                            setContent(finalText);
                            isUndoRedoActionRef.current = false;
                            return;
                        }
                    }
                }
            }
        }

        setContent(newText);
        isUndoRedoActionRef.current = false;
    }, []);

    const handleUndo = useCallback(() => {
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
            const today = new Date().toISOString().split('T')[0];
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
        if (isSaving.current) return;
        const curTitle = titleRef.current;
        const curContent = contentRef.current;
        const curImages = imagesRef.current;
        const curDate = dateRef.current;
        const curColor = thoughtColorRef.current;

        // 空内容不保存
        if (!curContent.trim() && curImages.length === 0 && !curTitle.trim()) return;

        isSaving.current = true;
        try {
            const newBioItem = {
                id: liveIdRef.current,
                title: curTitle, date: curDate, content: curContent, images: curImages,
                image: curImages[0] || null,
                color: curColor,
            };
            if (onSaveRef.current) {
                const returnedId = await onSaveRef.current(newBioItem);
                if (returnedId) {
                    newBioItem.id = returnedId;
                    liveIdRef.current = returnedId;
                }
            } else {
                if (newBioItem.id) {
                    await updateThought(
                        newBioItem.id, newBioItem.title, newBioItem.content,
                        newBioItem.date, newBioItem.images, undefined, newBioItem.color || null,
                    );
                } else {
                    const thoughtId = await insertThought(
                        newBioItem.title || '无题', newBioItem.content,
                        newBioItem.date, newBioItem.images, undefined, undefined, parentIdRef.current, newBioItem.color || null,
                    );
                    newBioItem.id = thoughtId;
                    liveIdRef.current = thoughtId;
                }
                if (newBioItem.id) {
                    await syncMentionLinks(newBioItem.id, 'thought', newBioItem.content || '');
                }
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
    }, [title, content, images, date, thoughtColor]);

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
            const newUris = result.assets.map(asset => asset.uri);
            setImages(prev => [...prev, ...newUris]);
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
        const uri = result.assets[0].uri;
        const mdTag = `\n![](${uri})\n`;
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
        Alert.alert('删除回忆', '确定要删除这条记录吗？', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除', style: 'destructive',
                onPress: async () => {
                    if (onDelete && bioItem) {
                        onDelete(bioItem.id);
                    } else if (bioItem?.id) {
                        // 兜底：直接调用数据库删除（例如从图谱进入时没有传 onDelete）
                        const { deleteThought: dbDeleteThought } = require('@shared/database');
                        await dbDeleteThought(bioItem.id);
                    }
                    navigation.goBack();
                },
            },
        ]);
    }, [onDelete, bioItem, navigation]);

    const handleChangeDate = useCallback(() => setIsCalendarVisible(true), []);

    const handleJumpToEntity = useCallback(async (entityTitle) => {
        const results = await searchNodes(entityTitle);
        const exactMatch = results.find(r => r.title === entityTitle);
        if (exactMatch) {
            if (exactMatch.type === 'thought') {
                navigation.push('BioDetail', { bioItem: { id: exactMatch.id, title: exactMatch.title }, onSave });
            } else if (exactMatch.type === 'item') {
                // 必须从 DB 取完整 item 行，AddItemScreen 需要 { item } 而非 { itemId }
                const { db } = require('@shared/database/core');
                const fullItem = await db.getFirstAsync(
                    'SELECT * FROM items WHERE id = ?', exactMatch.id
                );
                if (fullItem) {
                    // 解析 biography JSON
                    try { fullItem.biography = fullItem.biography ? JSON.parse(fullItem.biography) : []; } catch { fullItem.biography = []; }
                    navigation.navigate('AddItem', { item: fullItem });
                } else {
                    Alert.alert('提示', `找不到实体 "${entityTitle}" 的数据`);
                }
            } else if (exactMatch.type === 'plan') {
                Alert.alert('跳转', `即将跳转到: ${entityTitle}`);
            }
        } else { Alert.alert('未找到', `没有找到名为"${entityTitle}"的内容`); }
    }, [navigation, onSave]);

    const handleCreateNewThought = useCallback(async () => {
        if (!mentionState?.query) return;
        const newNode = await getOrCreateNode(mentionState.query, 'thought');
        if (newNode && methodsRef.current) {
            methodsRef.current.selectNode(newNode);
        } else {
            // methodsRef 可能已失效（键盘收起、输入框 unmount），手动清除 mentionState
            setMentionState(null);
        }
        // 安全兼容：无论和上面哪个分支，都确保 toolbar 关闭
        setMentionState(null);
    }, [mentionState, setMentionState]);

    const handleCreateNewEntity = useCallback(async () => {
        if (!mentionState?.query) return;
        const newNode = await getOrCreateNode(mentionState.query, 'item');
        if (newNode && methodsRef.current) {
            methodsRef.current.selectNode(newNode);
        } else {
            // methodsRef 可能已失效（键盘收起、输入框 unmount），手动清除 mentionState
            setMentionState(null);
        }
        // 安全兼容：无论和上面哪个分支，都确保 toolbar 关闭
        setMentionState(null);
    }, [mentionState, setMentionState]);

    const handleSelectSuggestion = useCallback((item) => {
        if (methodsRef.current) methodsRef.current.selectNode(item);
    }, []);

    const getToolbarContent = useCallback(() => {
        if (mentionState?.activeLink) return { type: 'jump', query: mentionState.activeLink };
        if (mentionState?.showSuggestions && mentionState?.query) return { type: 'create', query: mentionState.query };
        return null;
    }, [mentionState]);

    const toolbarContent = getToolbarContent();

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

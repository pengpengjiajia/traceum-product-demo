/**
 * usePlanNavigation — 统一的计划/目标/项目/阶段导航逻辑
 *
 * 完全消除 ScheduleScreen ↔ ThoughtsScreen 中 ~160 行重复的
 * handleOpenPlanDetail + handleOpenStageDetail + handleMentionClick。
 *
 * @param {Object} params
 * @param {Object}   params.navigation - React Navigation 导航对象
 * @param {Array}    params.plans - 计划列表
 * @param {Array}    params.thoughts - 想法列表
 * @param {Array}    params.diaries - 日记列表
 * @param {Function} params.setSelectedPlan - 设置选中计划
 * @param {Function} params.setSelectedProject - 设置选中项目
 * @param {Function} params.setIsVisionDetailVisible - 控制目标详情弹窗
 * @param {Function} params.setIsHabitDetailVisible - 控制行动详情弹窗
 * @param {Function} params.setIsPlanDetailVisible - 控制计划详情弹窗
 * @param {Function} params.handleAddVision - 新建目标处理函数
 * @param {Function} params.handleAddStandaloneProject - 新建独立项目
 * @param {Function} params.loadPlans - 刷新计划数据
 * @param {boolean}  params.isAddModalVisible - 添加模态框是否可见
 * @param {Function} params.setIsAddModalVisible - 控制添加模态框
 * @param {Function} params.startEditing - 开始编辑（来自 useThoughtInput）
 * @param {Function} params.setDiaryTitle - 设置标题
 * @param {Function} params.setInputText - 设置输入文本
 * @param {Function} params.setSelectedImages - 设置图片
 * @param {Function} params.setEditingDiaryId - 设置编辑 ID
 * @param {Function} params.setModalBacklinks - 设置反向链接
 */

import { useCallback } from "react";
import { Alert } from "react-native";
import {
    searchItems,
    getItem,
    getPlanById,
    updateStage,
    syncMentionLinks,
} from "@shared/database";

export const usePlanNavigation = ({
    navigation,
    plans,
    thoughts,
    diaries,
    setSelectedPlan,
    setSelectedProject,
    setIsVisionDetailVisible,
    setIsHabitDetailVisible,
    setIsPlanDetailVisible,
    handleAddVision,
    handleAddStandaloneProject,
    loadPlans,
    isAddModalVisible,
    setIsAddModalVisible,
    startEditing,
    setDiaryTitle,
    setInputText,
    setSelectedImages,
    setEditingDiaryId,
    setModalBacklinks,
}) => {
    // --- Navigation Handler ---
    const handleOpenPlanDetail = useCallback((plan, type) => {
        const targetType = type || (plan ? plan.type : null);

        if (targetType === "goal") {
            if (plan) {
                setSelectedPlan(plan);
                setIsVisionDetailVisible(true);
            } else {
                handleAddVision();
            }
        } else if (targetType === "project") {
            if (plan) {
                setSelectedProject(plan);
            } else {
                handleAddStandaloneProject();
            }
        } else if (targetType === "habit") {
            setSelectedPlan(plan);
            setIsHabitDetailVisible(true);
        } else if (targetType === "stage") {
            const stage = plan;
            if (stage && stage.parent_id) {
                const goal = plans.find((p) => p.id === stage.parent_id);
                if (goal) {
                    setSelectedPlan(goal);
                    setIsVisionDetailVisible(true);
                } else {
                    getPlanById(stage.parent_id).then((g) => {
                        if (g) {
                            setSelectedPlan(g);
                            setIsVisionDetailVisible(true);
                        }
                    });
                }
            }
        } else {
            setSelectedPlan(plan);
            setIsPlanDetailVisible(true);
        }
    }, [
        plans, setSelectedPlan, setSelectedProject,
        setIsVisionDetailVisible, setIsHabitDetailVisible,
        setIsPlanDetailVisible, handleAddVision, handleAddStandaloneProject,
    ]);

    const handleOpenStageDetail = useCallback((stage) => {
        setIsVisionDetailVisible(false);

        const stageAsBioItem = {
            id: stage.id,
            title: stage.title,
            content: stage.description,
            date: stage.start_date || new Date().toISOString().split("T")[0],
            images: [],
            type: "stage",
        };

        if (stage.images) {
            try {
                stageAsBioItem.images =
                    typeof stage.images === "string"
                        ? JSON.parse(stage.images)
                        : stage.images;
            } catch (e) {
                stageAsBioItem.images = [];
            }
        }

        navigation.navigate("BioDetail", {
            bioItem: stageAsBioItem,
            onSave: async (updatedItem) => {
                await updateStage(
                    stage.id,
                    updatedItem.title,
                    updatedItem.content,
                    updatedItem.date,
                    stage.end_date,
                    updatedItem.images || [],
                );
                await syncMentionLinks(stage.id, "stage", updatedItem.content || "");
                loadPlans();
            },
            onDelete: async () => {
                Alert.alert("提示", "请在长期目标详情页删除阶段");
            },
        });
    }, [navigation, setIsVisionDetailVisible, loadPlans]);

    const handleMentionClick = useCallback(async (itemTitle) => {
        // Priority 1: Check Item (Physical)
        const searchRes = await searchItems(itemTitle);
        const exactItem = searchRes.find((i) => i.title === itemTitle);

        if (exactItem) {
            const fullItem = await getItem(exactItem.id);
            if (fullItem) {
                if (isAddModalVisible) setIsAddModalVisible(false);
                setTimeout(
                    () => navigation.navigate("AddItem", { item: fullItem }),
                    300,
                );
                return;
            }
        }

        // Priority 2: Check Diary
        const exactDiary = diaries.find((d) => d.title === itemTitle);
        if (exactDiary) {
            if (isAddModalVisible) setIsAddModalVisible(false);
            setTimeout(() => {
                startEditing(exactDiary);
            }, 300);
            return;
        }

        // Priority 3: Check Thought (Legacy)
        const exactThought = thoughts.find((t) => t.title === itemTitle);
        if (exactThought) {
            if (isAddModalVisible) setIsAddModalVisible(false);
            setTimeout(() => {
                startEditing({
                    id: exactThought.id,
                    title: exactThought.title,
                    content: exactThought.content,
                    images: [],
                    type: "thought",
                    updated_at: exactThought.updated_at,
                });
            }, 300);
            return;
        }

        // Priority 4: Create Prompt
        Alert.alert("没有找到", `是否创建名为"${itemTitle}"的日记?`, [
            { text: "取消", style: "cancel" },
            {
                text: "创建",
                onPress: () => {
                    if (isAddModalVisible) setIsAddModalVisible(false);
                    setTimeout(() => {
                        setDiaryTitle(itemTitle);
                        setInputText("");
                        setSelectedImages([]);
                        setEditingDiaryId(null);
                        setModalBacklinks([]);
                        setIsAddModalVisible(true);
                    }, 300);
                },
            },
        ]);
    }, [
        navigation, diaries, thoughts,
        isAddModalVisible, setIsAddModalVisible,
        startEditing, setDiaryTitle, setInputText,
        setSelectedImages, setEditingDiaryId, setModalBacklinks,
    ]);

    return {
        handleOpenPlanDetail,
        handleOpenStageDetail,
        handleMentionClick,
    };
};

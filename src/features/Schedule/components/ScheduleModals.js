/**
 * ScheduleModals - 规划页面的所有模态框集合
 * 
 * 从 ScheduleScreen.js 提取的模态框渲染代码。
 * 包含: ActionDetailModal (查看/创建)、VisionDetailModal、PlanDetailModal、
 *       ProjectDetailModal、SearchOverlay。
 */

import React from 'react';
import {
    View,
    Text,
} from 'react-native';
import ActionDetailModal from './ActionDetailModal';
import VisionDetailModal from './VisionDetailModal';
import PlanDetailModal from './PlanDetailModal';
import ProjectDetailModal from './ProjectDetailModal';
import SearchOverlay from '@shared/components/ui/SearchOverlay';
import {
    linkHabitToItem,
    getHabitLinkedItems,
    updatePlanDetails,
    updatePlanStartDate,
    syncMentionLinks,
} from '@shared/database';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from '@shared/components/ui/Bounceable';

export default function ScheduleModals({
    // ActionDetailModal (查看)
    isHabitDetailVisible,
    setIsHabitDetailVisible,
    selectedPlan,
    setSelectedPlan,
    selectedPlanItems,
    setSelectedPlanItems,
    performCheckIn,
    scheduleData,
    // ActionDetailModal (创建)
    isHabitCreateModalVisible,
    setIsHabitCreateModalVisible,
    parentPlanId,
    setParentPlanId,
    createInitialTime,
    setCreateInitialTime,
    plans,
    handleCreateHabitSubmit,
    // VisionDetailModal
    isVisionDetailVisible,
    setIsVisionDetailVisible,
    loadPlans,
    // PlanDetailModal
    isPlanDetailVisible,
    setIsPlanDetailVisible,
    // ProjectDetailModal
    selectedProject,
    setSelectedProject,
    handleOpenHabitCreator,
    handleOpenPlanDetail,
    navigation,
    // SearchOverlay
    searchVisible,
    setSearchVisible,
}) {
    const ac = useAdaptiveColors('schedule');

    return (
        <>
            {/* --- Modals for Plans --- */}
            <ActionDetailModal
                visible={isHabitDetailVisible}
                onClose={() => {
                    setIsHabitDetailVisible(false);
                    setSelectedPlan(null);
                    scheduleData.onRefresh?.();
                }}
                habit={selectedPlan}
                linkedItems={selectedPlanItems}
                onCheckIn={async (planId, date, value, unit) => {
                    await performCheckIn(planId, date, value, unit, selectedPlan);
                    scheduleData.loadHabitLogs();
                }}
                onUpdateItems={async (newItems) => {
                    setSelectedPlanItems(newItems);
                    if (selectedPlan) {
                        const currentIds = selectedPlanItems.map((i) => i.id);
                        for (const item of newItems) {
                            if (!currentIds.includes(item.id)) {
                                await linkHabitToItem(selectedPlan.id, item.id);
                            }
                        }
                        const refreshed = await getHabitLinkedItems(selectedPlan.id);
                        setSelectedPlanItems(refreshed);
                    }
                }}
                onUpdate={() => {
                    scheduleData.onRefresh?.();
                    if (selectedPlan) {
                        getHabitLinkedItems(selectedPlan.id).then((items) =>
                            setSelectedPlanItems(items),
                        );
                    }
                }}
                onDelete={scheduleData.handleDeletePlan}
            />

            {/* Create Habit Modal */}
            <ActionDetailModal
                visible={isHabitCreateModalVisible}
                onClose={() => {
                    setIsHabitCreateModalVisible(false);
                    setParentPlanId(null);
                    setCreateInitialTime?.(null);
                }}
                isCreateMode={true}
                initialTime={createInitialTime}
                parentPlan={plans.find((p) => p.id === parentPlanId)}
                onCreate={handleCreateHabitSubmit}
                onUpdate={scheduleData.onRefresh}
            />

            <VisionDetailModal
                visible={isVisionDetailVisible}
                onClose={() => {
                    setIsVisionDetailVisible(false);
                    setSelectedPlan(null);
                    loadPlans();
                }}
                plan={selectedPlan}
                onProjectPress={(proj) => {
                    setSelectedPlan(null);
                    setTimeout(() => setSelectedProject(proj), 100);
                }}
                onDelete={scheduleData.handleDeletePlan}
            />

            <PlanDetailModal
                visible={isPlanDetailVisible}
                onClose={() => {
                    setIsPlanDetailVisible(false);
                    setSelectedPlan(null);
                    loadPlans();
                }}
                plan={selectedPlan}
                onDelete={scheduleData.handleDeletePlan}
            />

            <ProjectDetailModal
                visible={!!selectedProject}
                onClose={() => {
                    setSelectedProject(null);
                    loadPlans();
                }}
                project={selectedProject}
                onUpdate={loadPlans}
                onEditProject={(project) => {
                    const bioItem = {
                        id: project.id,
                        title: project.title,
                        content: project.content,
                        date: project.start_date || new Date().toISOString().split('T')[0],
                        images: project.images
                            ? typeof project.images === 'string'
                                ? JSON.parse(project.images)
                                : project.images
                            : [],
                        type: 'project',
                    };

                    navigation.navigate('BioDetail', {
                        bioItem: bioItem,
                        onSave: async (updatedItem) => {
                            await updatePlanDetails(
                                project.id,
                                updatedItem.title,
                                updatedItem.content,
                                updatedItem.date,
                                updatedItem.images,
                            );
                            await updatePlanStartDate(project.id, updatedItem.date);
                            // BUG #4 fix: 同步项目内容中的 @提及链接
                            await syncMentionLinks(project.id, project.type || 'project', updatedItem.content || '');
                            loadPlans();
                            setSelectedProject((prev) => ({
                                ...prev,
                                title: updatedItem.title,
                                content: updatedItem.content,
                                start_date: updatedItem.date,
                                images: updatedItem.images,
                            }));
                        },
                    });
                }}
                onOpenHabit={(habit) => {
                    setSelectedProject(null);
                    setTimeout(() => {
                        setSelectedPlan(habit);
                        setIsHabitDetailVisible(true);
                    }, 100);
                }}
                onAddHabit={(projectId) => {
                    setSelectedProject(null);
                    setTimeout(() => {
                        handleOpenHabitCreator(projectId);
                    }, 100);
                }}
            />

            {/* Search Overlay */}
            <SearchOverlay
                visible={searchVisible}
                onClose={() => setSearchVisible(false)}
                data={plans}
                filterFn={(item, query) => {
                    const q = query.toLowerCase();
                    return (
                        item.title?.toLowerCase().includes(q) ||
                        item.content?.toLowerCase().includes(q)
                    );
                }}
                renderItem={({ item }) => (
                    <Bounceable
                        onPress={() => handleOpenPlanDetail(item, item.type)}
                        style={{
                            backgroundColor: ac.cardBg,
                            borderRadius: 20,
                            padding: 16,
                            marginBottom: 10,
                            marginHorizontal: 4,
                            shadowColor: ac.shadow,
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.05,
                            shadowRadius: 6,
                            elevation: 2,
                            borderWidth: 1,
                            borderColor: ac.cardBorder,
                        }}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                            <View
                                style={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: 4,
                                    backgroundColor:
                                        item.type === 'goal' ? '#1C1C1E' :
                                            item.type === 'project' ? '#007AFF' :
                                                item.type === 'habit' ? '#3C3C43' : ac.text3,
                                    marginRight: 8,
                                }}
                            />
                            <Text style={{ fontSize: 13, color: ac.text3 }}>
                                {item.type === 'goal' ? '目标' : item.type === 'project' ? '项目' : item.type === 'habit' ? '行动' : item.type}
                            </Text>
                        </View>
                        <Text
                            style={{
                                fontSize: 17,
                                fontWeight: '600',
                                color: ac.text1,
                                marginBottom: 4,
                            }}
                            numberOfLines={2}
                        >
                            {item.title}
                        </Text>
                        {item.content ? (
                            <Text
                                style={{ fontSize: 13, color: ac.text2, lineHeight: 18 }}
                                numberOfLines={2}
                            >
                                {item.content}
                            </Text>
                        ) : null}
                    </Bounceable>
                )}
                placeholder="搜索目标/项目/行动..."
                keyExtractor={(item) => item.id}
            />
        </>
    );
}

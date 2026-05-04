/**
 * ThoughtsModals — 想法页面的所有模态框集合
 * 
 * 从 ThoughtsScreen.js 提取。包含：
 * ActionDetailModal (查看/创建)、VisionDetailModal、PlanDetailModal、
 * ProjectDetailModal、MoveThoughtModal、SearchOverlay。
 */

import React from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import ActionDetailModal from '@features/Schedule/components/ActionDetailModal';
import VisionDetailModal from '@features/Schedule/components/VisionDetailModal';
import PlanDetailModal from '@features/Schedule/components/PlanDetailModal';
import ProjectDetailModal from '@features/Schedule/components/ProjectDetailModal';
import MoveThoughtModal from '../components/MoveThoughtModal';
import SearchOverlay from '@shared/components/ui/SearchOverlay';
import {
    linkHabitToItem,
    getHabitLinkedItems,
    updateThoughtsParent,
} from '@shared/database';

export default function ThoughtsModals({
    // ActionDetailModal (查看)
    isHabitDetailVisible, setIsHabitDetailVisible,
    selectedPlan, setSelectedPlan,
    selectedPlanItems, setSelectedPlanItems,
    scheduleData,
    // ActionDetailModal (创建)
    isHabitCreateModalVisible, setIsHabitCreateModalVisible,
    parentPlanId, setParentPlanId,
    plans, handleCreateHabitSubmit,
    // VisionDetailModal
    isVisionDetailVisible, setIsVisionDetailVisible,
    loadPlans,
    // PlanDetailModal
    isPlanDetailVisible, setIsPlanDetailVisible,
    // ProjectDetailModal
    selectedProject, setSelectedProject,
    // MoveThoughtModal
    isMoveModalVisible, setMoveModalVisible,
    selectedThoughtIds, setSelectedThoughtIds,
    thoughts, setIsSelectionMode, loadThoughts,
    currentPileId, excludeIds,
    // SearchOverlay
    searchVisible, setSearchVisible,
    searchItems,
    renderThoughtOrPile,
    navigation,
}) {
    return (
        <>
            {/* ActionDetailModal（查看） */}
            <ActionDetailModal
                visible={isHabitDetailVisible}
                onClose={() => {
                    setIsHabitDetailVisible(false);
                    setSelectedPlan(null);
                    scheduleData.onRefresh?.();
                }}
                habit={selectedPlan}
                linkedItems={selectedPlanItems}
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
            />

            {/* ActionDetailModal（创建） */}
            <ActionDetailModal
                visible={isHabitCreateModalVisible}
                onClose={() => {
                    setIsHabitCreateModalVisible(false);
                    setParentPlanId(null);
                }}
                isCreateMode={true}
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
                    setIsVisionDetailVisible(false);
                    setSelectedPlan(null);
                    navigation?.navigate("SchedulePlanDetail", {
                        detailType: "project",
                        plan: proj,
                    });
                }}
            />

            <PlanDetailModal
                visible={isPlanDetailVisible}
                onClose={() => {
                    setIsPlanDetailVisible(false);
                    setSelectedPlan(null);
                    loadPlans();
                }}
                plan={selectedPlan}
            />

            <ProjectDetailModal
                visible={!!selectedProject}
                onClose={() => {
                    setSelectedProject(null);
                    loadPlans();
                }}
                project={selectedProject}
                onOpenHabit={(habit) => {
                    setSelectedProject(null);
                    navigation?.navigate("SchedulePlanDetail", {
                        detailType: "habit",
                        plan: habit,
                    });
                }}
            />

            {/* MoveThoughtModal */}
            <MoveThoughtModal
                visible={isMoveModalVisible}
                onClose={() => setMoveModalVisible(false)}
                onMove={async (targetPileId) => {
                    try {
                        const idsToMove = [];
                        let hasDiary = false;
                        for (const id of Array.from(selectedThoughtIds)) {
                            const item = thoughts.find((t) => t.id === id);
                            if (item && item.type === 'diary') {
                                hasDiary = true;
                            } else {
                                idsToMove.push(id);
                            }
                        }
                        if (idsToMove.length > 0) {
                            await updateThoughtsParent(idsToMove, targetPileId);
                        }
                        setMoveModalVisible(false);
                        setIsSelectionMode(false);
                        setSelectedThoughtIds(new Set());
                        await loadThoughts();
                        if (hasDiary) {
                            Alert.alert('部分移动成功', '日记暂不支持移动，仅移动了想法。');
                        } else {
                            Alert.alert('移动成功', '也就是换个地方待着呗~');
                        }
                    } catch (e) {
                        console.error('Move failed:', e);
                        Alert.alert('移动失败', '出了点小问题，再试一次？');
                    }
                }}
                currentPileId={currentPileId}
                excludeIds={excludeIds}
            />

            {/* SearchOverlay */}
            <SearchOverlay
                visible={searchVisible}
                onClose={() => setSearchVisible(false)}
                data={searchItems || thoughts}
                filterFn={(item, query) => {
                    const q = query.toLowerCase();
                    return (
                        item.title?.toLowerCase().includes(q) ||
                        item.content?.toLowerCase().includes(q)
                    );
                }}
                renderItem={({ item }) => (
                    <View style={styles.searchResultCell}>
                        {renderThoughtOrPile(item)}
                    </View>
                )}
                placeholder="搜索想法..."
                keyExtractor={(item) => item.id}
                numColumns={2}
                columnWrapperStyle={styles.searchResultRow}
            />
        </>
    );
}

const styles = StyleSheet.create({
    searchResultRow: {
        justifyContent: 'space-between',
        paddingHorizontal: 8,
    },
    searchResultCell: {
        width: '48%',
        minWidth: 0,
    },
});

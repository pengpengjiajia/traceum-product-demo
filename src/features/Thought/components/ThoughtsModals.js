/**
 * ThoughtsModals — 想法页面的所有模态框集合
 * 
 * 从 ThoughtsScreen.js 提取。包含：
 * ActionDetailModal (查看/创建)、VisionDetailModal、PlanDetailModal、
 * ProjectDetailModal、SearchOverlay。
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import ActionDetailModal from '@features/Schedule/components/ActionDetailModal';
import VisionDetailModal from '@features/Schedule/components/VisionDetailModal';
import PlanDetailModal from '@features/Schedule/components/PlanDetailModal';
import ProjectDetailModal from '@features/Schedule/components/ProjectDetailModal';
import SearchOverlay from '@shared/components/ui/SearchOverlay';
import {
    linkHabitToItem,
    getHabitLinkedItems,
    searchThoughtHomeCards,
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
    // SearchOverlay
    searchVisible, setSearchVisible,
    renderThoughtOrPile,
    navigation,
}) {
    const searchHomeThoughts = React.useCallback(
        (query) => searchThoughtHomeCards(query),
        [],
    );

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

            {/* SearchOverlay */}
            <SearchOverlay
                visible={searchVisible}
                onClose={() => setSearchVisible(false)}
                searchFn={searchHomeThoughts}
                renderItem={({ item, closeSearch }) => (
                    <View style={styles.searchResultCell}>
                        {renderThoughtOrPile(item, { onNavigateStart: closeSearch })}
                    </View>
                )}
                placeholder=""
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

import { useCallback } from "react";
import {
    getItem,
    getPlanById,
    getStageById,
    getThought,
    updateItem as updateItemDB,
} from "@shared/database";

const useGraphNodeNavigation = ({
    plans = [],
    onOpenPlanDetail,
    navigation,
    onBeforeNavigate,
}) => useCallback((node) => {
    onBeforeNavigate?.();

    const nodeType = node.type;
    const nodeId = String(node.id);

    if (nodeType === "thought" || nodeType === "diary") {
        (async () => {
            try {
                const row = await getThought(nodeId);
                const bioItem = row
                    ? { ...row, type: row.type || nodeType }
                    : { id: nodeId, title: node.title, type: nodeType };
                navigation?.navigate("BioDetail", {
                    bioItem,
                    onSave: null,
                    onDelete: null,
                });
            } catch (_error) {
                navigation?.navigate("BioDetail", {
                    bioItem: { id: nodeId, title: node.title, type: nodeType },
                    onSave: null,
                    onDelete: null,
                });
            }
        })();
    } else if (nodeType === "item") {
        (async () => {
            try {
                let fullItem = await getItem(nodeId);
                if (!fullItem && !isNaN(nodeId)) {
                    fullItem = await getItem(Number(nodeId));
                }
                if (fullItem && fullItem.title) {
                    navigation?.navigate("AddItem", {
                        item: fullItem,
                        categoryTitle: "实体详情",
                        onSave: async (updatedItem) => {
                            try {
                                await updateItemDB(updatedItem);
                            } catch (e) {
                                console.error("[GraphNodePress] updateItem failed:", e);
                            }
                            return updatedItem.id;
                        },
                    });
                }
            } catch (e) {
                console.error("[GraphNodePress] getItem failed:", e);
            }
        })();
    } else if (nodeType === "habit" || nodeType === "goal" || nodeType === "project") {
        (async () => {
            try {
                const planRow = await getPlanById(nodeId);
                if (planRow) {
                    onOpenPlanDetail?.(planRow, planRow.type);
                } else {
                    const plan = plans.find((p) => String(p.id) === nodeId);
                    if (plan) onOpenPlanDetail?.(plan, plan.type);
                }
            } catch (e) {
                console.error("[GraphNodePress] get plan failed:", e);
            }
        })();
    } else if (nodeType === "stage") {
        (async () => {
            try {
                const stageRow = await getStageById(nodeId);
                const planIdToFind = stageRow ? stageRow.plan_id : node.parent_id;
                if (planIdToFind) {
                    const parentPlan = await getPlanById(planIdToFind);
                    if (parentPlan) {
                        onOpenPlanDetail?.(parentPlan, parentPlan.type);
                    }
                }
            } catch (e) {
                console.error("[GraphNodePress] get stage/plan failed:", e);
            }
        })();
    } else if (nodeType === "category") {
        (async () => {
            try {
                const {
                    getOrCreateCategoryBoard,
                    getOrCreateUncategorizedBoard,
                } = require("@shared/database");

                if (nodeId === "__all__" || nodeId === "__uncategorized__") {
                    const board = await getOrCreateUncategorizedBoard();
                    if (board) {
                        navigation?.navigate({
                            name: "Whiteboard",
                            params: { board, categoryId: "__uncategorized__" },
                            key: "wb_uncategorized",
                        });
                    }
                } else {
                    const board = await getOrCreateCategoryBoard(nodeId, node.title);
                    if (board) {
                        navigation?.navigate({
                            name: "Whiteboard",
                            params: { board, categoryId: nodeId },
                            key: `wb_${nodeId}`,
                        });
                    }
                }
            } catch (e) {
                console.error("[GraphNodePress] get category board failed:", e);
            }
        })();
    }
}, [navigation, onBeforeNavigate, onOpenPlanDetail, plans]);

export default useGraphNodeNavigation;

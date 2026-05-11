import { useCallback } from "react";
import {
    getItem,
    getPlanById,
    getStageById,
    getThought,
    updateItem as updateItemDB,
} from "@shared/database";
import { openWhiteboard } from "@shared/navigation/openWhiteboard";

const useGraphNodeNavigation = ({
    plans = [],
    onOpenPlanDetail,
    navigation,
    onCloseGraph,
}) => useCallback((node) => {
    if (!node?.type || !node?.id) return; // ★ 防御：无效节点不导航
    const nodeType = node.type;
    const nodeId = String(node.id);
    const withGraphSourceParams = (params = {}) => ({
        ...params,
        source: "relationshipGraph",
        returnToGraph: true,
    });
    const pushFromGraph = (screenName, params) => {
        // ★ 先关闭图谱 overlay，再导航（避免 Android WebView + push 冲突闪退）
        onCloseGraph?.();
        const doNavigate = () => {
            const stackNavigation = typeof navigation?.push === "function"
                ? navigation
                : navigation?.getParent?.();
            if (typeof stackNavigation?.push === "function") {
                stackNavigation.push(screenName, withGraphSourceParams(params));
                return;
            }
            navigation?.navigate(screenName, withGraphSourceParams(params));
        };
        // 延迟让图谱关闭动画完成，防止 Android native 层冲突
        setTimeout(doNavigate, 120);
    };

    if (nodeType === "thought" || nodeType === "diary") {
        (async () => {
            try {
                const row = await getThought(nodeId);
                const bioItem = row
                    ? { ...row, type: row.type || nodeType }
                    : { id: nodeId, title: node.title, type: nodeType };
                pushFromGraph("BioDetail", {
                    bioItem,
                    onSave: null,
                    onDelete: null,
                });
            } catch (_error) {
                pushFromGraph("BioDetail", {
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
                    pushFromGraph("AddItem", {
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
                        openWhiteboard(navigation, {
                            board,
                            categoryId: "__uncategorized__",
                            source: "relationshipGraph",
                            returnToGraph: true,
                        });
                    }
                } else {
                    const board = await getOrCreateCategoryBoard(nodeId, node.title);
                    if (board) {
                        openWhiteboard(navigation, {
                            board,
                            categoryId: nodeId,
                            source: "relationshipGraph",
                            returnToGraph: true,
                        });
                    }
                }
            } catch (e) {
                console.error("[GraphNodePress] get category board failed:", e);
            }
        })();
    }
}, [navigation, onCloseGraph, onOpenPlanDetail, plans]);

export default useGraphNodeNavigation;

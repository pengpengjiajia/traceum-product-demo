import { useState, useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import { formatLocalDate, getTodayDate } from "@shared/utils/date";
import {
    getPlans, deletePlan, updatePlanStartDate,
    checkInHabit, removeHabitLog, getAllHabitLogs,
    getHabitLinkedItems,
    deleteFocusSessionsByPlanDate,
} from '@shared/database';
import { useLanguage } from "@shared/i18n";
import { prompt } from "@shared/services/platformDialogs";

const normalizeUnit = (unit) => (typeof unit === "string" ? unit.trim() : "");
const isQuantifiableUnit = (unit) => {
    const normalized = normalizeUnit(unit);
    return normalized.length > 0 && normalized !== "次";
};

const getPlannedMinutes = (plan) => {
    if (!plan?.start_time || !plan?.end_time) return 0;
    const [sh, sm] = plan.start_time.split(':').map(Number);
    const [eh, em] = plan.end_time.split(':').map(Number);
    return (eh * 60 + em) - (sh * 60 + sm);
};

const findQuantificationTarget = (linkedItems = []) => {
    const linkedTarget = linkedItems.find((item) => isQuantifiableUnit(item.link_unit));
    if (linkedTarget) {
        return {
            source: "linkedItem",
            unit: normalizeUnit(linkedTarget.link_unit),
            itemTitle: linkedTarget.title,
        };
    }

    return null;
};

const requestCheckInValue = (plan, target, t) =>
    new Promise((resolve) => {
        const unit = target?.unit || "";
        const subject =
            target?.itemTitle ||
            plan?.title ||
            t("schedule.alerts.checkInFallbackSubject", "本次行动");
        prompt(
            t("schedule.alerts.checkInValueTitle", "记录完成量"),
            t(
                "schedule.alerts.checkInValueMessage",
                "请输入「{{subject}}」本次完成的数值（单位：{{unit}}）",
                { subject, unit },
            ),
            [
                {
                    text: t("common.cancel", "取消"),
                    style: "cancel",
                    onPress: () => resolve(null),
                },
                {
                    text: t("common.confirm", "确定"),
                    onPress: (text) => {
                        const value = parseFloat(String(text || "").replace(",", "."));
                        if (!Number.isFinite(value) || value <= 0) {
                            Alert.alert(
                                t("schedule.alerts.invalidValueTitle", "数值无效"),
                                t("schedule.alerts.invalidValueMessage", "请输入大于 0 的数字"),
                            );
                            resolve(null);
                            return;
                        }
                        resolve(value);
                    },
                },
            ],
            "plain-text",
            "",
            "decimal-pad",
        );
    });

// onNeedQuantification: 当打卡需要用户填写数值时的回调，传入 plan 对象
export const useScheduleData = (onNeedQuantification) => {
    const { t } = useLanguage();
    const [plans, setPlans] = useState([]);
    const [habitLogs, setHabitLogs] = useState({});
    const [habitMoods, setHabitMoods] = useState({});


    // Initial Load
    const loadPlans = useCallback(async () => {
        try {
            const data = await getPlans();
            setPlans(data);
        } catch (e) {
            console.error("Failed to load plans", e);
        }
    }, []);

    const loadHabitLogs = useCallback(async () => {
        try {
            const logs = await getAllHabitLogs();
            const logsMap = {};
            const moodsMap = {};
            logs.forEach(log => {
                if (!logsMap[log.plan_id]) {
                    logsMap[log.plan_id] = new Set();
                }
                logsMap[log.plan_id].add(log.date);
                // 第一版隐藏情绪入口；这里仅保留旧数据映射，避免历史 mood 丢失。
                if (log.mood != null) {
                    if (!moodsMap[log.plan_id]) moodsMap[log.plan_id] = {};
                    moodsMap[log.plan_id][log.date] = log.mood;
                }
            });
            setHabitLogs(logsMap);
            setHabitMoods(moodsMap);
        } catch (e) {
            console.error("Failed to load habit logs", e);
        }
    }, []);



    const onRefresh = useCallback(async () => {
        await Promise.all([loadPlans(), loadHabitLogs()]);
    }, [loadPlans, loadHabitLogs]);

    // Initial fetch
    useEffect(() => {
        onRefresh();
    }, [onRefresh]);


    // Actions
    const handleDeletePlan = async (id) => {
        try {
            const deleted = await deletePlan(id);
            if (!deleted) {
                Alert.alert(
                    t("common.deleteFailed", "删除失败"),
                    t("schedule.alerts.deletePlanFailedMessage", "无法删除该计划"),
                );
                return false;
            }

            await Promise.all([loadPlans(), loadHabitLogs()]);
            return true;
        } catch (e) {
            console.error("Delete failed", e);
            Alert.alert(
                t("common.deleteFailed", "删除失败"),
                t("schedule.alerts.deletePlanFailedMessage", "无法删除该计划"),
            );
            return false;
        }
    };

    const handleCheckIn = async (id, dateStr, options = {}) => {
        try {
            const ensureOnly = options?.ensureOnly === true;
            const checkInSource = options?.source;
            const isChecked = habitLogs[id]?.has(dateStr);
            if (isChecked) {
                if (ensureOnly) {
                    return { checked: true, alreadyChecked: true, planId: id, dateStr };
                }

                // 取消打卡 — 同时删除对应的 focus_session
                await removeHabitLog(id, dateStr);
                await deleteFocusSessionsByPlanDate(id, dateStr);
                loadHabitLogs();
                return { cancelled: true };
            }

            // 查找该行动对象
            const plan = plans.find(p => p.id === id);

            const linkedItems = await getHabitLinkedItems(id);
            const quantificationTarget = findQuantificationTarget(linkedItems);

            if (quantificationTarget && (checkInSource === "durationScrub" || checkInSource === "focusTimer")) {
                const value = await requestCheckInValue(plan, quantificationTarget, t);
                if (value == null) {
                    return { cancelled: true };
                }

                await checkInHabit(id, dateStr, value, quantificationTarget.unit);
                loadHabitLogs();

                return {
                    checked: true,
                    planId: id,
                    plannedMinutes: getPlannedMinutes(plan),
                    dateStr,
                    value,
                    unit: quantificationTarget.unit,
                };
            }

            // 只有关联实体存在非“次”的显式单位时，才需要补充完成量。
            if (quantificationTarget && onNeedQuantification) {
                onNeedQuantification(plan);
                return { needsQuantification: true };
            }

            // 普通打卡（实体单位是“次”或没有关联实体单位）
            await checkInHabit(id, dateStr);
            loadHabitLogs();

            // 返回计划时长信息，让调用方决定如何处理专注记录
            return { checked: true, planId: id, plannedMinutes: getPlannedMinutes(plan), dateStr };
        } catch (e) {
            console.error("Check-in failed", e);
            return { error: true };
        }
    };

    const handleSkipHabit = async (habit, overdueDate) => {
        Alert.alert(
            t("schedule.alerts.skipHabitTitle", "放弃此次"),
            t("schedule.alerts.skipHabitMessage", "确定要放弃上次未完成的任务吗？（将不会记录）"),
            [
                { text: t("common.cancel", "取消"), style: "cancel" },
                {
                    text: t("schedule.alerts.confirmSkipHabit", "确定放弃"),
                    style: "destructive",
                    onPress: async () => {
                        const newStartStr = getTodayDate();
                        await updatePlanStartDate(habit.id, newStartStr);
                        loadPlans();
                    }
                }
            ]
        );
    };

    const handleDelayHabit = async (habit, overdueDate) => {
        Alert.alert(
            t("schedule.alerts.delayHabitTitle", "顺延任务"),
            t("schedule.alerts.delayHabitMessage", "确定要将上次任务顺延到今天吗？"),
            [
                { text: t("common.cancel", "取消"), style: "cancel" },
                {
                    text: t("schedule.alerts.confirmDelayHabit", "确定顺延"),
                    onPress: async () => {
                        // Calculate diff
                        const today = new Date();
                        // Logic from MemoryScreen: shift start date by diff
                        // For now, simpler: just set start date effectively to realign
                        // If we want to strictly keep the interval structure, we shift start date.

                        const originalStart = new Date(habit.start_date || habit.created_at);
                        const overdueD = new Date(overdueDate);
                        const diff = today - overdueD;

                        const newStart = new Date(originalStart.getTime() + diff);
                        const newStartStr = formatLocalDate(newStart);

                        await updatePlanStartDate(habit.id, newStartStr);
                        loadPlans();
                        Alert.alert(
                            t("schedule.alerts.delayedTitle", "已顺延"),
                            t("schedule.alerts.delayedMessage", "任务已移动到今天，请记得打卡！"),
                        );
                    }
                }
            ]
        );
    };



    return {
        plans,
        habitLogs,
        habitMoods,
        onRefresh,
        loadPlans,
        loadHabitLogs,
        handleDeletePlan,
        handleCheckIn,
        handleSkipHabit,
        handleDelayHabit,
    };
};

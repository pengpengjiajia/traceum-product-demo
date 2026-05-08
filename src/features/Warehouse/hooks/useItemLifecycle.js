import { useState, useCallback } from "react";
import { Alert } from "react-native";
import { StackActions } from '@react-navigation/native';
import { addItemLog, getItemLogs, iterateItem } from "@shared/database";
import { useLanguage } from "@shared/i18n";
import { getTodayDate } from "@shared/utils/date";
import { CUSTOM_DETAIL_MODE } from "../constants/detailTemplate";

/**
 * useItemLifecycle
 * 管理实体的生命周期状态转换逻辑：
 * - 状态切换（冷落期/告别时注入日期属性）
 * - 告别反思 Modal 状态
 * - 确认告别（写入 item_log）
 * - 告别并更新（创建接替实体 + 导航）
 * - 删除实体
 */
export function useItemLifecycle({
    item,
    status,
    setStatus,
    statusRef,
    basicPropertiesRef,
    customFieldsRef,
    activeTemplateIdRef,
    selectedCategoryRef,
    setBasicProperties,
    saveData,
    navigation,
    onDelete,
    setAutoLogs,
}) {
    const { t } = useLanguage();
    const [showFarewellModal, setShowFarewellModal] = useState(false);
    const [farewellReflection, setFarewellReflection] = useState('');
    const [farewellImages, setFarewellImages] = useState([]);

    // 简化后的状态切换：点击状态后直接注入对应的日期数据项到 basicProperties
    const handleStatusChange = useCallback((newStatus) => {
        if (status === "告别") return;
        if (newStatus === status) return;

        // 告别时弹出反思 Modal，不直接切换状态
        if (newStatus === "告别") {
            setShowFarewellModal(true);
            return;
        }

        setStatus(newStatus);
        if (statusRef) statusRef.current = newStatus;

            const today = getTodayDate();

        // 点击「冷落期」时，注入「开始落灰」日期数据项
        if (newStatus === "冷落期") {
            const alreadyHas = basicPropertiesRef.current.some(
                (p) => p.label === "开始落灰",
            );
            if (!alreadyHas) {
                setBasicProperties((prev) => [
                    ...prev,
                    {
                        id: "prop_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
                        label: "开始落灰",
                        value: today,
                        type: "date",
                    },
                ]);
            }
        }
    }, [status, setStatus, basicPropertiesRef, setBasicProperties]);

    // 确认告别（仅告别，不迭代）
    const handleConfirmFarewell = useCallback(async () => {
        const today = getTodayDate();
        
        // 🔴 关键：同步写入 statusRef + basicPropertiesRef
        // React 的 setState 是异步 batch，saveData() 通过 ref 读取数据
        // 必须在 saveData() 之前直接同步写入 ref，否则数据库将持久化旧值
        setStatus("告别");
        if (statusRef) statusRef.current = "告别";

        // 注入告别日期 — 同时写入 state 和 ref
        const alreadyHas = basicPropertiesRef.current.some(
            (p) => p.label === "告别日期",
        );
        if (!alreadyHas) {
            const farewellDateProp = {
                id: "prop_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
                label: "告别日期",
                value: today,
                type: "date",
            };
            // 直接同步写入 ref（saveData 读的是 basicPropertiesRef.current）
            basicPropertiesRef.current = [...basicPropertiesRef.current, farewellDateProp];
            // 同步写入 state（UI 渲染用）
            setBasicProperties(basicPropertiesRef.current);
        }
        
        // 执行 saveData 获取实体 ID（此时 statusRef 和 basicPropertiesRef 都已是最新值）
        let savedId = item?.id;
        if (saveData) {
            savedId = await saveData();
        }

        // 保存反思为实体小记（item_log）
        if (savedId && (farewellReflection.trim() || farewellImages.length > 0)) {
            await addItemLog(
                savedId,
                "farewell",
                null,
                farewellReflection.trim() || "告别实体",
                today,
                farewellImages.length > 0 ? farewellImages : null,
            );
            // 刷新行动记录列表
            const logs = await getItemLogs(savedId);
            setAutoLogs(logs || []);
        }

        setShowFarewellModal(false);
        setFarewellReflection('');
        setFarewellImages([]);
        
        // 告别成功后，返回实体博物馆 (先清理当前堆栈以防止跨 Tab 留存空白页面)
        if (savedId) {
            try {
                navigation.dispatch(StackActions.pop(1));
            } catch (_error) {
                if (navigation.canGoBack()) navigation.goBack();
            }
            // 确保跳转前预留动画清理时间
            setTimeout(() => {
                navigation.navigate("Museum");
            }, 50);
        }
    }, [
        item, farewellReflection, farewellImages, saveData, navigation,
        setStatus, statusRef, basicPropertiesRef, setBasicProperties, setAutoLogs,
    ]);

    // 告别并更新：告别旧实体 + 创建接替实体 + 跳转
    const handleFarewellAndIterate = useCallback(async () => {
        // 🔴 关键：迭代前先同步标记告别状态到 ref，确保 saveData 持久化时状态正确
        setStatus("告别");
        if (statusRef) statusRef.current = "告别";

        // 注入告别日期 — 同时写入 ref 和 state
        const today = getTodayDate();
        const alreadyHas = basicPropertiesRef.current.some(
            (p) => p.label === "告别日期",
        );
        if (!alreadyHas) {
            const farewellDateProp = {
                id: "prop_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
                label: "告别日期",
                value: today,
                type: "date",
            };
            basicPropertiesRef.current = [...basicPropertiesRef.current, farewellDateProp];
            setBasicProperties(basicPropertiesRef.current);
        }

        let savedId = item?.id;
        if (saveData) {
            savedId = await saveData();
        }

        if (!savedId) {
            Alert.alert(
                t("common.notice", "提示"),
                t("warehouse.detail.saveEntityFailedForUpdate", "保存实体失败，无法进行更新"),
            );
            return;
        }

        // 先保存反思为实体小记
        if (farewellReflection.trim() || farewellImages.length > 0) {
            await addItemLog(
                savedId,
                "farewell",
                null,
                farewellReflection.trim() || "告别实体（更新）",
                today,
                farewellImages.length > 0 ? farewellImages : null,
            );
        }

        // 调用迭代函数时传入当前页面 ref 快照，避免 DB 旧快照覆盖原实体详情数据。
        const categoryId = selectedCategoryRef?.current || item?.category_id || null;
        const currentDetailTemplateId =
            activeTemplateIdRef?.current && activeTemplateIdRef.current !== CUSTOM_DETAIL_MODE
                ? activeTemplateIdRef.current
                : null;
        const newId = await iterateItem(savedId, categoryId, undefined, {
            basicProperties: basicPropertiesRef.current,
            customFields: customFieldsRef?.current || [],
            detailTemplateId: currentDetailTemplateId,
        });

        setShowFarewellModal(false);
        setFarewellReflection('');
        setFarewellImages([]);

        if (newId) {
            // 更新完成后跳转到旧物博物馆，陪伴已告别的旧物
            try {
                navigation.dispatch(StackActions.pop(1));
            } catch (_error) {
                if (navigation.canGoBack()) navigation.goBack();
            }
            setTimeout(() => {
                navigation.navigate("Museum");
            }, 50);
        } else {
            Alert.alert(
                t("warehouse.detail.updateFailedTitle", "更新失败"),
                t("warehouse.detail.retry", "请重试"),
            );
        }
    }, [
        item, farewellReflection, farewellImages,
        saveData, setStatus, statusRef, basicPropertiesRef, customFieldsRef,
        activeTemplateIdRef, selectedCategoryRef, setBasicProperties, navigation, t,
    ]);

    // 删除实体
    const handleDelete = useCallback(() => {
        Alert.alert(t("warehouse.detail.deleteEntity", "删除实体"), t("warehouse.detail.deleteEntityConfirm", "确定要删除这个实体吗？操作无法撤销。"), [
            { text: t("common.cancel", "取消"), style: "cancel" },
            {
                text: t("warehouse.detail.confirmDelete", "确定删除"),
                style: "destructive",
                onPress: async () => {
                    if (onDelete) {
                        await onDelete();
                    }
                    navigation.goBack();
                },
            },
        ]);
    }, [onDelete, navigation, t]);

    const cancelFarewell = useCallback(() => {
        setShowFarewellModal(false);
        setFarewellReflection('');
        setFarewellImages([]);
    }, []);

    return {
        // 状态
        showFarewellModal,
        farewellReflection,
        setFarewellReflection,
        farewellImages,
        setFarewellImages,
        // 处理函数
        handleStatusChange,
        handleConfirmFarewell,
        handleFarewellAndIterate,
        handleDelete,
        cancelFarewell,
    };
}

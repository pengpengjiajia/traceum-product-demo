import { useState, useCallback } from "react";
import { Alert } from "react-native";
import { addItemLog, getItemLogs, iterateItem, getItem } from "@shared/database";

/**
 * useItemLifecycle
 * 管理实体的生命周期状态转换逻辑：
 * - 状态切换（冷落期/告别时注入日期属性）
 * - 告别反思 Modal 状态
 * - 确认告别（写入 item_log）
 * - 告别并迭代（创建继任实体 + 导航）
 * - 删除实体
 */
export function useItemLifecycle({
    item,
    status,
    setStatus,
    basicPropertiesRef,
    setBasicProperties,
    saveData,
    navigation,
    route,
    onDelete,
    setAutoLogs,
}) {
    const [showFarewellModal, setShowFarewellModal] = useState(false);
    const [farewellReflection, setFarewellReflection] = useState('');
    const [farewellImages, setFarewellImages] = useState([]);

    // 简化后的状态切换：点击状态后直接注入对应的日期数据项到 basicProperties
    const handleStatusChange = useCallback((newStatus) => {
        if (newStatus === status) return;

        // 告别时弹出反思 Modal，不直接切换状态
        if (newStatus === "告别") {
            setShowFarewellModal(true);
            return;
        }

        setStatus(newStatus);

        const today = new Date().toISOString().split("T")[0];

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
        const today = new Date().toISOString().split("T")[0];
        setStatus("告别");

        // 注入告别日期
        const alreadyHas = basicPropertiesRef.current.some(
            (p) => p.label === "告别日期",
        );
        if (!alreadyHas) {
            setBasicProperties((prev) => [
                ...prev,
                {
                    id: "prop_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
                    label: "告别日期",
                    value: today,
                    type: "date",
                },
            ]);
        }

        // 保存反思为实体小记（item_log）
        if (item?.id && (farewellReflection.trim() || farewellImages.length > 0)) {
            await addItemLog(
                item.id,
                "farewell",
                null,
                farewellReflection.trim() || "告别实体",
                today,
                farewellImages.length > 0 ? farewellImages : null,
            );
            // 刷新行动记录列表
            const logs = await getItemLogs(item.id);
            setAutoLogs(logs || []);
        }

        setShowFarewellModal(false);
        setFarewellReflection('');
        setFarewellImages([]);
    }, [
        item, farewellReflection, farewellImages,
        setStatus, basicPropertiesRef, setBasicProperties, setAutoLogs,
    ]);

    // 告别并迭代：告别旧实体 + 创建继任实体 + 跳转
    const handleFarewellAndIterate = useCallback(async () => {
        if (!item?.id) {
            Alert.alert("提示", "请先保存当前实体后再进行迭代");
            return;
        }

        const today = new Date().toISOString().split("T")[0];

        // 先保存反思为实体小记
        if (farewellReflection.trim() || farewellImages.length > 0) {
            await addItemLog(
                item.id,
                "farewell",
                null,
                farewellReflection.trim() || "告别实体（迭代）",
                today,
                farewellImages.length > 0 ? farewellImages : null,
            );
        }

        // 保存当前实体数据
        saveData();

        // 调用迭代函数
        const categoryId = item.category_id || null;
        const newId = await iterateItem(item.id, categoryId);

        setShowFarewellModal(false);
        setFarewellReflection('');
        setFarewellImages([]);

        if (newId) {
            const newItem = await getItem(newId);
            Alert.alert(
                "🔄 迭代成功",
                "已告别旧实体并创建继任者。是否前往编辑？",
                [
                    {
                        text: "留在这里", style: "cancel", onPress: () => {
                            setStatus("告别");
                        },
                    },
                    {
                        text: "前往新实体",
                        onPress: () => {
                            navigation.replace("AddItem", {
                                item: newItem || { id: newId },
                                categoryTitle: "继任实体",
                                onSave: route.params?.onSave,
                                onDelete: route.params?.onDelete,
                            });
                        },
                    },
                ],
            );
        } else {
            Alert.alert("迭代失败", "请重试");
        }
    }, [
        item, farewellReflection, farewellImages,
        saveData, setStatus, navigation, route,
    ]);

    // 删除实体
    const handleDelete = useCallback(() => {
        Alert.alert("删除实体", "确定要删除这个实体吗？操作无法撤销。", [
            { text: "取消", style: "cancel" },
            {
                text: "确定删除",
                style: "destructive",
                onPress: async () => {
                    if (onDelete) {
                        await onDelete();
                    }
                    navigation.goBack();
                },
            },
        ]);
    }, [onDelete, navigation]);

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

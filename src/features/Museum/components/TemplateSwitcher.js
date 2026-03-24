import React, { useRef } from "react";
import { Text, ScrollView, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from '@shared/components/ui/Bounceable';

const COLORS = {
    primaryText: '#1C1C1E',
    secondaryText: '#8E8E93',
    primary: '#007AFF',
};

/**
 * TemplateSwitcher
 * 详情模板选择器：横向滚动显示所有预设模板 + 「新增模板」按钮。
 * 切换模板时保留当前已填写的值，并将模板字段合并到 basicProperties / customFields。
 *
 * ⚠️ 滚动保护锁：Bounceable 在水平 ScrollView 内时，拖动滚动不能触发 onPress。
 * 用 isScrollingRef 追踪滚动状态，在 onPress 中提前 return。
 */
export default function TemplateSwitcher({
    detailTemplates,
    activeTemplateName,
    setActiveTemplateName,
    basicProperties,
    setBasicProperties,
    customFields,
    setCustomFields,
    fieldTemplates,
    setDetailTemplates,
    setFieldTemplates,
    getDetailTemplates,
    insertDetailTemplate,
    deleteDetailTemplate,
    insertFieldTemplate,
    getFieldTemplates,
    setPickerConfig,
    setPickerInputValue,
    setPickerVisible,
}) {
    // ── 滚动保护锁（防止滑动时触发 onPress）──────────────────────────────
    const isScrollingRef = useRef(false);

    const genId = () =>
        "prop_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);

    const handleSelectTemplate = (tpl) => {
        // 如果正在滚动，忽略本次 press（手指还在屏幕上）
        if (isScrollingRef.current) return;

        setActiveTemplateName(tpl.name);

        // 1. 提取当前已填写的值
        const currentPropValues = {};
        basicProperties.forEach((p) => {
            if (p.value) currentPropValues[p.label] = { value: p.value, type: p.type };
        });

        const currentBlockData = {};
        customFields.forEach((f) => {
            if (f.content || (f.tags && f.tags.length > 0)) {
                currentBlockData[f.title] = { content: f.content, tags: f.tags };
            }
        });

        // 2. 始终保留「开始使用」和「价格」两个基础字段
        const coreProps = [
            {
                id: genId(),
                label: "开始使用",
                value: currentPropValues["开始使用"]?.value || "",
                type: "date",
            },
            {
                id: genId(),
                label: "价格",
                value: currentPropValues["价格"]?.value || "",
                type: "price",
            },
        ];

        // 3. 追加模板中的其他字段（排除已有的 开始使用 / 价格）
        const templateProps = (tpl.infoFields || [])
            .filter((f) => f.label !== "开始使用" && f.label !== "价格")
            .map((f) => ({
                id: genId(),
                label: f.label,
                value: currentPropValues[f.label]?.value || "",
                type: f.type || "text",
            }));

        setBasicProperties([...coreProps, ...templateProps]);

        // 4. 覆盖 customBlocks
        const newBlocks = (tpl.customBlocks || []).map((b) => ({
            id: "field_" + Date.now() + Math.random().toString(36).substring(2, 6),
            title: b.title,
            content: currentBlockData[b.title]?.content || "",
            tags: currentBlockData[b.title]?.tags || [],
        }));
        setCustomFields(newBlocks);

        // 5. 同步 fieldTemplates
        (tpl.customBlocks || []).forEach((block) => {
            const existing = fieldTemplates.find((ft) => ft.title === block.title);
            if (!existing) {
                insertFieldTemplate(block.title, block.presetTags || []).then(() => {
                    getFieldTemplates().then((tpls) => setFieldTemplates(tpls));
                });
            }
        });
    };

    const handleDeleteTemplate = (tpl) => {
        Alert.alert(
            "删除模板",
            `确定要删除"${tpl.name}"模板吗？`,
            [
                { text: "取消", style: "cancel" },
                {
                    text: "删除",
                    style: "destructive",
                    onPress: () => {
                        deleteDetailTemplate(tpl.id).then(() => {
                            getDetailTemplates().then((tpls) => setDetailTemplates(tpls));
                            if (activeTemplateName === tpl.name) {
                                setActiveTemplateName("当前模板");
                            }
                        });
                    },
                },
            ],
        );
    };

    const handleAddTemplate = () => {
        if (isScrollingRef.current) return;
        setPickerInputValue('');
        setPickerConfig({
            title: '新增模板',
            subtitle: '请输入模板名称',
            showInput: true,
            options: [],
            inputPlaceholder: '输入模板名称',
            inputSubmitLabel: '保存',
            onInputSubmit: (templateName) => {
                const currentInfoFields = basicProperties.map((p) => ({
                    label: p.label,
                    type: p.type || "text",
                }));
                const currentBlocks = customFields.map((f) => ({
                    title: f.title,
                    presetTags: fieldTemplates.find((ft) => ft.title === f.title)?.presetTags || [],
                }));
                insertDetailTemplate(templateName, currentInfoFields, currentBlocks).then(() => {
                    getDetailTemplates().then((tpls) => setDetailTemplates(tpls));
                    setActiveTemplateName(templateName);
                });
                setPickerVisible(false);
            },
        });
        setPickerVisible(true);
    };

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 25, marginHorizontal: -5 }}
            contentContainerStyle={{ paddingHorizontal: 5, gap: 8 }}
            // ── 滚动保护锁 ──
            onScrollBeginDrag={() => { isScrollingRef.current = true; }}
            onScrollEndDrag={() => {
                // 延迟重置，确保 onPress 在手指抬起后被忽略
                setTimeout(() => { isScrollingRef.current = false; }, 150);
            }}
            onMomentumScrollEnd={() => { isScrollingRef.current = false; }}
        >
            {detailTemplates.map((tpl) => {
                const isActive = activeTemplateName === tpl.name;
                return (
                    <Bounceable
                        key={tpl.id}
                        style={{
                            paddingHorizontal: 18,
                            paddingVertical: 10,
                            borderRadius: 12,
                            backgroundColor: isActive ? "#1C1C1E" : "#F5F5F7",
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                        }}
                        onLongPress={() => handleDeleteTemplate(tpl)}
                        onPress={() => handleSelectTemplate(tpl)}
                    >
                        <Text style={{
                            fontSize: 14,
                            color: isActive ? "#FFF" : COLORS.primaryText,
                            fontWeight: isActive ? "600" : "500",
                        }}>
                            {tpl.name}
                        </Text>
                    </Bounceable>
                );
            })}

            {/* 新增模板按钮 */}
            <Bounceable
                style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 20,
                    backgroundColor: "#FFF",
                    borderWidth: 1,
                    borderColor: "#E0E0E0",
                    borderStyle: "dashed",
                    flexDirection: "row",
                    alignItems: "center",
                }}
                onPress={handleAddTemplate}
            >
                <Ionicons name="add" size={14} color={COLORS.secondaryText} />
                <Text style={{ fontSize: 12, color: COLORS.secondaryText, marginLeft: 4 }}>
                    新增模板
                </Text>
            </Bounceable>
        </ScrollView>
    );
}

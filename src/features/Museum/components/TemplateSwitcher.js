import React, { useRef, useEffect } from "react";
import { View, Text, ScrollView, Alert, StyleSheet, Animated } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from 'expo-blur';
import Bounceable from '@shared/components/ui/Bounceable';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

const COLORS = {
    primaryText: '#1C1C1E',
    secondaryText: '#8E8E93',
    primary: '#007AFF',
};

const PILL_H = 36;

// 精确复现仓库首页的 6 层毛玻璃悬浮动画胶囊
const AnimatedTemplatePill = ({ tpl, isActive, onPress, onLongPress }) => {
    const { isDark, COLORS: adaptiveColors } = useAdaptiveColors();
    const glowAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;

    useEffect(() => {
        Animated.timing(glowAnim, {
            toValue: isActive ? 1 : 0,
            duration: 200,
            useNativeDriver: false,
        }).start();
    }, [isActive]);

    // UI参数标准查核：
    const shadowOpacityBase = 0.06;
    const shadowOpacityActive = 0.35;
    const shadowRadiusBase = 3;
    const shadowRadiusActive = 10;
    
    // 我们这里采用固定的 activeColor，不依赖 pillColor（如果有自定义主题色后续可以扩展）
    const pillColor = '#1C1C1E'; // 默认黑色选中态 (与原来保持一致)

    const animatedShadowOpacity = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [shadowOpacityBase, shadowOpacityActive],
    });
    const animatedShadowRadius = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [shadowRadiusBase, shadowRadiusActive],
    });
    
    // Glass Wash
    const animatedBgColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.15)', isDark ? '#FFFFFF' : pillColor],
    });
    
    const animatedTextColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [isDark ? '#1C1C1E' : '#7B8A92', isDark ? '#1C1C1E' : '#FFFFFF'],
    });
    
    const animatedShadowColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['#000000', isDark ? '#FFFFFF' : pillColor],
    });
    
    const animatedBorderColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [isDark ? 'rgba(255,255,255,0.35)' : 'rgba(150,150,150,0.12)', isDark ? '#FFFFFF80' : pillColor + '80'],
    });
    
    const animatedBorderBottomColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.04)', isDark ? '#FFFFFF33' : pillColor + '33'],
    });

    return (
        <Bounceable
            contentStyle={{ borderRadius: PILL_H / 2, overflow: 'visible' }}
            onPress={onPress}
            onLongPress={onLongPress}
        >
            <Animated.View style={{
                  borderRadius: PILL_H / 2, borderCurve: 'continuous',
                  shadowColor: animatedShadowColor, shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: Animated.multiply(animatedShadowOpacity, 0.3),
                  shadowRadius: Animated.multiply(animatedShadowRadius, 2.5),
                  elevation: 1,
            }}>
                <Animated.View style={{
                    borderRadius: PILL_H / 2, borderCurve: 'continuous',
                    shadowColor: animatedShadowColor, shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: Animated.multiply(animatedShadowOpacity, 0.4),
                    shadowRadius: Animated.multiply(animatedShadowRadius, 1.2),
                }}>
                    <Animated.View style={{
                        borderRadius: PILL_H / 2, borderCurve: 'continuous',
                        shadowColor: animatedShadowColor, shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: animatedShadowOpacity,
                        shadowRadius: animatedShadowRadius,
                    }}>
                        {/* 裁切层 */}
                        <Animated.View style={{
                            height: PILL_H,
                            paddingHorizontal: 20,
                            borderRadius: PILL_H / 2,
                            overflow: 'hidden',
                            backgroundColor: 'transparent',
                            borderWidth: StyleSheet.hairlineWidth,
                            borderColor: animatedBorderColor,
                            borderBottomColor: animatedBorderBottomColor,
                            borderCurve: 'continuous',
                            justifyContent: 'center',
                            alignItems: 'center'
                        }}>
                            <BlurView
                                intensity={isActive ? 0 : (isDark ? 40 : 25)}
                                tint={isDark ? 'light' : 'default'}
                                style={StyleSheet.absoluteFill}
                            />
                            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: animatedBgColor }]} />
                            <Animated.View style={[StyleSheet.absoluteFill, {
                                    borderRadius: PILL_H / 2,
                                    borderWidth: StyleSheet.hairlineWidth,
                                    borderTopWidth: StyleSheet.hairlineWidth * 2,
                                    borderTopColor: glowAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [
                                            isDark ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.7)',
                                            'rgba(255,255,255,0.25)' 
                                        ]
                                    }),
                                    borderBottomColor: glowAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [
                                            isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)',
                                            'rgba(0,0,0,0.15)'
                                        ]
                                    }),
                                    borderLeftColor: 'transparent',
                                    borderRightColor: 'transparent',
                                    borderCurve: 'continuous',
                                }]} pointerEvents="none" 
                            />
                            <Animated.Text style={{
                                fontSize: 14,
                                color: animatedTextColor,
                                fontWeight: isActive ? "700" : "600",
                            }}>
                                {tpl.name}
                            </Animated.Text>
                        </Animated.View>
                    </Animated.View>
                </Animated.View>
            </Animated.View>
        </Bounceable>
    );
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

        // 1. 提取当前已填写的值保护数据 (无论选中新模版还是取消旧模版，都需要保留已填基础值)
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

        // 2. 取消选中逻辑（再次点击当前处于激活态的模版）
        if (activeTemplateName === tpl.name) {
            setActiveTemplateName("当前模板");
            // 当取消选中模版（无模版状态）时，不要显示价格，仅保留开始使用
            const emptyStateProps = [
                {
                    id: genId(),
                    label: "开始使用",
                    value: currentPropValues["开始使用"]?.value || "",
                    type: "date",
                }
            ];
            setBasicProperties(emptyStateProps);
            
            // 取消选中时，保留所有自定义添加的有数据的 CustomBlock，剔除属于模版但无数据的
            const nonTemplateBlocks = customFields.filter(f => currentBlockData[f.title]);
            setCustomFields(nonTemplateBlocks);
            return;
        }

        // 3. 正常选中新模版逻辑
        setActiveTemplateName(tpl.name);

        // 4. 追加模板中的其他字段（排除已有的 开始使用 / 价格）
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
        <View style={{ marginBottom: 15, overflow: 'visible' }}>
            {/* 模版标识 */}
            <View style={{ paddingHorizontal: 20, marginBottom: 4, flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 13, color: '#8E8E93', fontWeight: '600', letterSpacing: 0.5 }}>模版</Text>
            </View>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginHorizontal: -5, overflow: 'visible' }}
                contentContainerStyle={{ paddingHorizontal: 25, gap: 12, paddingVertical: 10 }}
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
                        <AnimatedTemplatePill
                            key={tpl.id}
                            tpl={tpl}
                            isActive={isActive}
                            onPress={() => handleSelectTemplate(tpl)}
                            onLongPress={() => handleDeleteTemplate(tpl)}
                        />
                    );
                })}

                {/* 新增模板按钮 */}
                <Bounceable
                    style={{
                        height: 36,
                        paddingHorizontal: 20,
                        borderRadius: 18,
                        backgroundColor: "#FFFFFF",
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: "#D1D1D6",
                        borderStyle: "dashed",
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                    onPress={handleAddTemplate}
                >
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
                        <Ionicons name="add" size={14} color={COLORS.secondaryText} />
                        <Text style={{ fontSize: 13, color: COLORS.secondaryText, marginLeft: 4, fontWeight: '500' }}>新增模版</Text>
                    </View>
                </Bounceable>
            </ScrollView>
        </View>
    );
}

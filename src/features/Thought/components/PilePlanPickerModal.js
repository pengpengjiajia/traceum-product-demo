import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import BottomSheet from '@shared/components/ui/BottomSheet';
import Bounceable from '@shared/components/ui/Bounceable';

/**
 * PilePlanPickerModal — 堆/册关联项目/目标的选择器弹窗
 */
const PilePlanPickerModal = ({
    visible,
    onClose,
    plans,
    pileLinkedPlans,
    currentPileId,
    onLinkPlan,
}) => {
    const ac = useAdaptiveColors('schedule');
    const projectsAndGoals = plans.filter(p => p.type === 'goal' || p.type === 'project');

    return (
        <BottomSheet visible={visible} onClose={onClose} height={0.45} showGrabber={true}>
            <Text style={[styles.title, { color: ac.text1 }]}>关联个人项目 / 长期目标</Text>
            <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
                {projectsAndGoals.length === 0 && (
                    <Text style={[styles.emptyText, { color: ac.text3 }]}>暂无项目或目标</Text>
                )}
                {projectsAndGoals.map(p => {
                    const icon = p.type === 'goal' ? '🎯' : '📋';
                    const typeName = p.type === 'goal' ? '目标' : '项目';
                    const isAlreadyLinked = pileLinkedPlans.some(lp => String(lp.id) === String(p.id));
                    return (
                        <Bounceable
                            key={p.id}
                            disabled={isAlreadyLinked}
                            onPress={() => onLinkPlan(p)}
                            contentStyle={[styles.item, {
                                opacity: isAlreadyLinked ? 0.4 : 1,
                                borderBottomColor: ac.isDark ? 'rgba(255,255,255,0.06)' : '#F0F0F0',
                            }]}
                        >
                            <Text style={{ fontSize: 20, marginRight: 10 }}>{icon}</Text>
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.itemTitle, { color: ac.text1 }]}>{p.title}</Text>
                                <Text style={[styles.itemMeta, { color: ac.text3 }]}>
                                    {typeName}{isAlreadyLinked ? ' · 已关联' : ''}
                                </Text>
                            </View>
                            {isAlreadyLinked && <Ionicons name="checkmark-circle" size={20} color="#34C759" />}
                        </Bounceable>
                    );
                })}
            </ScrollView>
            <Bounceable onPress={onClose} contentStyle={styles.cancelBtn}>
                <Text style={{ fontSize: 15, color: ac.text3 }}>取消</Text>
            </Bounceable>
        </BottomSheet>
    );
};

const styles = StyleSheet.create({
    title: {
        fontSize: 17,
        fontWeight: '700',
        marginBottom: 16,
        textAlign: 'center',
        paddingHorizontal: 20,
    },
    emptyText: {
        textAlign: 'center',
        fontSize: 14,
        paddingVertical: 20,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    itemTitle: {
        fontSize: 15,
        fontWeight: '500',
    },
    itemMeta: {
        fontSize: 12,
        marginTop: 2,
    },
    cancelBtn: {
        paddingVertical: 12,
        alignItems: 'center',
        marginTop: 8,
    },
});

export default PilePlanPickerModal;

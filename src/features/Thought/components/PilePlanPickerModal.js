import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Modal,
    ScrollView,
    StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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
    const projectsAndGoals = plans.filter(p => p.type === 'goal' || p.type === 'project');

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                style={pickerStyles.overlay}
                activeOpacity={1}
                onPress={onClose}
            >
                <View style={pickerStyles.container}>
                    <Text style={pickerStyles.title}>关联个人项目 / 长期目标</Text>
                    <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
                        {projectsAndGoals.length === 0 && (
                            <Text style={pickerStyles.emptyText}>暂无项目或目标</Text>
                        )}
                        {projectsAndGoals.map(p => {
                            const icon = p.type === 'goal' ? '🎯' : '📋';
                            const typeName = p.type === 'goal' ? '目标' : '项目';
                            const isAlreadyLinked = pileLinkedPlans.some(lp => String(lp.id) === String(p.id));
                            return (
                                <TouchableOpacity
                                    key={p.id}
                                    disabled={isAlreadyLinked}
                                    onPress={() => onLinkPlan(p)}
                                    style={[pickerStyles.item, { opacity: isAlreadyLinked ? 0.4 : 1 }]}
                                >
                                    <Text style={{ fontSize: 20, marginRight: 10 }}>{icon}</Text>
                                    <View style={{ flex: 1 }}>
                                        <Text style={pickerStyles.itemTitle}>{p.title}</Text>
                                        <Text style={pickerStyles.itemMeta}>
                                            {typeName}{isAlreadyLinked ? ' · 已关联' : ''}
                                        </Text>
                                    </View>
                                    {isAlreadyLinked && <Ionicons name="checkmark-circle" size={20} color="#34C759" />}
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                    <TouchableOpacity onPress={onClose} style={pickerStyles.cancelBtn}>
                        <Text style={{ fontSize: 15, color: '#999' }}>取消</Text>
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
        </Modal>
    );
};

const pickerStyles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: '#FFF',
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        paddingBottom: 34,
        paddingTop: 20,
        paddingHorizontal: 20,
        maxHeight: 400,
    },
    title: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1C1C1E',
        marginBottom: 16,
        textAlign: 'center',
    },
    emptyText: {
        textAlign: 'center',
        color: '#999',
        fontSize: 14,
        paddingVertical: 20,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#F0F0F0',
    },
    itemTitle: {
        fontSize: 15,
        color: '#1C1C1E',
        fontWeight: '500',
    },
    itemMeta: {
        fontSize: 12,
        color: '#999',
        marginTop: 2,
    },
    cancelBtn: {
        paddingVertical: 12,
        alignItems: 'center',
        marginTop: 8,
    },
});

export default PilePlanPickerModal;

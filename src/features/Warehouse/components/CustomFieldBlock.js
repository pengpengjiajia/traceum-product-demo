/**
 * CustomFieldBlock.js — 自定义字段区块组件
 *
 * 从 AddItemScreen.js 提取。包含标题 + 删除按钮 + 标签选择 + 文本输入。
 */

import React from 'react';
import { View, Text, TextInput, Alert, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { COLORS } from '../screens/AddItemScreen.styles';
import Bounceable from '@shared/components/ui/Bounceable';

const CustomFieldBlock = React.memo(
    ({ field, fieldIndex, presetTags, onUpdate, onDelete, onDeleteTag, isEditing }) => {
        const visibleTags = React.useMemo(() => {
            const tags = [...presetTags];
            field.tags.forEach((t) => {
                if (!tags.includes(t)) tags.push(t);
            });
            return tags;
        }, [presetTags, field.tags]);

        const handleToggleTag = (tag) => {
            const isSelected = field.tags.includes(tag);
            const newTags = isSelected
                ? field.tags.filter((t) => t !== tag)
                : [...field.tags, tag];
            onUpdate({ ...field, tags: newTags });
        };

        const handleAddCustomTag = () => {
            Alert.prompt('新建标签', '请输入标签名称', [
                { text: '取消', style: 'cancel' },
                {
                    text: '添加',
                    onPress: (text) => {
                        const newTag = text?.trim();
                        if (newTag) {
                            const formatted = newTag.startsWith('#') ? newTag : `#${newTag}`;
                            onUpdate({ ...field, tags: [...field.tags, formatted] });
                        }
                    },
                },
            ], 'plain-text');
        };

        const handleDelete = () => {
            Alert.alert('删除区块', `确定要删除"${field.title}"吗？`, [
                { text: '取消', style: 'cancel' },
                { text: '删除', style: 'destructive', onPress: onDelete },
            ]);
        };

        return (
            <View style={fieldBlockStyles.container}>
                <View style={fieldBlockStyles.headerRow}>
                    <Text style={fieldBlockStyles.title}>{field.title}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {isEditing && (
                            <Bounceable onPress={handleDelete} style={fieldBlockStyles.deleteBtn}>
                                <Ionicons name="close-circle" size={18} color="#C7C7CC" />
                            </Bounceable>
                        )}
                    </View>
                </View>

                <View style={fieldBlockStyles.tagContainer}>
                    {visibleTags.map((tag) => {
                        const isSelected = field.tags.includes(tag);
                        return (
                            <Bounceable
                                key={tag}
                                style={[fieldBlockStyles.tag, isSelected && fieldBlockStyles.tagSelected]}
                                onPress={() => handleToggleTag(tag)}
                                onLongPress={() => {
                                    if (isEditing) {
                                        Alert.alert('删除标签', `确定要删除标签"${tag}"吗？`, [
                                            { text: '取消', style: 'cancel' },
                                            { text: '删除', style: 'destructive', onPress: () => { if (onDeleteTag) onDeleteTag(tag); } },
                                        ]);
                                    }
                                }}
                            >
                                <Text style={[fieldBlockStyles.tagText, isSelected && fieldBlockStyles.tagTextSelected]}>
                                    {tag}
                                </Text>
                            </Bounceable>
                        );
                    })}
                    {isEditing && (
                        <Bounceable
                            style={[fieldBlockStyles.tag, { borderStyle: 'dashed', borderColor: '#1C1C1E', backgroundColor: '#FFF' }]}
                            onPress={handleAddCustomTag}
                        >
                            <Text style={[fieldBlockStyles.tagText, { color: '#1C1C1E', fontWeight: '500' }]}>
                                + 添加
                            </Text>
                        </Bounceable>
                    )}
                </View>

                <TextInput
                    style={fieldBlockStyles.input}
                    placeholder="补充更多想法..."
                    placeholderTextColor={COLORS.secondaryText + '80'}
                    value={field.content}
                    onChangeText={(text) => onUpdate({ ...field, content: text })}
                    multiline
                    numberOfLines={2}
                />
            </View>
        );
    },
);

const fieldBlockStyles = StyleSheet.create({
    container: { marginBottom: 15, borderBottomWidth: 1, borderBottomColor: '#F4F5F9', paddingBottom: 5 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    title: { fontSize: 13, color: '#8E8E93', marginBottom: 8, fontWeight: '500' },
    deleteBtn: { padding: 4 },
    tagContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10, gap: 8 },
    tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#FFF', borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)' },
    tagSelected: { borderColor: '#1C1C1E', backgroundColor: '#FFFDF5' },
    tagText: { fontSize: 13, color: '#8E8E93' },
    tagTextSelected: { color: '#1C1C1E', fontWeight: '600' },
    input: { fontSize: 15, color: COLORS.primaryText, padding: 10, backgroundColor: '#F4F5F9', borderRadius: 20, textAlignVertical: 'top', minHeight: 60 },
});

export default CustomFieldBlock;

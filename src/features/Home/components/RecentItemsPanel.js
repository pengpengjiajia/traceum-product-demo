import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Image,
    ScrollView,
    Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * RecentItemsPanel — 最近实体下拉面板
 * 
 * 在仓库页下拉时展开，显示最近浏览/编辑的实体。
 * 通过 Animated.Value 控制显隐。
 */
const RecentItemsPanel = ({
    recentItems,
    recentPanelAnim,
    onClose,
    onItemPress,
}) => {
    if (!recentItems || recentItems.length === 0) return null;

    return (
        <Animated.View style={{
            overflow: 'hidden',
            maxHeight: recentPanelAnim.interpolate({
                inputRange: [0, 200], outputRange: [0, 200],
                extrapolate: 'clamp',
            }),
            opacity: recentPanelAnim.interpolate({
                inputRange: [0, 60, 200], outputRange: [0, 0.7, 1],
                extrapolate: 'clamp',
            }),
            backgroundColor: 'rgba(255,255,255,0.92)',
            borderRadius: 18,
            marginHorizontal: 10,
            marginTop: 4,
            marginBottom: 4,
            shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1, shadowRadius: 12, elevation: 8,
        }}>
            <View style={{ paddingTop: 8, paddingBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 10 }}>
                    <Text style={{
                        fontSize: 13, fontWeight: '600', color: '#8E8E93',
                        letterSpacing: 0.3,
                    }}>最近实体</Text>
                    <TouchableOpacity
                        onPress={onClose}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Ionicons name="chevron-up" size={18} color="#C7C7CC" />
                    </TouchableOpacity>
                </View>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
                >
                    {recentItems.map(item => (
                        <TouchableOpacity
                            key={item.id}
                            onPress={() => onItemPress(item)}
                            style={{ width: 97, alignItems: 'center' }}
                        >
                            <View style={{
                                width: 85, height: 85, borderRadius: 17,
                                backgroundColor: '#F0F0F5', overflow: 'hidden',
                                shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
                                shadowOpacity: 0.08, shadowRadius: 3, elevation: 2,
                                borderWidth: 0.5, borderColor: 'rgba(0,0,0,0.04)',
                            }}>
                                {item.image ? (
                                    <Image source={{ uri: item.image }} style={{ width: 85, height: 85 }} />
                                ) : (
                                    <View style={{ width: 85, height: 85, justifyContent: 'center', alignItems: 'center' }}>
                                        <Text style={{ fontSize: 28 }}>📦</Text>
                                    </View>
                                )}
                            </View>
                            <Text
                                numberOfLines={1}
                                style={{
                                    fontSize: 10, color: '#1C1C1E', marginTop: 4,
                                    textAlign: 'center', fontWeight: '500',
                                }}
                            >{item.title}</Text>
                            <Text
                                numberOfLines={1}
                                style={{
                                    fontSize: 9, color: item.category_title ? '#8E8E93' : '#C7C7CC',
                                    textAlign: 'center', marginTop: 1,
                                }}
                            >{item.category_title || '未分类'}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>
        </Animated.View>
    );
};

export default RecentItemsPanel;

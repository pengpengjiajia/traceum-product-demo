import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * WhiteboardPanel — 想法页白板下拉面板
 * 
 * 复用 RecentItemsPanel 的 UI 模式（Animated 展开/收起 + 横向滚动）。
 * 展示所有 type='board' 的白板，点击进入 WhiteboardScreen。
 */
const WhiteboardPanel = ({
    boards,
    panelAnim,
    onClose,
    onBoardPress,
}) => {
    if (!boards || boards.length === 0) return null;

    return (
        <Animated.View style={{
            overflow: 'hidden',
            maxHeight: panelAnim.interpolate({
                inputRange: [0, 200], outputRange: [0, 200],
                extrapolate: 'clamp',
            }),
            opacity: panelAnim.interpolate({
                inputRange: [0, 60, 200], outputRange: [0, 0.7, 1],
                extrapolate: 'clamp',
            }),
            backgroundColor: 'rgba(255,255,255,0.92)',
            borderRadius: 18,
            marginHorizontal: 10,
            marginTop: 4,
            marginBottom: 4,
            shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.08, shadowRadius: 12, elevation: 8,
        }}>
            <View style={{ paddingTop: 8, paddingBottom: 12 }}>
                <View style={{
                    flexDirection: 'row', alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 20, marginBottom: 10,
                }}>
                    <Text style={{
                        fontSize: 13, fontWeight: '600', color: '#8E8E93',
                        letterSpacing: 0.3,
                    }}>白板</Text>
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
                    contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
                >
                    {boards.map(board => (
                        <TouchableOpacity
                            key={board.id}
                            onPress={() => onBoardPress(board)}
                            style={{
                                width: 120, height: 80, borderRadius: 14,
                                backgroundColor: '#F5F3FF',
                                justifyContent: 'center', alignItems: 'center',
                                borderWidth: 1, borderColor: 'rgba(99,102,241,0.1)',
                                shadowColor: '#6366F1', shadowOffset: { width: 0, height: 2 },
                                shadowOpacity: 0.06, shadowRadius: 6,
                            }}
                        >
                            <Ionicons name="easel-outline" size={22} color="#6366F1" />
                            <Text
                                numberOfLines={1}
                                style={{
                                    fontSize: 11, fontWeight: '600', color: '#1C1C1E',
                                    marginTop: 4, maxWidth: 100, textAlign: 'center',
                                }}
                            >{board.title}</Text>
                            <Text style={{
                                fontSize: 9, color: '#9CA3AF', marginTop: 1,
                            }}>{board.childCount ?? 0} 张卡片</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>
        </Animated.View>
    );
};

export default WhiteboardPanel;

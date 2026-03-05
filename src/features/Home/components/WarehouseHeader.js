import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * WarehouseHeader — 仓库标题栏
 * 
 * 包含: 大标题「仓库」+ 视图切换 (大/中) + 搜索 + 设置
 * 可独立使用（masonry 视图里跟随滚动）或 absolute 定位（分类视图里上滑推走）。
 */
const WarehouseHeader = ({
    cardSize,
    setCardSize,
    tabSlideAnim,
    onSearch,
    onSettings,
    style,
}) => {
    return (
        <View style={[{ paddingHorizontal: 20, paddingTop: 0, paddingBottom: 4, backgroundColor: 'transparent' }, style]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{
                        fontSize: 36,
                        fontFamily: 'NotoSerifSC_700Bold',
                        color: '#1C1C1E',
                        letterSpacing: -0.5,
                        marginBottom: 0,
                    }}>
                        仓库
                    </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {/* View Switcher Segment */}
                    <View style={{
                        flexDirection: 'row',
                        backgroundColor: 'rgba(255,255,255,0.85)',
                        borderRadius: 20,
                        padding: 3,
                        marginRight: 12,
                        position: 'relative',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.06,
                        shadowRadius: 8,
                        elevation: 2,
                        borderWidth: 0.5,
                        borderColor: 'rgba(255,255,255,0.6)',
                    }}>
                        <Animated.View
                            style={{
                                position: 'absolute',
                                left: 3, top: 3,
                                width: 34, height: 34,
                                borderRadius: 17,
                                backgroundColor: '#FFF',
                                shadowColor: '#000',
                                shadowOffset: { width: 0, height: 1 },
                                shadowOpacity: 0.15,
                                shadowRadius: 3,
                                elevation: 3,
                                transform: [{
                                    translateX: tabSlideAnim.interpolate({
                                        inputRange: [0, 1, 2],
                                        outputRange: [0, 36, 72],
                                    }),
                                }],
                            }}
                        />

                        <TouchableOpacity
                            onPress={() => setCardSize('large')}
                            style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', zIndex: 1, paddingRight: 1 }}
                        >
                            <Ionicons
                                name={cardSize === 'large' ? 'cube' : 'cube-outline'}
                                size={16}
                                color={cardSize === 'large' ? '#007AFF' : '#8E8E93'}
                            />
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => setCardSize('medium')}
                            style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', zIndex: 1, marginLeft: 2 }}
                        >
                            <Ionicons
                                name={cardSize === 'medium' ? 'albums' : 'albums-outline'}
                                size={16}
                                color={cardSize === 'medium' ? '#007AFF' : '#8E8E93'}
                            />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        onPress={onSearch}
                        style={{
                            width: 36, height: 36, borderRadius: 18,
                            backgroundColor: 'rgba(255,255,255,0.85)',
                            justifyContent: 'center', alignItems: 'center',
                            shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.06, shadowRadius: 8, elevation: 1,
                            borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.6)',
                        }}
                    >
                        <Ionicons name="search" size={22} color="#1C1C1E" style={{ marginLeft: 1, marginBottom: 1 }} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={onSettings}
                        style={{
                            width: 36, height: 36, borderRadius: 18,
                            backgroundColor: 'rgba(255,255,255,0.85)',
                            justifyContent: 'center', alignItems: 'center',
                            marginLeft: 8,
                            shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.06, shadowRadius: 8, elevation: 1,
                            borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.6)',
                        }}
                    >
                        <Ionicons name="settings-outline" size={20} color="#1C1C1E" />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
};

export default WarehouseHeader;

import React, { useRef, useEffect } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    Animated,
    StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';

// 配置 4 种固定类型的 Booklet 极简配色策略
const BOOKLET_CONFIG = {
    '__default__': { icon: 'layers-outline', color: '#AEAEB2', label: '全部' },
    '__diary_pile__': { icon: 'book-outline', color: '#FF9500', label: '日记本' },
    '__boards__': { icon: 'map-outline', color: '#007AFF', label: '规划卡片集' },
    '__warehouse__': { icon: 'cube-outline', color: '#34C759', label: '仓库卡片集' },
};

const ThoughtsDrawerPanel = ({
    panelAnim,
    expandLevel = 1,
    onClose,
    onToggleExpand,
    containers = [],
    activeTab = '__default__',
    onTabPress,
}) => {
    const isExpanded = expandLevel >= 2;

    return (
        <Animated.View style={[s.container, {
            maxHeight: panelAnim.interpolate({
                inputRange: [0, 200], outputRange: [0, 200],
                extrapolate: 'clamp',
            }),
            opacity: panelAnim.interpolate({
                inputRange: [0, 30, 100], outputRange: [0, 0.5, 1],
                extrapolate: 'clamp',
            }),
        }]}>
            {isExpanded ? (
                <View style={s.wrapRow}>
                    {containers.map(c => (
                        <BookletCard
                            key={c.id}
                            container={c}
                            isActive={activeTab === c.id}
                            onPress={() => onTabPress(c)}
                        />
                    ))}
                </View>
            ) : (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={s.scrollRow}
                >
                    {containers.map(c => (
                        <BookletCard
                            key={c.id}
                            container={c}
                            isActive={activeTab === c.id}
                            onPress={() => onTabPress(c)}
                        />
                    ))}

                    {/* 关闭把手，极简风格融入最后 */}
                    <TouchableOpacity
                        onPress={onClose}
                        style={s.closeTouch}
                        hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
                    >
                        <Ionicons name="close" size={18} color="#C7C7CC" />
                    </TouchableOpacity>
                </ScrollView>
            )}

            {/* 底部展开/收起把手 */}
            <TouchableOpacity
                onPress={onToggleExpand}
                style={s.handleTouch}
                hitSlop={{ top: 8, bottom: 8 }}
            >
                <View style={s.handleBar} />
            </TouchableOpacity>
        </Animated.View>
    );
};

// ─── BookletCard: 册子形态卡片 ───
const BookletCard = ({ container, isActive, onPress }) => {
    const config = BOOKLET_CONFIG[container.id] || BOOKLET_CONFIG['__default__'];
    // 强制使用配置中的 title（为了和原来一致，并去除尾部多余字眼）
    const displayTitle = config.label || container.title;

    const countStr = container.count != null && container.count > 0
        ? `${container.count}`
        : '';

    // 轻微放大弹簧动画
    const scaleAnim = useRef(new Animated.Value(isActive ? 1.02 : 1)).current;

    useEffect(() => {
        Animated.spring(scaleAnim, {
            toValue: isActive ? 1.02 : 1,
            useNativeDriver: true,
            speed: 20,
            bounciness: 4,
        }).start();
    }, [isActive]);

    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.7}
        >
            <Animated.View style={[
                s.bookletWrap,
                { transform: [{ scale: scaleAnim }] },
                isActive && s.bookletWrapActive,
            ]}>
                {/* 物理毛玻璃卡片底 */}
                <BlurView intensity={30} tint="light" style={StyleSheet.absoluteFillObject} />
                
                {/* 左侧彩色书脊 */}
                <View style={[s.bookletSpine, { backgroundColor: config.color, opacity: isActive ? 1 : 0.6 }]} />
                
                <View style={s.bookletContent}>
                    {/* 图标与标题 */}
                    <View style={s.bookletHeaderRow}>
                        <Ionicons 
                            name={config.icon} 
                            size={12} 
                            color={isActive ? config.color : '#AEAEB2'} 
                            style={{ marginRight: 4 }} 
                        />
                        <Text style={[s.bookletTitle, isActive && s.bookletTitleActive]}>
                            {displayTitle}
                        </Text>
                    </View>

                    {/* 右下角极淡的计数 */}
                    <View style={s.bookletFooter}>
                        {countStr ? (
                            <Text style={[s.bookletCount, isActive && { color: config.color }]}>
                                {countStr}
                            </Text>
                        ) : <View />}
                    </View>
                </View>
            </Animated.View>
        </TouchableOpacity>
    );
};

const s = StyleSheet.create({
    container: {
        overflow: 'hidden',
        paddingTop: 8,
        paddingBottom: 4,
    },
    scrollRow: {
        paddingHorizontal: 16, // 更宽裕的边距
        alignItems: 'center',
        gap: 10, // 卡片间距更明显
    },
    wrapRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 16,
        gap: 10,
    },

    // ── Booklet 卡片 UI ──
    bookletWrap: {
        width: 100, // 略微横向长矩形，类似护照或存折 
        height: 48,
        borderRadius: 8,
        backgroundColor: 'rgba(255,255,255,0.4)', // 极其通透
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(0,0,0,0.06)', // 极细边框营造实体感
        overflow: 'hidden', // 为了书脊和 BlurView 不溢出
        flexDirection: 'row',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
    },
    bookletWrapActive: {
        backgroundColor: 'rgba(255,255,255,0.85)',
        borderColor: 'rgba(0,0,0,0.1)',
        shadowOpacity: 0.08,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
    },
    bookletSpine: {
        width: 3,
        height: '100%',
    },
    bookletContent: {
        flex: 1,
        padding: 6,
        paddingLeft: 8,
        justifyContent: 'space-between',
    },
    bookletHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    bookletTitle: {
        fontSize: 12,
        fontFamily: 'NotoSerifSC_400Regular', // 用宋体营造底蕴
        color: '#8E8E93',
        letterSpacing: 0.5,
    },
    bookletTitleActive: {
        fontFamily: 'NotoSerifSC_700Bold',
        color: '#1C1C1E',
    },
    bookletFooter: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'baseline',
    },
    bookletCount: {
        fontSize: 10,
        fontVariant: ['tabular-nums'],
        color: '#C7C7CC',
        fontWeight: '600',
    },

    // ── 关闭/把手 ──
    closeTouch: {
        paddingLeft: 8,
        paddingRight: 16,
        height: 48,
        justifyContent: 'center',
    },
    handleTouch: {
        alignItems: 'center',
        paddingTop: 8,
        paddingBottom: 4,
    },
    handleBar: {
        width: 32,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: 'rgba(0,0,0,0.06)',
    },
});

export default ThoughtsDrawerPanel;


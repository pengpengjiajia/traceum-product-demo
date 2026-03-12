/**
 * OrbitalTimeline - 轨道时间线 (Cosmic Hub)
 * 取代传统的周历格子，用一根悬浮的发丝线和发光点表示时间流逝。
 */
import React, { useRef, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, TouchableOpacity, Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');
const ITEM_WIDTH = width / 7; // 一屏显示7天
const CENTER_OFFSET = (width - ITEM_WIDTH) / 2;

const OrbitalTimeline = ({ selectedDate, onSelectDate }) => {
    const scrollRef = useRef(null);

    // 生成前后各14天，共29天的日期带
    const dates = useMemo(() => {
        const arr = [];
        const base = new Date(selectedDate + 'T00:00:00');
        for (let i = -14; i <= 14; i++) {
            const d = new Date(base);
            d.setDate(base.getDate() + i);
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            arr.push({
                dateStr: `${yyyy}-${mm}-${dd}`,
                day: d.getDate(),
                isToday: i === 0
            });
        }
        return arr;
    }, [selectedDate]);

    // 初始化时滚动到中间位置 (选中日期)
    useEffect(() => {
        if (scrollRef.current) {
            // Scroll to the 14th element (index 14) so it's centered
            const initialOffset = 14 * ITEM_WIDTH - CENTER_OFFSET;
            scrollRef.current.scrollTo({ x: initialOffset, animated: false });
        }
    }, [selectedDate]);

    const handlePress = (dateStr, index) => {
        Haptics.selectionAsync();
        onSelectDate(dateStr);
        // Center the tapped item
        const destOffset = index * ITEM_WIDTH - CENTER_OFFSET;
        scrollRef.current?.scrollTo({ x: destOffset, animated: true });
    };

    return (
        <View style={styles.container}>
            {/* 贯穿的背景轨道线 */}
            <View style={styles.orbitLine} />
            
            <ScrollView
                ref={scrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                snapToInterval={ITEM_WIDTH}
                decelerationRate="fast"
                contentContainerStyle={{ paddingHorizontal: CENTER_OFFSET }}
            >
                {dates.map((item, index) => {
                    const isSelected = item.dateStr === selectedDate;
                    
                    return (
                        <TouchableOpacity 
                            key={item.dateStr} 
                            style={styles.dateNodeItem}
                            onPress={() => handlePress(item.dateStr, index)}
                            activeOpacity={0.6}
                        >
                            {/* 轨道上的节点 */}
                            <View style={[styles.nodeDot, isSelected && styles.nodeDotActive]} />
                            
                            {/* 只有选中的日期或者每月1号才显示文字 */}
                            {isSelected && (
                                <Text style={styles.activeDayText}>{item.day}</Text>
                            )}
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        height: 60,
        justifyContent: 'center',
        marginBottom: 10,
    },
    orbitLine: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: '50%',
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(0,122,255,0.2)', // 隐约的蓝色轨道线
        zIndex: -1,
    },
    dateNodeItem: {
        width: ITEM_WIDTH,
        height: 60,
        alignItems: 'center',
        justifyContent: 'center',
    },
    nodeDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(0,122,255,0.3)',
    },
    nodeDotActive: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#007AFF', // 活动节点发光放大
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 6,
    },
    activeDayText: {
        position: 'absolute',
        top: 6, // 悬浮在节点上方
        fontSize: 14,
        fontWeight: '700',
        color: '#007AFF',
        fontVariant: ['tabular-nums'],
    }
});

export default OrbitalTimeline;

import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from '@shared/components/ui/Bounceable';

/**
 * HabitLogsSection
 * 行动记录折叠卡片，按习惯分组展示关联的 habit_log 明细。
 */
export default function HabitLogsSection({
    habitDetails,
    showActionLogs,
    setShowActionLogs,
    expandedHabit,
    setExpandedHabit,
}) {
    if (!habitDetails || habitDetails.length === 0) return null;

    return (
        <View
            style={{
                backgroundColor: "#F8F9FA",
                borderRadius: 20,
                marginBottom: 14,
                overflow: "hidden",
                borderWidth: 1,
                borderColor: "#EFEFEF",
            }}
        >
            {/* 文件夹头部 */}
            <Bounceable
                onPress={() => setShowActionLogs(!showActionLogs)}
                style={{ flexDirection: "row", alignItems: "center", padding: 14 }}
            >
                <View
                    style={{
                        width: 32, height: 32, borderRadius: 8,
                        backgroundColor: "#E8F5E9",
                        justifyContent: "center", alignItems: "center",
                        marginRight: 10,
                    }}
                >
                    <Ionicons name="fitness" size={18} color="#4CAF50" />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: "600", color: "#333" }}>
                        行动记录
                    </Text>
                    <Text style={{ fontSize: 13, color: "#999", marginTop: 2 }}>
                        {habitDetails.length} 个关联行动
                        {habitDetails.reduce((acc, h) => {
                            const s = h.totalValue > 0 ? ` · ${h.totalValue}${h.unit}` : '';
                            return acc + (acc ? '' : '') + s;
                        }, '')}
                    </Text>
                </View>
                <Ionicons
                    name={showActionLogs ? "chevron-up" : "chevron-down"}
                    size={18}
                    color="#999"
                />
            </Bounceable>

            {/* 展开的行动列表 - 按习惯分组 */}
            {showActionLogs && (
                <View style={{ paddingHorizontal: 14, paddingBottom: 10 }}>
                    {habitDetails.map((habit) => (
                        <View key={habit.habitId} style={{ marginBottom: 8 }}>
                            {/* 习惯汇总卡片 */}
                            <Bounceable
                                onPress={() =>
                                    setExpandedHabit(expandedHabit === habit.habitId ? null : habit.habitId)
                                }
                                style={{
                                    flexDirection: "row", alignItems: "center",
                                    backgroundColor: "#FFF", borderRadius: 20, padding: 12,
                                    borderWidth: 1,
                                    borderColor: expandedHabit === habit.habitId ? '#4CAF5040' : 'rgba(0,0,0,0.04)',
                                }}
                            >
                                <View style={{
                                    width: 8, height: 8, borderRadius: 4,
                                    backgroundColor: '#3C3C43', marginRight: 10,
                                }} />
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 15, fontWeight: '600', color: '#333' }}>
                                        {habit.habitTitle}
                                    </Text>
                                    <Text style={{ fontSize: 13, color: '#999', marginTop: 2 }}>
                                        共 {habit.totalCount} 次
                                        {habit.totalValue > 0 ? ` · 累计 ${habit.totalValue} ${habit.unit}` : ''}
                                    </Text>
                                </View>
                                <Ionicons
                                    name={expandedHabit === habit.habitId ? "chevron-up" : "chevron-forward"}
                                    size={16}
                                    color="#CCC"
                                />
                            </Bounceable>

                            {/* 展开的每日明细 */}
                            {expandedHabit === habit.habitId && habit.logs.length > 0 && (
                                <View style={{
                                    marginTop: 4, marginLeft: 18,
                                    borderLeftWidth: 1.5, borderLeftColor: '#E5E5EA',
                                    paddingLeft: 12,
                                }}>
                                    {habit.logs.slice(0, 30).map((log, idx) => (
                                        <View
                                            key={`${log.date}-${idx}`}
                                            style={{
                                                flexDirection: 'row', alignItems: 'center',
                                                paddingVertical: 6,
                                                borderBottomWidth: idx < habit.logs.length - 1 ? 0.5 : 0,
                                                borderBottomColor: '#F4F5F9',
                                            }}
                                        >
                                            <View style={{
                                                width: 6, height: 6, borderRadius: 3,
                                                backgroundColor: '#3C3C43',
                                                marginLeft: -15.5, marginRight: 10,
                                            }} />
                                            <Text style={{ fontSize: 13, color: '#999', width: 80 }}>
                                                {log.date}
                                            </Text>
                                            {log.value ? (
                                                <View style={{
                                                    backgroundColor: 'rgba(60,60,67,0.08)',
                                                    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8,
                                                }}>
                                                    <Text style={{ fontSize: 13, color: '#3C3C43', fontWeight: '600' }}>
                                                        {log.value} {log.unit}
                                                    </Text>
                                                </View>
                                            ) : (
                                                <Text style={{ fontSize: 13, color: '#CCC' }}>✓</Text>
                                            )}
                                        </View>
                                    ))}
                                    {habit.logs.length > 30 && (
                                        <Text style={{ fontSize: 11, color: '#BBB', paddingVertical: 6, textAlign: 'center' }}>
                                            仅显示最近 30 条记录
                                        </Text>
                                    )}
                                </View>
                            )}
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

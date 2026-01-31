import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getStagesByGoal } from '../../../../database';

const MinimalistProjectCard = ({ item, onPress, theme, COLORS }) => {
    // Stage State
    const [activeStage, setActiveStage] = React.useState(null);

    React.useEffect(() => {
        const loadStage = async () => {
            const stages = await getStagesByGoal(item.id);
            const active = stages.find(s => s.status === 'active');
            setActiveStage(active || null);
        };
        loadStage();
    }, [item.id]);

    // Countdown Logic
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = item.end_date ? new Date(item.end_date) : null;
    let daysLeft = null;
    let isOverdue = false;

    if (endDate) {
        endDate.setHours(0, 0, 0, 0);
        const diffTime = endDate - today;
        daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (daysLeft < 0) isOverdue = true;
    }

    // Real Progress Calculation
    const total = item.total_tasks || 0;
    const completed = item.completed_tasks || 0;
    const progress = total > 0 ? (completed / total) : 0;

    return (
        <TouchableOpacity
            onPress={onPress}
            style={{
                backgroundColor: COLORS.card,
                borderRadius: 16,
                padding: 16,
                marginBottom: 12,
                borderLeftWidth: 4,
                borderLeftColor: item.color || COLORS.accent,
                // Soft Shadow
                shadowColor: theme.dark ? "#000" : "#8E8E93",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: theme.dark ? 0.3 : 0.1,
                shadowRadius: 8,
                elevation: 4,
            }}
        >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                    <Text style={{ fontSize: 17, fontWeight: '700', color: COLORS.primaryText, marginBottom: 4 }}>
                        {item.title}
                    </Text>

                    {/* Active Stage Display */}
                    {activeStage && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                            <Ionicons name="flag-outline" size={12} color={COLORS.accent} style={{ marginRight: 4 }} />
                            <Text style={{ fontSize: 13, color: COLORS.accent, fontWeight: '600' }}>
                                当前阶段: {activeStage.title}
                            </Text>
                        </View>
                    )}

                    {daysLeft !== null && (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Ionicons
                                name="hourglass-outline"
                                size={12}
                                color={isOverdue ? COLORS.delete : COLORS.secondaryText}
                                style={{ marginRight: 4 }}
                            />
                            <Text style={{ fontSize: 13, color: isOverdue ? COLORS.delete : COLORS.secondaryText, fontWeight: '500' }}>
                                {isOverdue ? `已延期 ${Math.abs(daysLeft)} 天` : `${daysLeft} 天后截止`}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Progress Circle (Mock visual for now) */}
                <View style={{ alignItems: 'flex-end', justifyContent: 'center' }}>
                    {/* Can switch to a Ring Chart later. For now, text. */}
                    <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.accent, opacity: 0.8 }}>
                        {Math.round(progress * 100)}<Text style={{ fontSize: 12 }}>%</Text>
                    </Text>
                </View>
            </View>

            {/* Progress Bar Line */}
            <View style={{ height: 4, backgroundColor: COLORS.line, borderRadius: 2, marginTop: 14, overflow: 'hidden' }}>
                <View style={{ width: `${progress * 100}%`, height: '100%', backgroundColor: item.color || COLORS.accent }} />
            </View>
        </TouchableOpacity>
    );
};

export default MinimalistProjectCard;

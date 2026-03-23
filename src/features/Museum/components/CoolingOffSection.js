import React from "react";
import { View, Text, Switch } from "react-native";
import Bounceable from '@shared/components/ui/Bounceable';

const COLORS = {
    secondaryText: '#8E8E93',
    accent: '#007AFF',
};

/**
 * CoolingOffSection
 * 「冷静期」开关 + 天数选择按钮，仅在「待购买」状态下显示。
 */
export default function CoolingOffSection({
    isCoolingOffEnabled,
    setIsCoolingOffEnabled,
    coolingOffDate,
    setCoolingOffDate,
    handleSetCoolingOff,
}) {
    return (
        <View style={{ marginTop: 20 }}>
            <View style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
            }}>
                <Text style={{ fontSize: 15, color: '#333', fontWeight: '500' }}>开启冷静期?</Text>
                <Switch
                    value={isCoolingOffEnabled}
                    onValueChange={(val) => {
                        setIsCoolingOffEnabled(val);
                        if (val && !coolingOffDate) {
                            handleSetCoolingOff(7); // 默认 7 天
                        } else if (!val) {
                            setCoolingOffDate(null);
                        }
                    }}
                    trackColor={{ false: "#E0E0E0", true: COLORS.accent }}
                />
            </View>

            {isCoolingOffEnabled && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                    {[3, 7, 30].map((days) => {
                        const isSelected =
                            coolingOffDate &&
                            new Date(coolingOffDate).getDate() ===
                            new Date(new Date().setDate(new Date().getDate() + days)).getDate();
                        return (
                            <Bounceable
                                key={days}
                                style={{
                                    paddingHorizontal: 16,
                                    paddingVertical: 8,
                                    borderRadius: 20,
                                    backgroundColor: isSelected ? '#1C1C1E' : '#F5F5F7',
                                }}
                                onPress={() => handleSetCoolingOff(days)}
                            >
                                <Text style={{
                                    fontSize: 14,
                                    color: isSelected ? '#FFF' : '#333',
                                    fontWeight: isSelected ? '600' : '400',
                                }}>
                                    {days}天
                                </Text>
                            </Bounceable>
                        );
                    })}
                    <View style={{ width: "100%", marginTop: 5 }}>
                        <Text style={{ color: COLORS.secondaryText }}>
                            将在 {coolingOffDate} 解锁购买提醒
                        </Text>
                    </View>
                </View>
            )}
        </View>
    );
}

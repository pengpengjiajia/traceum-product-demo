/**
 * ActionCalendarOverlay - 行动日历覆盖层组件
 * 
 * 从 ScheduleScreen.js 提取的行动日历二级页面覆盖层。
 * 包含日期显示、日/周/月视图切换分段控件、以及 ScheduleView 内容。
 */

import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
    Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScheduleView from '../ScheduleView';

const screenHeight = Dimensions.get('window').height;

export default function ActionCalendarOverlay({
    overlayAnim,
    insets,
    actionSubView,
    onChangeSubView,
    scheduleData,
    onOpenCreateHabit,
    onOpenPlanDetail,
    onCreateAction,
    onEventTimeUpdate,
    onClose,
    navigation,
    COLORS,
}) {
    const now = new Date();
    const dayNum = now.getDate();
    const monthText = `${now.getMonth() + 1}月`;
    const weekdayText = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][now.getDay()];

    return (
        <Animated.View
            style={{
                ...StyleSheet.absoluteFillObject,
                zIndex: 100,
                top: insets.top + 8,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                overflow: 'hidden',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: -6 },
                shadowOpacity: 0.12,
                shadowRadius: 24,
                elevation: 20,
                transform: [{
                    translateY: overlayAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [screenHeight, 0],
                    }),
                }],
            }}
        >
            {/* Background */}
            <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: '#FAFBFF' }} />

            {/* Grab Indicator */}
            <View style={{ alignItems: 'center', paddingTop: 8, paddingBottom: 2 }}>
                <View style={{
                    width: 36,
                    height: 5,
                    borderRadius: 2.5,
                    backgroundColor: '#E0E0E7',
                }} />
            </View>

            {/* Header Area */}
            <View style={{
                paddingHorizontal: 20,
                paddingTop: 8,
                paddingBottom: 14,
            }}>
                {/* Row: Date info + Close button */}
                <View style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                }}>
                    {/* Date display */}
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={{
                            fontSize: 42,
                            fontWeight: '200',
                            color: '#2D3748',
                            lineHeight: 46,
                            letterSpacing: -2,
                        }}>
                            {dayNum}
                        </Text>
                        <View style={{ marginLeft: 8 }}>
                            <Text style={{
                                fontSize: 13,
                                fontWeight: '600',
                                color: '#4A5568',
                                letterSpacing: -0.2,
                            }}>
                                {monthText}
                            </Text>
                            <Text style={{
                                fontSize: 12,
                                fontWeight: '400',
                                color: '#A0AEC0',
                                marginTop: 1,
                            }}>
                                {weekdayText}
                            </Text>
                        </View>
                    </View>

                    {/* Close button */}
                    <TouchableOpacity
                        onPress={onClose}
                        style={{
                            width: 30,
                            height: 30,
                            borderRadius: 15,
                            backgroundColor: '#EDF2F7',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginTop: 4,
                        }}
                    >
                        <Ionicons name="close" size={18} color="#718096" />
                    </TouchableOpacity>
                </View>

                {/* Segmented control */}
                <View style={{
                    flexDirection: 'row',
                    backgroundColor: '#EDF2F7',
                    borderRadius: 10,
                    padding: 2,
                }}>
                    {[
                        { key: 'calendar', label: '日视图' },
                        { key: 'week', label: '周视图' },
                        { key: 'month', label: '月视图' },
                    ].map((tab) => {
                        const isActive = actionSubView === tab.key;
                        return (
                            <TouchableOpacity
                                key={tab.key}
                                onPress={() => onChangeSubView(tab.key)}
                                style={{
                                    flex: 1,
                                    paddingVertical: 7,
                                    borderRadius: 8,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    backgroundColor: isActive ? '#FFF' : 'transparent',
                                    shadowColor: isActive ? '#000' : 'transparent',
                                    shadowOffset: { width: 0, height: 1 },
                                    shadowOpacity: isActive ? 0.08 : 0,
                                    shadowRadius: 3,
                                    elevation: isActive ? 2 : 0,
                                }}
                            >
                                <Text style={{
                                    fontSize: 13,
                                    fontWeight: isActive ? '600' : '400',
                                    color: isActive ? '#2D3748' : '#A0AEC0',
                                }}>
                                    {tab.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>

            {/* Subtle separator */}
            <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: '#E2E8F0' }} />

            {/* Content */}
            <View style={{ flex: 1, backgroundColor: '#FFF' }}>
                <ScheduleView
                    viewMode={actionSubView}
                    actionSubView={actionSubView}
                    onChangeSubView={onChangeSubView}
                    scheduleData={scheduleData}
                    onOpenCreateHabit={onOpenCreateHabit}
                    onOpenPlanDetail={onOpenPlanDetail}
                    onCreateAction={onCreateAction}
                    onEventTimeUpdate={onEventTimeUpdate}
                    onSwitchToAction={onClose}
                    navigation={navigation}
                    COLORS={COLORS}
                />
            </View>
        </Animated.View>
    );
}

import React from 'react';
import {
    TouchableOpacity,
    Alert,
    Platform,
    ActionSheetIOS,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

/**
 * PileMenuButton — 堆/册的 ••• 操作菜单按钮
 * 
 * 功能: 设置封面 / 关联项目·目标 / 升级为册(或退化为堆)
 */
const PileMenuButton = ({
    currentPile,
    navigation,
    // DB functions
    updateThought,
    upgradePileToBook,
    downgradeBookToPile,
    // data refreshers
    loadThoughts,
    // modal toggles
    setShowPilePlanPicker,
}) => {
    if (!currentPile) return null;

    const handlePress = () => {
        const isBook = currentPile.type === 'book';
        const options = isBook
            ? ['设置封面', '关联项目/目标', '退化为堆', '取消']
            : ['设置封面', '关联项目/目标', '升级为册', '取消'];
        const cancelIndex = options.length - 1;
        const destructiveIndex = isBook ? 2 : -1;

        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                { options, cancelButtonIndex: cancelIndex, destructiveButtonIndex: destructiveIndex },
                async (idx) => {
                    if (idx === cancelIndex) return;

                    if (idx === 0) {
                        // 设置封面
                        const result = await ImagePicker.launchImageLibraryAsync({
                            mediaTypes: ImagePicker.MediaTypeOptions.Images,
                            allowsEditing: true,
                            aspect: [3, 2],
                            quality: 0.8,
                        });
                        if (!result.canceled) {
                            const uri = result.assets[0].uri;
                            await updateThought(
                                currentPile.id,
                                currentPile.title,
                                currentPile.content || '',
                                currentPile.date || null,
                                [uri],
                                currentPile.status || 'seed',
                                currentPile.color || null,
                            );
                            navigation.setParams({ pile: { ...currentPile, images: JSON.stringify([uri]) } });
                            loadThoughts();
                        }
                    } else if (idx === 1) {
                        // 关联项目/目标
                        setShowPilePlanPicker(true);
                    } else if (isBook && idx === 2) {
                        // 退化为堆
                        Alert.alert('退化为堆', '将清除所有排序和章节，确定？', [
                            { text: '取消', style: 'cancel' },
                            {
                                text: '确定', style: 'destructive', onPress: async () => {
                                    await downgradeBookToPile(currentPile.id);
                                    navigation.setParams({ pile: { ...currentPile, type: 'pile' } });
                                    loadThoughts();
                                }
                            },
                        ]);
                    } else if (!isBook && idx === 2) {
                        // 升级为册
                        await upgradePileToBook(currentPile.id);
                        navigation.setParams({ pile: { ...currentPile, type: 'book' } });
                        loadThoughts();
                        Alert.alert('已升级', '想法堆已升级为册，卡片已按时间排序');
                    }
                },
            );
        }
    };

    return (
        <TouchableOpacity
            onPress={handlePress}
            style={{
                width: 40, height: 40, borderRadius: 20,
                backgroundColor: '#FFF',
                shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
                alignItems: 'center', justifyContent: 'center',
                marginRight: 10,
            }}
        >
            <Ionicons name="ellipsis-horizontal" size={20} color="#1C1C1E" />
        </TouchableOpacity>
    );
};

export default PileMenuButton;

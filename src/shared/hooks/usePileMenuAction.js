import { Alert, Platform, ActionSheetIOS } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ensureBoardPositions, downgradeBoardToPile } from '@shared/database';

const usePileMenuAction = ({
    currentPile,
    navigation,
    updateThought,
    upgradePileToBook,
    downgradeBookToPile,
    loadThoughts,
    setShowPilePlanPicker,
}) => {
    const handlePress = () => {
        if (!currentPile) return;

        const isBook = currentPile.type === 'book';
        const isBoard = currentPile.type === 'board';

        let options;
        let destructiveIndex = -1;

        if (isBoard) {
            options = ['设置封面', '关联项目/目标', '打开白板视图', '退化为堆', '取消'];
            destructiveIndex = 3;
        } else if (isBook) {
            options = ['设置封面', '关联项目/目标', '打开白板视图', '退化为堆', '取消'];
            destructiveIndex = 3;
        } else {
            options = ['设置封面', '关联项目/目标', '打开白板视图', '升级为册', '取消'];
        }
        const cancelIndex = options.length - 1;

        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                { options, cancelButtonIndex: cancelIndex, destructiveButtonIndex: destructiveIndex },
                async (idx) => {
                    if (idx === cancelIndex) return;

                    switch (idx) {
                        case 0: {
                            // 设置封面
                            const result = await ImagePicker.launchImageLibraryAsync({
                                mediaTypes: ['images'],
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
                            break;
                        }
                        case 1:
                            setShowPilePlanPicker(true);
                            break;
                        case 2:
                            // 打开白板视图 — 不需要提前 ensureBoardPositions
                            // WhiteboardScreen mount 时自动调用
                            navigation.navigate({ name: 'Whiteboard', params: { board: currentPile }, key: `wb_${currentPile.id}` });
                            break;
                        case 3:
                            if (isBoard) {
                                Alert.alert('退化为堆', '将改为普通堆，白板布局信息保留', [
                                    { text: '取消', style: 'cancel' },
                                    {
                                        text: '确定', style: 'destructive', onPress: async () => {
                                            await downgradeBoardToPile(currentPile.id);
                                            navigation.setParams({ pile: { ...currentPile, type: 'pile' } });
                                            loadThoughts();
                                        }
                                    },
                                ]);
                            } else if (isBook) {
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
                            } else {
                                await upgradePileToBook(currentPile.id);
                                navigation.setParams({ pile: { ...currentPile, type: 'book' } });
                                loadThoughts();
                                Alert.alert('已升级', '想法堆已升级为册，卡片已按时间排序');
                            }
                            break;
                    }
                },
            );
        }
    };

    return handlePress;
};

export default usePileMenuAction;

import { Alert, Platform, ActionSheetIOS } from 'react-native';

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

        const options = ['打开白板视图', '取消'];
        const cancelIndex = options.length - 1;

        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                { options, cancelButtonIndex: cancelIndex },
                async (idx) => {
                    if (idx === cancelIndex) return;

                    switch (idx) {
                        case 0:
                            // 打开白板视图 — WhiteboardScreen mount 时自动调用 ensureBoardPositions
                            navigation.navigate({ name: 'Whiteboard', params: { board: currentPile }, key: `wb_${currentPile.id}` });
                            break;
                    }
                },
            );
        }
    };

    return handlePress;
};

export default usePileMenuAction;

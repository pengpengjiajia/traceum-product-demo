import { showActionSheetWithOptions } from "@shared/services/platformDialogs";
import { openWhiteboard } from "@shared/navigation/openWhiteboard";
import { useLanguage } from "@shared/i18n";

const usePileMenuAction = ({
    currentPile,
    navigation,
    updateThought,
    loadThoughts,
    setShowPilePlanPicker,
}) => {
    const { t } = useLanguage();

    const handlePress = () => {
        if (!currentPile) return;

        const options = [
            t("whiteboard.actions.openWhiteboardView", "打开白板视图"),
            t("common.cancel", "取消"),
        ];
        const cancelIndex = options.length - 1;

        showActionSheetWithOptions(
            { options, cancelButtonIndex: cancelIndex },
            async (idx) => {
                if (idx === cancelIndex) return;

                switch (idx) {
                    case 0:
                        // 打开白板视图 — WhiteboardScreen mount 时自动调用 ensureBoardPositions
                        openWhiteboard(navigation, { board: currentPile });
                        break;
                }
            },
        );
    };

    return handlePress;
};

export default usePileMenuAction;

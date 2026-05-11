import BioDetailScreen from './screens/BioDetailScreen';
import DiaryEditorScreen from '../Schedule/screens/DiaryEditorScreen';
import ThoughtsScreen from './screens/ThoughtsScreen';
import WhiteboardScreen from './screens/WhiteboardScreen';
import { createCrossPlatformStackModalOptions } from '@shared/platform/modalContracts';
import { getScreenProductName } from '@shared/navigation/screenNames';

export const thoughtRoutes = [
    {
        name: "BioDetail",
        component: BioDetailScreen,
        options: {
            title: getScreenProductName("BioDetail"),
            headerShown: false,
            presentation: 'card',
        },
    },
    {
        name: "ActionThoughtDetail",
        component: BioDetailScreen,
        options: {
            title: getScreenProductName("ActionThoughtDetail"),
            headerShown: false,
            ...createCrossPlatformStackModalOptions(),
            contentStyle: { backgroundColor: '#FFF' },
        },
    },
    {
        // 日记入口：专用 DiaryEditorScreen，从底部以跨平台 modal 弹出
        name: "DiaryDetail",
        component: DiaryEditorScreen,
        options: {
            title: getScreenProductName("DiaryDetail"),
            headerShown: false,
            ...createCrossPlatformStackModalOptions(),
            contentStyle: { backgroundColor: '#FFF' },
        },
    },
    {
        name: "ThoughtPile",
        component: ThoughtsScreen,
        options: ({ route }) => {
            if (route.params?.pilePosition) {
                return {
                    title: getScreenProductName("ThoughtPile"),
                    headerShown: false,
                    animation: 'none',
                    gestureEnabled: false,
                };
            }
            // 普通 pile push → 标准 iOS 侧滑
            return {
                title: getScreenProductName("ThoughtPile"),
                headerShown: false,
                animation: 'default',
            };
        },
    },
    {
        name: "Whiteboard",
        component: WhiteboardScreen,
        options: {
            title: getScreenProductName("Whiteboard"),
            headerShown: false,
            animation: 'fade',
        }
    }
];

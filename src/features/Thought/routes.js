import BioDetailScreen from './screens/BioDetailScreen';
import ThoughtsScreen from './screens/ThoughtsScreen';
import WhiteboardScreen from './screens/WhiteboardScreen';

export const thoughtRoutes = [
    {
        name: "BioDetail",
        component: BioDetailScreen,
        options: ({ route }) => ({
            headerShown: false,
            animation: route.params?.noAnimation ? 'none' : 'fade',
        }),
    },
    {
        name: "ActionThoughtDetail",
        component: BioDetailScreen,
        options: {
            headerShown: false,
            presentation: 'formSheet',
            sheetAllowedDetents: [0.7, 1.0],
            sheetGrabberVisible: true,
            sheetCornerRadius: 20,
        },
    },
    {
        name: "ThoughtPile",
        component: ThoughtsScreen,
        options: ({ route }) => ({
            title: "想法堆",
            headerShown: false,
            // pile 有 pilePosition → 禁用默认动画（使用自定义展开）
            // book 有 bookPosition → 禁用默认动画（使用翻书动画）
            animation: (route.params?.pilePosition || route.params?.bookPosition) ? 'none' : 'default',
        })
    },
    {
        name: "Whiteboard",
        component: WhiteboardScreen,
        options: {
            headerShown: false,
            animation: 'fade',
        }
    }
];

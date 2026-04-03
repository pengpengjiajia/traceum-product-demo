import BioDetailScreen from './screens/BioDetailScreen';
import DiaryEditorScreen from '../Schedule/screens/DiaryEditorScreen';
import ThoughtsScreen from './screens/ThoughtsScreen';
import WhiteboardScreen from './screens/WhiteboardScreen';

export const thoughtRoutes = [
    {
        name: "BioDetail",
        component: BioDetailScreen,
        options: {
            headerShown: false,
            presentation: 'card',
        },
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
            sheetExpandsWhenScrolledToEdge: true,
            sheetLargestUndimmedDetentIndex: 'all',
            contentStyle: { backgroundColor: '#FFF' },
        },
    },
    {
        // 日记入口：专用 DiaryEditorScreen，从底部以 formSheet 弹出
        name: "DiaryDetail",
        component: DiaryEditorScreen,
        options: {
            headerShown: false,
            presentation: 'formSheet',
            sheetAllowedDetents: [0.7, 1.0],
            sheetGrabberVisible: true,
            sheetCornerRadius: 20,
            sheetExpandsWhenScrolledToEdge: true,
            sheetLargestUndimmedDetentIndex: 'all',
            contentStyle: { backgroundColor: '#FFF' },
        },
    },
    {
        name: "ThoughtPile",
        component: ThoughtsScreen,
        options: ({ route }) => {
            // 书架卡片（bookletTab）→ fade 渐入（分类入口，非跳转）
            if (route.params?.bookletTab) return { headerShown: false, animation: 'fade' };
            // pile/book 有自定义展开动画 → 禁用默认
            if (route.params?.pilePosition || route.params?.bookPosition) return { headerShown: false, animation: 'none' };
            // 普通 pile push → 标准 iOS 侧滑
            return { headerShown: false, animation: 'default' };
        },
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

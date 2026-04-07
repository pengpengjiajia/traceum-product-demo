import AddItemScreen from './screens/AddItemScreen';
import StackDetailScreen from './screens/StackDetailScreen';
import MuseumScreen from './screens/MuseumScreen';
import MuseumDetailScreen from './screens/MuseumDetailScreen';

export const museumRoutes = [
    {
        name: "AddItem",
        component: AddItemScreen,
        options: { title: "添加实体详情" }
    },
    {
        name: "StackDetail",
        component: StackDetailScreen,
        options: { title: "Stack" }
    },
    {
        name: "Museum",
        component: MuseumScreen,
        options: { headerShown: false }
    },
    {
        name: "MuseumDetail",
        component: MuseumDetailScreen,
        options: { presentation: "card", headerShown: false }
    }
];

import AddItemScreen from './screens/AddItemScreen';
import StackDetailScreen from './screens/StackDetailScreen';
import MuseumScreen from './screens/MuseumScreen';
import MuseumDetailScreen from './screens/MuseumDetailScreen';
import EntityValueMuseumScreen from './screens/EntityValueMuseumScreen';
import { getScreenProductName } from '@shared/navigation/screenNames';

export const museumRoutes = [
    {
        name: "AddItem",
        component: AddItemScreen,
        options: { title: getScreenProductName("AddItem") }
    },
    {
        name: "StackDetail",
        component: StackDetailScreen,
        options: { title: getScreenProductName("StackDetail") }
    },
    {
        name: "Museum",
        component: MuseumScreen,
        options: {
            title: getScreenProductName("Museum"),
            headerShown: false,
        }
    },
    {
        name: "EntityValueMuseum",
        component: EntityValueMuseumScreen,
        options: {
            title: getScreenProductName("EntityValueMuseum"),
            headerShown: false,
        }
    },
    {
        name: "MuseumDetail",
        component: MuseumDetailScreen,
        options: {
            title: getScreenProductName("MuseumDetail"),
            presentation: "card",
            headerShown: false,
        }
    }
];

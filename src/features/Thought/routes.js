import BioDetailScreen from './screens/BioDetailScreen';
import ThoughtDetailScreen from './screens/ThoughtDetailScreen';
import ThoughtsScreen from './screens/ThoughtsScreen';

export const thoughtRoutes = [
    {
        name: "BioDetail",
        component: BioDetailScreen,
        options: { presentation: "modal", headerShown: false }
    },
    {
        name: "ThoughtDetail",
        component: ThoughtDetailScreen,
        options: { headerShown: false }
    },
    {
        name: "ThoughtPile",
        component: ThoughtsScreen,
        options: { title: "想法堆", headerShown: false }
    }
];

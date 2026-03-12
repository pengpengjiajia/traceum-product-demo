import StatisticsScreen from './screens/StatisticsScreen';
import DataManagementScreen from './screens/DataManagementScreen';
import TagWeightsScreen from './screens/TagWeightsScreen';

export const profileRoutes = [
    {
        name: "Statistics",
        component: StatisticsScreen,
        options: { headerShown: false }
    },
    {
        name: "DataManagement",
        component: DataManagementScreen,
        options: { headerShown: false }
    },
    {
        name: "TagWeights",
        component: TagWeightsScreen,
        options: { headerShown: false }
    },
];

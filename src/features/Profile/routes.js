import StatisticsScreen from './screens/StatisticsScreen';
import DataManagementScreen from './screens/DataManagementScreen';
import TagWeightsScreen from './screens/TagWeightsScreen';
import SedimentedItemsScreen from './screens/SedimentedItemsScreen';
import RecycleBinScreen from './screens/RecycleBinScreen';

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
    {
        name: "SedimentedItems",
        component: SedimentedItemsScreen,
        options: { headerShown: false }
    },
    {
        name: "RecycleBin",
        component: RecycleBinScreen,
        options: { headerShown: false }
    },
];

import DataCenterScreen from './screens/DataCenterScreen';
import TagWeightsScreen from './screens/TagWeightsScreen';
import SedimentedItemsScreen from './screens/SedimentedItemsScreen';
import RecycleBinScreen from './screens/RecycleBinScreen';

export const profileRoutes = [
    {
        name: "DataCenter",
        component: DataCenterScreen,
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


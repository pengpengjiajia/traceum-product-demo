import DataCenterScreen from './screens/DataCenterScreen';
import TagWeightsScreen from './screens/TagWeightsScreen';
import RecycleBinScreen from './screens/RecycleBinScreen';
import { getScreenProductName } from '@shared/navigation/screenNames';

export const profileRoutes = [
    {
        name: "DataCenter",
        component: DataCenterScreen,
        options: {
            title: getScreenProductName("DataCenter"),
            headerShown: false,
        }
    },
    {
        name: "TagWeights",
        component: TagWeightsScreen,
        options: {
            title: getScreenProductName("TagWeights"),
            headerShown: false,
        }
    },
    {
        name: "RecycleBin",
        component: RecycleBinScreen,
        options: {
            title: getScreenProductName("RecycleBin"),
            headerShown: false,
        }
    },
];

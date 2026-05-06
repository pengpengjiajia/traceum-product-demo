import DataCenterScreen from './screens/DataCenterScreen';
import RecycleBinScreen from './screens/RecycleBinScreen';
import ReviewPlanningMuseumScreen from './screens/ReviewPlanningMuseumScreen';
import ReviewThoughtMuseumScreen from './screens/ReviewThoughtMuseumScreen';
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
        name: "RecycleBin",
        component: RecycleBinScreen,
        options: {
            title: getScreenProductName("RecycleBin"),
            headerShown: false,
        }
    },
    {
        name: "ReviewThoughtMuseum",
        component: ReviewThoughtMuseumScreen,
        options: {
            title: getScreenProductName("ReviewThoughtMuseum"),
            headerShown: false,
        }
    },
    {
        name: "ReviewPlanningMuseum",
        component: ReviewPlanningMuseumScreen,
        options: {
            title: getScreenProductName("ReviewPlanningMuseum"),
            headerShown: false,
        }
    },
];

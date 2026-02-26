import StatisticsScreen from './screens/StatisticsScreen';
import DataManagementScreen from './screens/DataManagementScreen';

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
    }
];

import SchedulePlanDetailScreen from "./screens/SchedulePlanDetailScreen";
import { getScreenProductName } from "@shared/navigation/screenNames";

export const scheduleRoutes = [
  {
    name: "SchedulePlanDetail",
    component: SchedulePlanDetailScreen,
    options: {
      title: getScreenProductName("SchedulePlanDetail"),
      headerShown: false,
      presentation: "card",
      gestureEnabled: true,
      fullScreenGestureEnabled: true,
      gestureDirection: "horizontal",
      animationMatchesGesture: true,
    },
  },
];

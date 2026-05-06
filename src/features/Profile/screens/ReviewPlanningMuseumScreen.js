import React from "react";

import PlanPanoramaScreen from "@features/Schedule/screens/PlanPanoramaScreen";

export default function ReviewPlanningMuseumScreen({ navigation }) {
  return (
    <PlanPanoramaScreen
      navigation={navigation}
      route={{
        params: {
          panoramaScope: "overdue",
          title: "规划馆",
          hideCreate: true,
          hidePlanningBoard: true,
        },
      }}
    />
  );
}

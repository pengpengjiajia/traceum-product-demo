import React from "react";

import PlanPanoramaScreen from "@features/Schedule/screens/PlanPanoramaScreen";
import { useLanguage } from "@shared/i18n";

export default function ReviewPlanningMuseumScreen({ navigation }) {
  const { t } = useLanguage();

  return (
    <PlanPanoramaScreen
      navigation={navigation}
      route={{
        params: {
          panoramaScope: "overdue",
          title: t("settings.items.planningMuseum", "规划馆"),
          hideCreate: true,
          hidePlanningBoard: true,
        },
      }}
    />
  );
}

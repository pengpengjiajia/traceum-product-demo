import React from "react";
import { Text, View } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import { getTodayDate } from "@shared/utils/date";
import { useLanguage } from "@shared/i18n/LanguageContext";
import { normalizePlanPeriodDate } from "../SchedulePlanPeriodSection";

const FINAL_PLAN_STATUSES = new Set(["done", "farewell", "completed"]);

const isActionOverdue = (action) => {
  const endDate = normalizePlanPeriodDate(action?.end_date);
  return Boolean(
    endDate && endDate < getTodayDate() && !FINAL_PLAN_STATUSES.has(action?.status),
  );
};

const ProjectActionRow = ({ action, styles, onPress }) => {
  const { t } = useLanguage();
  const overdue = isActionOverdue(action);

  return (
    <Bounceable
      style={styles.projectActionRow}
      contentStyle={styles.projectActionRowContent}
      scaleTo={0.98}
      onPress={() => onPress?.(action)}
    >
      <Text style={styles.projectActionTitle} numberOfLines={1}>
        {action.title}
      </Text>
      {overdue ? (
        <View style={styles.projectActionOverdueBadge}>
          <Text style={styles.projectActionOverdueText}>
            {t("planning.status.overdue", "逾期")}
          </Text>
        </View>
      ) : null}
    </Bounceable>
  );
};

export default React.memo(ProjectActionRow);

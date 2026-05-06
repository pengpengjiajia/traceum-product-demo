export const mergeReviewDays = (focusReview, reviewTimeline) => {
  const byDate = {};

  (focusReview?.dailyTrend || []).forEach((day) => {
    byDate[day.date] = {
      date: day.date,
      minutes: day.minutes || 0,
      sessionCount: day.sessionCount || 0,
      sessions: focusReview?.daysByDate?.[day.date]?.sessions || [],
      signalCount: 0,
    };
  });

  (reviewTimeline?.days || []).forEach((day) => {
    const current = byDate[day.date] || {
      date: day.date,
      minutes: 0,
      sessionCount: 0,
      sessions: [],
    };
    byDate[day.date] = {
      ...current,
      signalCount: day.signalCount || 0,
    };
  });

  return Object.values(byDate)
    .map((day) => ({
      ...day,
      totalSignal: (day.minutes || 0) + (day.sessionCount || 0) + (day.signalCount || 0),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
};

const WEEK_LABELS = ["日", "一", "二", "三", "四", "五", "六"];

export const CONNECTION_TYPE_LABELS = {
  item: "实体",
  thought: "想法",
  goal: "愿景",
  project: "项目",
  habit: "行动",
  stage: "阶段",
};

export const formatFocusMinutes = (minutes) => {
  const safeMinutes = Math.max(Math.round(minutes || 0), 0);
  if (safeMinutes <= 0) return null;
  if (safeMinutes < 60) return `${safeMinutes}m`;
  const hours = Math.floor(safeMinutes / 60);
  const remain = safeMinutes % 60;
  return `${hours}h${remain > 0 ? ` ${remain}m` : ""}`;
};

export const formatShortDate = (dateStr) => {
  if (!dateStr) return "";
  const [, month, day] = dateStr.split("-");
  return `${Number(month)}.${Number(day)}`;
};

export const getDateMeta = (dateStr) => {
  if (!dateStr) return { day: "", week: "", label: "" };
  const date = new Date(`${dateStr}T00:00:00`);
  const [, , day] = dateStr.split("-");
  return {
    day: String(Number(day)),
    week: WEEK_LABELS[date.getDay()],
    label: `${formatShortDate(dateStr)} 周${WEEK_LABELS[date.getDay()]}`,
  };
};

export const getEntryText = (entry, fallback) =>
  entry?.contentExcerpt || entry?.title || fallback;

export const mergeReviewDays = (focusReview, reviewTimeline) => {
  const byDate = {};
  (focusReview?.dailyTrend || []).forEach((day) => {
    byDate[day.date] = {
      date: day.date,
      minutes: day.minutes || 0,
      sessionCount: day.sessionCount || 0,
      sessions: focusReview?.daysByDate?.[day.date]?.sessions || [],
      thoughts: [],
      diaries: [],
      moments: [],
      itemTouches: [],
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
      thoughts: day.thoughts || [],
      diaries: day.diaries || [],
      moments: day.moments || [],
      itemTouches: day.itemTouches || [],
      signalCount: day.signalCount || 0,
    };
  });

  return Object.values(byDate)
    .map((day) => ({
      ...day,
      recordCount:
        (day.thoughts?.length || 0) +
        (day.diaries?.length || 0) +
        (day.moments?.length || 0),
      totalSignal:
        (day.minutes || 0) +
        (day.sessionCount || 0) +
        (day.signalCount || 0),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
};

export const collectConnections = (day) => {
  const rows = [];
  const seen = new Set();

  const add = (connection) => {
    if (!connection?.id || !connection?.title) return;
    const key = `${connection.type}:${connection.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    rows.push(connection);
  };

  (day.sessions || []).forEach((session) => {
    if (session.goal?.id) {
      add({ id: session.goal.id, title: session.goal.title, type: "goal" });
    }
    if (session.project?.id) {
      add({ id: session.project.id, title: session.project.title, type: "project" });
    }
    if (session.actionId) {
      add({ id: session.actionId, title: session.actionTitle, type: "habit" });
    }
    (session.items || []).forEach((item) =>
      add({ id: item.id, title: item.title, type: "item" }),
    );
    (session.thoughts || []).forEach((thought) =>
      add({ id: thought.id, title: thought.title || thought.content, type: "thought" }),
    );
  });

  [...(day.thoughts || []), ...(day.diaries || []), ...(day.moments || [])].forEach(
    (entry) => {
      (entry.connections || []).forEach(add);
    },
  );

  (day.itemTouches || []).forEach((touch) => {
    add({ id: touch.itemId, title: touch.itemTitle, type: "item" });
    if (touch.actionId) {
      add({ id: touch.actionId, title: touch.actionTitle, type: "habit" });
    }
  });

  return rows.slice(0, 12);
};

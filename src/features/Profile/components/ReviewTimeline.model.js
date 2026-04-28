import { collectConnections } from "./ReviewTimeline.utils";

const MOOD_EMOJI = {
  1: "😣",
  2: "😐",
  3: "😊",
  4: "🔥",
};

export const buildTextRecords = (day) =>
  [
    ...(day?.moments || []),
    ...(day?.diaries || []),
    ...(day?.thoughts || []),
  ].slice(0, 8);

export const flattenTextRecords = (days) =>
  days
    .flatMap((day) =>
      [
        ...(day?.moments || []),
        ...(day?.diaries || []),
        ...(day?.thoughts || []),
      ].map((entry) => ({ ...entry, reviewDate: day.date })),
    )
    .sort(
      (a, b) =>
        String(b.reviewDate || "").localeCompare(String(a.reviewDate || "")) ||
        (Number(b.createdAt || b.updatedAt || 0) || 0) -
          (Number(a.createdAt || a.updatedAt || 0) || 0),
    );

export const getMomentMeta = (entry) => {
  const moodEmoji = MOOD_EMOJI[Number(entry?.mood)] || null;
  return [entry?.timePoint, moodEmoji].filter(Boolean).join(" · ");
};

export const getRangeLabel = (rangeOptions, activeRangeId) =>
  rangeOptions?.find((option) => option.id === activeRangeId)?.label || "这一段";

export const hasDaySignal = (day) =>
  !!day &&
  ((day.minutes || 0) > 0 ||
    (day.sessions?.length || 0) > 0 ||
    (day.recordCount || 0) > 0 ||
    (day.itemTouches?.length || 0) > 0 ||
    collectConnections(day).length > 0);

export const summarizeRange = (days, entityReview) => {
  const totalMinutes = days.reduce((sum, day) => sum + (day.minutes || 0), 0);
  const recordCount = days.reduce((sum, day) => sum + (day.recordCount || 0), 0);
  const sessionCount = days.reduce((sum, day) => sum + (day.sessionCount || 0), 0);
  const activeDays = days.filter(hasDaySignal).length;
  const entityCount = new Set([
    ...(entityReview?.touchedItems || []).map((item) => item.id),
    ...(entityReview?.createdItems || []).map((item) => item.id),
  ]).size;

  return { totalMinutes, recordCount, sessionCount, activeDays, entityCount };
};

export const buildPlanningProgress = (days) => {
  const byKey = new Map();

  days.forEach((day) => {
    (day.sessions || []).forEach((session) => {
      const owner = session.project || session.goal || {
        id: session.actionId,
        title: session.actionTitle,
        type: "habit",
      };
      if (!owner?.id || !owner?.title) return;

      const key = `${owner.type || "plan"}:${owner.id}`;
      const current = byKey.get(key) || {
        id: owner.id,
        title: owner.title,
        type: owner.type || (session.project ? "project" : session.goal ? "goal" : "habit"),
        goalTitle: session.project ? session.goal?.title : null,
        minutes: 0,
        sessionCount: 0,
        actions: new Set(),
        items: new Set(),
        thoughts: new Set(),
        latestDate: day.date,
      };

      current.minutes += session.minutes || 0;
      current.sessionCount += 1;
      if (session.actionTitle) current.actions.add(session.actionTitle);
      (session.items || []).forEach((item) => item.title && current.items.add(item.title));
      (session.thoughts || []).forEach((thought) => {
        const title = thought.title || thought.content;
        if (title) current.thoughts.add(title);
      });
      if (String(day.date) > String(current.latestDate)) current.latestDate = day.date;
      byKey.set(key, current);
    });
  });

  return [...byKey.values()]
    .sort(
      (a, b) =>
        (b.minutes || 0) - (a.minutes || 0) ||
        (b.sessionCount || 0) - (a.sessionCount || 0) ||
        String(b.latestDate).localeCompare(String(a.latestDate)),
    )
    .slice(0, 5)
    .map((plan) => ({
      ...plan,
      actions: [...plan.actions].slice(0, 3),
      items: [...plan.items].slice(0, 3),
      thoughts: [...plan.thoughts].slice(0, 3),
    }));
};

export const buildConnectionInsights = (days) => {
  const byKey = new Map();

  days.forEach((day) => {
    collectConnections(day).forEach((connection) => {
      const key = `${connection.type}:${connection.id}`;
      const current = byKey.get(key) || {
        ...connection,
        count: 0,
        dates: new Set(),
      };
      current.count += 1;
      current.dates.add(day.date);
      byKey.set(key, current);
    });
  });

  return [...byKey.values()]
    .sort(
      (a, b) =>
        b.dates.size - a.dates.size ||
        b.count - a.count ||
        String(a.title).localeCompare(String(b.title)),
    )
    .slice(0, 6)
    .map((item) => ({
      ...item,
      dayCount: item.dates.size,
    }));
};

export const countUniqueConnections = (days) => {
  const seen = new Set();
  days.forEach((day) => {
    collectConnections(day).forEach((connection) => {
      seen.add(`${connection.type}:${connection.id}`);
    });
  });
  return seen.size;
};

export const buildNarrative = ({
  rangeLabel,
  stats,
  plans,
  entityReview,
  textCount,
  connectionCount,
}) => {
  const lines = [];
  const topPlan = plans[0];
  const topEntity = entityReview?.touchedItems?.[0] || entityReview?.createdItems?.[0];

  if (stats.activeDays > 0) {
    lines.push(`${rangeLabel}里有 ${stats.activeDays} 天留下了行动、想法或照面的痕迹。`);
  }
  if (topPlan) {
    lines.push(
      `主要推进的是「${topPlan.title}」${topPlan.goalTitle ? `，它归在「${topPlan.goalTitle}」之下` : ""}。`,
    );
  }
  if (topEntity) {
    lines.push(`「${topEntity.title}」是这段时间反复出现的实体。`);
  }
  if (textCount > 0 || connectionCount > 0) {
    lines.push(
      [
        textCount > 0 ? `${textCount} 条想法/日记/此刻` : null,
        connectionCount > 0 ? `${connectionCount} 条连接` : null,
      ]
        .filter(Boolean)
        .join("，") + "把这段时间串了起来。",
    );
  }

  return lines.slice(0, 4);
};

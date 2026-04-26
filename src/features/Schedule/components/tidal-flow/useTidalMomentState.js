import { useMemo } from "react";

const MOMENT_NEARBY_THRESHOLD_MINS = 15;

export default function useTidalMomentState({
  todayMoments,
  effectiveMins,
}) {
  const nearMoment = useMemo(() => {
    if (todayMoments.length === 0) return null;

    let closest = null;
    let minDiff = Infinity;

    for (const moment of todayMoments) {
      const [hours, minutes] = (moment.time_point || "00:00")
        .split(":")
        .map(Number);
      const momentMins = hours * 60 + minutes;
      const diff = Math.abs(effectiveMins - momentMins);

      if (diff <= MOMENT_NEARBY_THRESHOLD_MINS && diff < minDiff) {
        minDiff = diff;
        closest = moment;
      }
    }

    return closest;
  }, [todayMoments, effectiveMins]);

  return {
    nearMoment,
  };
}

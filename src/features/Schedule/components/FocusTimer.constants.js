export const MINUTE_OPTIONS = [1];

for (let i = 5; i <= 120; i += 5) {
  MINUTE_OPTIONS.push(i);
}

export const POMODORO_PRESETS = [
  {
    label: "经典",
    labelKey: "planning.focus.presetClassic",
    work: 25,
    rest: 5,
    sets: 4,
  },
  {
    label: "长专注",
    labelKey: "planning.focus.presetLongFocus",
    work: 45,
    rest: 10,
    sets: 3,
  },
  {
    label: "深度",
    labelKey: "planning.focus.presetDeep",
    work: 60,
    rest: 15,
    sets: 2,
  },
  {
    label: "短专注",
    labelKey: "planning.focus.presetShortFocus",
    work: 15,
    rest: 3,
    sets: 6,
  },
];

export const formatTime = (totalSeconds) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
};

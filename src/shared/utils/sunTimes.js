/**
 * sunTimes.js — 日出日落近似查表
 *
 * 设计决策：按月查表（北半球中纬度 ~30°N），不依赖 GPS / expo-location。
 * 精确到分钟级对感受体验无本质差异，但多了位置权限的摩擦。
 *
 * 参照 SKILL: mod-tidal-flow/resources/breathing-axis.md
 */

const SUN_TABLE = [
    { sunrise: '07:15', sunset: '17:45' }, // 1月
    { sunrise: '07:00', sunset: '18:10' }, // 2月
    { sunrise: '06:35', sunset: '18:30' }, // 3月
    { sunrise: '06:05', sunset: '18:50' }, // 4月
    { sunrise: '05:45', sunset: '19:10' }, // 5月
    { sunrise: '05:35', sunset: '19:25' }, // 6月
    { sunrise: '05:40', sunset: '19:25' }, // 7月
    { sunrise: '05:55', sunset: '19:10' }, // 8月
    { sunrise: '06:10', sunset: '18:40' }, // 9月
    { sunrise: '06:25', sunset: '18:05' }, // 10月
    { sunrise: '06:45', sunset: '17:35' }, // 11月
    { sunrise: '07:10', sunset: '17:30' }, // 12月
];

/**
 * 获取当月的日出日落时间
 * @param {number} [month] - 月份 (1-12)，默认当前月
 * @returns {{ sunrise: string, sunset: string, sunriseMins: number, sunsetMins: number }}
 */
export const getSunTimes = (month) => {
    const m = month || (new Date().getMonth() + 1);
    const idx = Math.max(0, Math.min(11, m - 1));
    const entry = SUN_TABLE[idx];
    const [sh, sm] = entry.sunrise.split(':').map(Number);
    const [eh, em] = entry.sunset.split(':').map(Number);
    return {
        sunrise: entry.sunrise,
        sunset: entry.sunset,
        sunriseMins: sh * 60 + sm,
        sunsetMins: eh * 60 + em,
    };
};

export default getSunTimes;

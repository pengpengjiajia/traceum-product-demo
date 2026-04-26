import React from "react";
import Svg, {
  Path as SvgPath,
  Circle as SvgCircle,
  Line as SvgLine,
  Defs,
  LinearGradient as SvgGradient,
  Stop,
} from "react-native-svg";

export const RIVER_COLOR = "#F5A623";
const RIVER_DEEP = "#E8963C";
const RIVER_LIGHT = "#FFD700";
const RIVER_FOAM = "#FFFFFF";
const CATMULL_ROM_T = 0.18;

const pointsToSvgPathWithStart = (points, startCommand = "M") => {
  if (!points || points.length < 2) return "";
  let d = `${startCommand}${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];
    const cp1x = p1.x + (p2.x - p0.x) * CATMULL_ROM_T;
    const cp1y = p1.y + (p2.y - p0.y) * CATMULL_ROM_T;
    const cp2x = p2.x - (p3.x - p1.x) * CATMULL_ROM_T;
    const cp2y = p2.y - (p3.y - p1.y) * CATMULL_ROM_T;
    d += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
  }
  return d;
};

export const pointsToSvgPath = (points) => pointsToSvgPathWithStart(points, "M");

export const bandToSvgPath = (upperPts, lowerPts) => {
  if (!upperPts || !lowerPts || upperPts.length < 2) return "";
  const upper = pointsToSvgPath(upperPts);
  const reversed = [...lowerPts].reverse();
  const lower = pointsToSvgPathWithStart(reversed, "L");
  return upper + lower + " Z";
};

export function TimeRiverSvgLayer({
  containerWidth,
  height,
  hasData,
  upperPts,
  lowerPts,
  curvePoints,
  PAD_X,
  BOTTOM_Y,
  usableW,
  isWeekNavActive,
  dateWindow,
  colW,
  textureHitTargets,
  activeDot,
  isExploring,
  showIdleRiver = true,
  selectedDate,
}) {
  const svgId = React.useId().replace(/[:]/g, "");
  const riverGradId = `riverGrad${svgId}`;
  const bankGradId = `bankGrad${svgId}`;
  const horizonGradId = `horizonGrad${svgId}`;
  const shouldDrawIdleRiver = !hasData && showIdleRiver && curvePoints?.length >= 2;
  const shouldDrawRiver = (hasData || shouldDrawIdleRiver) && curvePoints?.length >= 2;
  const shouldDrawBand =
    (hasData || shouldDrawIdleRiver) && upperPts?.length >= 2 && lowerPts?.length >= 2;

  return (
    <Svg
      width={containerWidth}
      height={height}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      <Defs>
        <SvgGradient id={riverGradId} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={RIVER_DEEP} />
          <Stop offset="0.52" stopColor={RIVER_COLOR} />
          <Stop offset="1" stopColor={RIVER_LIGHT} />
        </SvgGradient>
        <SvgGradient id={bankGradId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={RIVER_LIGHT} stopOpacity="0.02" />
          <Stop offset="0.5" stopColor={RIVER_COLOR} stopOpacity="0.11" />
          <Stop offset="1" stopColor={RIVER_DEEP} stopOpacity="0.025" />
        </SvgGradient>
        <SvgGradient id={horizonGradId} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={RIVER_DEEP} stopOpacity="0" />
          <Stop offset="0.18" stopColor={RIVER_COLOR} stopOpacity="0.08" />
          <Stop offset="0.82" stopColor={RIVER_COLOR} stopOpacity="0.08" />
          <Stop offset="1" stopColor={RIVER_LIGHT} stopOpacity="0" />
        </SvgGradient>
      </Defs>

      {shouldDrawBand && (
        <SvgPath
          d={bandToSvgPath(upperPts, lowerPts)}
          fill={`url(#${bankGradId})`}
          stroke="none"
          opacity={hasData ? 1 : 0.62}
        />
      )}

      {shouldDrawBand && (
        <>
          <SvgPath
            d={pointsToSvgPath(upperPts)}
            fill="none"
            stroke="rgba(245, 166, 35, 0.08)"
            strokeWidth={1}
            strokeLinecap="round"
            opacity={hasData ? 1 : 0.45}
          />
          <SvgPath
            d={pointsToSvgPath(lowerPts)}
            fill="none"
            stroke="rgba(255, 255, 255, 0.55)"
            strokeWidth={1}
            strokeLinecap="round"
            opacity={hasData ? 1 : 0.38}
          />
        </>
      )}

      {shouldDrawRiver && (
        <SvgPath
          d={pointsToSvgPath(curvePoints)}
          fill="none"
          stroke="rgba(245, 166, 35, 0.06)"
          strokeWidth={18}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {shouldDrawRiver && (
        <SvgPath
          d={pointsToSvgPath(curvePoints)}
          fill="none"
          stroke="rgba(245, 166, 35, 0.12)"
          strokeWidth={10}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={hasData ? 1 : 0.72}
        />
      )}

      {shouldDrawRiver && (
        <SvgPath
          d={pointsToSvgPath(curvePoints)}
          fill="none"
          stroke={`url(#${riverGradId})`}
          strokeWidth={hasData ? 3 : 2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={hasData ? 1 : 0.56}
        />
      )}

      {hasData && curvePoints?.length >= 2 && (
        <SvgPath
          d={pointsToSvgPath(curvePoints)}
          fill="none"
          stroke="rgba(255, 255, 255, 0.52)"
          strokeWidth={0.85}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.72}
        />
      )}

      <SvgLine
        x1={PAD_X}
        y1={BOTTOM_Y}
        x2={usableW + PAD_X}
        y2={BOTTOM_Y}
        stroke={`url(#${horizonGradId})`}
        strokeWidth={1}
      />

      {isWeekNavActive &&
        dateWindow.map(({ date, isToday, isFuture }, index) => {
          const cx = PAD_X + index * colW + colW / 2;
          const cy = BOTTOM_Y + 9;
          const isSelected = selectedDate === date;
          return (
            <React.Fragment key={`tick-${date}`}>
              {isSelected && (
                <SvgCircle
                  cx={cx}
                  cy={cy}
                  r={6}
                  fill="rgba(245, 166, 35, 0.08)"
                />
              )}
              <SvgCircle
                cx={cx}
                cy={cy}
                r={isSelected ? 2.7 : isToday ? 2.3 : 1.45}
                fill={isFuture ? "rgba(60, 60, 67, 0.13)" : RIVER_COLOR}
                opacity={isSelected ? 0.82 : isToday ? 0.68 : isFuture ? 1 : 0.32}
              />
            </React.Fragment>
          );
        })}

      {textureHitTargets.map((target) => (
        <React.Fragment key={`pearl-${target.id}`}>
          <SvgCircle
            cx={target.x}
            cy={target.y}
            r={4}
            fill="rgba(255, 215, 0, 0.11)"
          />
          <SvgCircle
            cx={target.x}
            cy={target.y}
            r={2}
            fill={RIVER_COLOR}
            opacity={0.72}
          />
          <SvgCircle
            cx={target.x}
            cy={target.y}
            r={0.8}
            fill={RIVER_FOAM}
            opacity={0.82}
          />
        </React.Fragment>
      ))}

      {activeDot && shouldDrawIdleRiver && !isExploring && (
        <>
          <SvgCircle
            cx={activeDot.x}
            cy={activeDot.y}
            r={8}
            fill="rgba(245, 166, 35, 0.10)"
          />
          <SvgCircle
            cx={activeDot.x}
            cy={activeDot.y}
            r={2.4}
            fill={RIVER_COLOR}
            opacity={0.42}
          />
        </>
      )}

      {activeDot && hasData && !isExploring && (
        <>
          <SvgCircle
            cx={activeDot.x}
            cy={activeDot.y}
            r={10}
            fill="rgba(245, 166, 35, 0.13)"
          />
          <SvgCircle
            cx={activeDot.x}
            cy={activeDot.y}
            r={5.4}
            fill="rgba(245, 166, 35, 0.26)"
            stroke="rgba(255, 255, 255, 0.76)"
            strokeWidth={1}
          />
          <SvgCircle cx={activeDot.x} cy={activeDot.y} r={2.7} fill={RIVER_FOAM} />
          <SvgCircle cx={activeDot.x} cy={activeDot.y} r={1.35} fill={RIVER_COLOR} />
        </>
      )}
    </Svg>
  );
}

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
}) {
  const shouldDrawIdleRiver = !hasData && showIdleRiver && curvePoints?.length >= 2;

  return (
    <Svg
      width={containerWidth}
      height={height}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      <Defs>
        <SvgGradient id="riverGrad" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#E8963C" />
          <Stop offset="0.5" stopColor="#F5A623" />
          <Stop offset="1" stopColor="#FFD700" />
        </SvgGradient>
      </Defs>

      {hasData && upperPts?.length >= 2 && lowerPts?.length >= 2 && (
        <SvgPath
          d={bandToSvgPath(upperPts, lowerPts)}
          fill="rgba(245, 166, 35, 0.06)"
          stroke="none"
        />
      )}

      {shouldDrawIdleRiver && (
        <SvgPath
          d={pointsToSvgPath(curvePoints)}
          fill="none"
          stroke="rgba(245, 166, 35, 0.08)"
          strokeWidth={8}
          strokeLinecap="round"
        />
      )}

      {shouldDrawIdleRiver && (
        <SvgPath
          d={pointsToSvgPath(curvePoints)}
          fill="none"
          stroke="rgba(245, 166, 35, 0.32)"
          strokeWidth={2}
          strokeLinecap="round"
        />
      )}

      {hasData && curvePoints?.length >= 2 && (
        <SvgPath
          d={pointsToSvgPath(curvePoints)}
          fill="none"
          stroke="rgba(245, 166, 35, 0.15)"
          strokeWidth={8}
          strokeLinecap="round"
        />
      )}

      {hasData && curvePoints?.length >= 2 && (
        <SvgPath
          d={pointsToSvgPath(curvePoints)}
          fill="none"
          stroke="url(#riverGrad)"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      )}

      <SvgLine
        x1={PAD_X}
        y1={BOTTOM_Y}
        x2={usableW + PAD_X}
        y2={BOTTOM_Y}
        stroke="rgba(0, 0, 0, 0.03)"
        strokeWidth={0.5}
      />

      {isWeekNavActive &&
        dateWindow.map((_, index) => (
          <SvgLine
            key={`tick-${index}`}
            x1={PAD_X + index * colW}
            y1={BOTTOM_Y}
            x2={PAD_X + index * colW}
            y2={BOTTOM_Y + 6}
            stroke="rgba(0, 0, 0, 0.04)"
            strokeWidth={0.5}
          />
        ))}

      {textureHitTargets.map((target) => (
        <SvgCircle
          key={`pearl-${target.id}`}
          cx={target.x}
          cy={target.y}
          r={2}
          fill={RIVER_COLOR}
          opacity={0.65}
        />
      ))}

      {activeDot && shouldDrawIdleRiver && !isExploring && (
        <>
          <SvgCircle
            cx={activeDot.x}
            cy={activeDot.y}
            r={5}
            fill="rgba(245, 166, 35, 0.18)"
          />
          <SvgCircle
            cx={activeDot.x}
            cy={activeDot.y}
            r={2.5}
            fill={RIVER_COLOR}
            opacity={0.45}
          />
        </>
      )}

      {activeDot && hasData && !isExploring && (
        <>
          <SvgCircle
            cx={activeDot.x}
            cy={activeDot.y}
            r={6}
            fill="rgba(245, 166, 35, 0.25)"
          />
          <SvgCircle
            cx={activeDot.x}
            cy={activeDot.y}
            r={5}
            fill={RIVER_COLOR}
            opacity={0.7}
          />
          <SvgCircle cx={activeDot.x} cy={activeDot.y} r={2.5} fill="#FFFFFF" />
        </>
      )}
    </Svg>
  );
}

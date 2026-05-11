/**
 * SoftShadow — Android 均匀阴影（仅用于 TabBar 等悬浮元素）
 *
 * react-native-shadow-2 SVG 渐变。
 * ⚠️ 不要用来包裹 Masonry/列表中的卡片（会破坏布局）。
 *
 * 仅 Android 生效；iOS 直接透传 children。
 */
import React from "react";
import { View } from "react-native";
import { Shadow } from "react-native-shadow-2";

import { isAndroid } from "@shared/platform/platformCapabilities";

const PRESETS = {
  card: { distance: 12, startAlpha: 0.055, offset: [0, 0] },
  float: { distance: 6, startAlpha: 0.025, offset: [0, 1] },
  chip: { distance: 8, startAlpha: 0.04, offset: [0, 0] },
};

const SoftShadow = ({
  children,
  level = "card",
  radius = 20,
  offset,
  stretch = false,
  style,
}) => {
  if (!isAndroid) {
    return <View style={style}>{children}</View>;
  }

  const preset = PRESETS[level] || PRESETS.card;
  const finalOffset = offset || preset.offset;

  return (
    <Shadow
      distance={preset.distance}
      startColor={`rgba(0,0,0,${preset.startAlpha})`}
      endColor="rgba(0,0,0,0)"
      offset={finalOffset}
      paintInside={false}
      containerStyle={{ backgroundColor: "transparent" }}
      style={[
        { borderRadius: radius, backgroundColor: "transparent" },
        style,
      ]}
      stretch={stretch}
    >
      {children}
    </Shadow>
  );
};

export default React.memo(SoftShadow);

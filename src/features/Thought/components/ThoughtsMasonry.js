import React from "react";
import { View } from "react-native";

import HOME_LAYOUT from "@shared/theme/homeLayout";
import s from "../screens/ThoughtsScreen.styles";

export default function ThoughtsMasonry({ displayItems, renderThoughtOrPile }) {
  const leftCol = [];
  const rightCol = [];

  displayItems.forEach((item, index) => {
    if (index % 2 === 0) leftCol.push(item);
    else rightCol.push(item);
  });

  return (
    <View
      style={[
        s.masonryRow,
        { paddingHorizontal: HOME_LAYOUT.thoughtMasonry.sidePadding },
      ]}
    >
      <View style={s.masonryCol}>
        {leftCol.map((item) => (
          <View key={item.id}>{renderThoughtOrPile(item)}</View>
        ))}
      </View>
      <View style={s.masonryCol}>
        {rightCol.map((item) => (
          <View key={item.id}>{renderThoughtOrPile(item)}</View>
        ))}
      </View>
    </View>
  );
}

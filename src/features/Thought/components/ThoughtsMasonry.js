import React from "react";
import { View } from "react-native";

import HOME_LAYOUT from "@shared/theme/homeLayout";
import s from "../screens/ThoughtsScreen.styles";

export default function ThoughtsMasonry({ displayItems, renderThoughtOrPile }) {
  const leftCol = [];
  const rightCol = [];

  displayItems.forEach((item, index) => {
    const entry = { item, index };
    if (index % 2 === 0) leftCol.push(entry);
    else rightCol.push(entry);
  });

  return (
    <View
      style={[
        s.masonryRow,
        { paddingHorizontal: HOME_LAYOUT.thoughtMasonry.sidePadding },
      ]}
    >
      <View style={s.masonryCol}>
        {leftCol.map(({ item, index }) => (
          <View key={item.id}>{renderThoughtOrPile(item, { entryIndex: index })}</View>
        ))}
      </View>
      <View style={s.masonryCol}>
        {rightCol.map(({ item, index }) => (
          <View key={item.id}>{renderThoughtOrPile(item, { entryIndex: index })}</View>
        ))}
      </View>
    </View>
  );
}

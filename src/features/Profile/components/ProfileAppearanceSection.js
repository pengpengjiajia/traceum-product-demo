import React from "react";
import { View } from "react-native";

import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import ProfileMenuItem from "./ProfileMenuItem";

export default function ProfileAppearanceSection({
  colors,
  sectionStyle,
  sectionHeaderContainerStyle,
  sectionHeaderTextStyle,
  isDarkMode,
  toggleTheme,
}) {
  return (
    <>
      <SectionHeaderRow
        title="外观"
        style={sectionHeaderContainerStyle}
        titleStyle={[sectionHeaderTextStyle, { color: colors.secondaryText }]}
      />
      <View style={[sectionStyle, { backgroundColor: colors.card }]}>
        <ProfileMenuItem
          colors={colors}
          icon="moon-outline"
          title="深色模式 (Dark Mode)"
          hasSwitch={true}
          hasArrow={false}
          value={isDarkMode}
          onSwitch={toggleTheme}
          isLast={true}
        />
      </View>
    </>
  );
}

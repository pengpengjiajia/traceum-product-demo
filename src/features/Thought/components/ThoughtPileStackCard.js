import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import ThoughtPinMarker from "./ThoughtPinMarker";
import styles from "./ThoughtPileStackCard.styles";

export default function ThoughtPileStackCard({
  item,
  count,
  isSelectionMode,
  isSelected,
  selectionColor,
  onPress,
  onLongPress,
}) {
  return (
    <View style={styles.root}>
      <View style={[styles.stackLayer, styles.stackBack]} />
      <View style={[styles.stackLayer, styles.stackLeft]} />
      <View style={[styles.stackLayer, styles.stackRight]} />
      <Bounceable
        key={item.id}
        style={styles.pressable}
        contentStyle={styles.mainCard}
        onPress={onPress}
        onLongPress={onLongPress}
      >
        {isSelectionMode && (
          <View style={styles.selectionOverlay}>
            <Ionicons
              name={isSelected ? "checkbox" : "square-outline"}
              size={24}
              color={isSelected ? selectionColor : "#CCC"}
            />
          </View>
        )}

        <View style={styles.content}>
          <View
            style={[
              styles.titleRow,
              isSelectionMode && styles.titleRowSelecting,
            ]}
          >
            <Text style={styles.title} numberOfLines={3} ellipsizeMode="tail">
              {item.title}
            </Text>
            {item.is_pinned === 1 && <ThoughtPinMarker style={styles.pin} />}
          </View>

          <View style={styles.footer}>
            <View style={styles.stackIconBadge}>
              <Ionicons name="layers" size={18} color="#8E8E93" />
            </View>
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{count} 项</Text>
            </View>
          </View>
        </View>
      </Bounceable>
    </View>
  );
}

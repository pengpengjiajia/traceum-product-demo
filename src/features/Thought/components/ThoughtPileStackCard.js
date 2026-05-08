import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import { formatItemCount } from "@shared/i18n/domainLabels";
import { useLanguage } from "@shared/i18n/LanguageContext";
import ThoughtPinMarker from "./ThoughtPinMarker";
import styles from "./ThoughtPileStackCard.styles";

function ThoughtPileStackCard({
  item,
  count,
  isSelectionMode,
  isSelected,
  selectionColor,
  onPress,
  onLongPress,
}, ref) {
  const { t } = useLanguage();
  const layerCount = Math.min(Math.max(count, 0), 3);
  const seed = (item?.id || "")
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);

  return (
    <View ref={ref} collapsable={false} style={styles.root}>
      {layerCount > 0 &&
        Array.from({ length: layerCount }).map((_, index) => {
          const i = index + 1;
          const rotate = ((seed + i * 13) % 11) - 5 + "deg";
          const tx = ((seed + i * 7) % 5) - 2;
          const ty = ((seed + i * 11) % 5) - 2;
          return (
            <View
              key={`stack-${index}`}
              style={[
                styles.stackLayer,
                {
                  transform: [
                    { rotate },
                    { translateX: tx },
                    { translateY: ty },
                  ],
                },
              ]}
            />
          );
        })}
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
              <Text style={styles.countText}>{formatItemCount(t, count)}</Text>
            </View>
          </View>
        </View>
      </Bounceable>
    </View>
  );
}

export default React.forwardRef(ThoughtPileStackCard);

import React from "react";
import { View, Text, FlatList, StyleSheet, Alert } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Bounceable from "@shared/components/ui/Bounceable";
import { GLASS, TOOLBAR_ICON } from "@shared/theme";
import { useLanguage } from "@shared/i18n";
import styles from "../screens/AddItemScreen.styles";

const CHILD_CARD_SIZE = 90;
const CHILD_IMAGE_RADIUS = 14;

export default function StackChildrenCarousel({
  stackChildren,
  navigation,
  handleUpdateChild,
  handleRemoveChild,
}) {
  const { t } = useLanguage();

  if (!stackChildren.length) return null;

  return (
    <View style={{ marginBottom: 16, marginTop: 4 }}>
      <View style={{ paddingHorizontal: 12, marginBottom: 12 }}>
        <Text style={[styles.sectionHeading, { marginBottom: 0 }]}>
          {t("warehouse.detail.stackContent", "组合内容（{{count}}）", {
            count: stackChildren.length,
          })}
        </Text>
      </View>
      <FlatList
        data={stackChildren}
        keyExtractor={(child) => String(child.id)}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        ItemSeparatorComponent={() => <View style={{ width: 14 }} />}
        snapToInterval={CHILD_CARD_SIZE + 14}
        decelerationRate="fast"
        renderItem={({ item: child }) => (
          <Bounceable
            scaleTo={0.93}
            haptic={true}
            style={{ width: CHILD_CARD_SIZE, alignItems: "center" }}
            onPress={() => {
              navigation.push("AddItem", {
                item: child,
                categoryTitle: t("warehouse.detail.entityDetail", "实体详情"),
                onSave: handleUpdateChild,
                onDelete: () => handleRemoveChild(child.id),
              });
            }}
            onLongPress={() => {
              Alert.alert(
                t("warehouse.detail.removeEntity", "移除实体"),
                t("warehouse.detail.removeFromGroupMessage", "将「{{name}}」从组合中移除？", {
                  name: child.title || t("common.unnamed", "未命名"),
                }),
                [
                  { text: t("common.cancel", "取消"), style: "cancel" },
                  {
                    text: t("warehouse.detail.remove", "移除"),
                    style: "destructive",
                    onPress: () => handleRemoveChild(child.id),
                  },
                ],
              );
            }}
          >
            <View
              style={{
                width: CHILD_CARD_SIZE,
                height: CHILD_CARD_SIZE,
                borderRadius: CHILD_IMAGE_RADIUS,
                borderCurve: "continuous",
                shadowColor: "#000000",
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.06 * 0.3,
                shadowRadius: 3 * 2.5,
              }}
            >
              <View
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: CHILD_IMAGE_RADIUS,
                  borderCurve: "continuous",
                  shadowColor: "#000000",
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.06 * 0.4,
                  shadowRadius: 3 * 1.2,
                }}
              >
                <View
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: CHILD_IMAGE_RADIUS,
                    borderCurve: "continuous",
                    shadowColor: "#000000",
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.06,
                    shadowRadius: 3,
                    elevation: 3,
                  }}
                >
                  <View
                    style={{
                      ...StyleSheet.absoluteFillObject,
                      backgroundColor: "#FFFFFF",
                      borderRadius: CHILD_IMAGE_RADIUS,
                      borderCurve: "continuous",
                      overflow: "hidden",
                      justifyContent: "center",
                      alignItems: "center",
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: GLASS.borderColor,
                      borderBottomColor: GLASS.borderBottomColor,
                    }}
                  >
                    {child.image ? (
                      <Image
                        source={child.image}
                        style={{
                          width: "100%",
                          height: "100%",
                          backgroundColor: "#F4F5F9",
                        }}
                        contentFit="cover"
                      />
                    ) : (
                      <LinearGradient
                        colors={["#F4F5F9", "#E5E5EA"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={{
                          width: "100%",
                          height: "100%",
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <Ionicons
                          name="cube-outline"
                          size={TOOLBAR_ICON.plain}
                          color="#C4C8CC"
                        />
                      </LinearGradient>
                    )}
                  </View>
                </View>
              </View>
            </View>

            <Text
              numberOfLines={1}
              style={{
                marginTop: 8,
                fontSize: 11,
                color: "#1C1C1E",
                letterSpacing: 0.2,
                textAlign: "center",
              }}
            >
              {child.title}
            </Text>
          </Bounceable>
        )}
      />
    </View>
  );
}

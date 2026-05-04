import React from "react";
import { Alert, View, Text } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import { updateHabitItemUnit } from "@shared/database";
import { prompt } from "@shared/services/platformDialogs";

const QUICK_UNITS = ["次", "km", "h", "min", "页", "千米"];

export default function ActionDetailLinkedEntitiesSection({
  ac,
  styles,
  linkedEntityList,
  isCreateMode,
  setPickerMode,
  setShowContextPicker,
  showUnitPicker,
  setShowUnitPicker,
  habit,
  onUpdate,
}) {
  return (
    <View style={styles.linkedSectionContainer}>
      <SectionHeaderRow
        icon="cube"
        iconSize={18}
        iconColor={ac.text3}
        iconStyle={styles.badgeIcon}
        title={<Text style={styles.cardHeaderTitle}>关联实体</Text>}
        style={styles.linkedSectionHeader}
        right={
          <InlineIconButton
            onPress={() => {
              setPickerMode("item");
              setShowContextPicker(true);
            }}
            icon="add-circle"
            size={24}
            iconSize={24}
            color={ac.text3}
          />
        }
      />

      <View>
        {linkedEntityList.length === 0 ? (
          <EmptyStateBlock
            title="暂无关联实体"
            style={{ paddingVertical: 12, paddingHorizontal: 0 }}
            titleStyle={[
              styles.emptyLogText,
              { marginTop: 0, marginBottom: 0, fontWeight: "400" },
            ]}
          />
        ) : (
          linkedEntityList.map((item, index) => {
            const hasExplicitUnit =
              typeof item.link_unit === "string" && item.link_unit.trim().length > 0;
            const openUnitPicker = () => {
              if (isCreateMode) return;
              setShowUnitPicker(showUnitPicker === item.id ? null : item.id);
            };
            const saveUnit = async (text) => {
              if (typeof text !== "string" || text.trim().length === 0) {
                return;
              }
              const saved = await updateHabitItemUnit(habit.id, item.id, text.trim());
              if (!saved) {
                Alert.alert("保存失败", "单位暂时无法保存，请重新关联实体后再试。");
                return;
              }
              onUpdate && onUpdate();
              setShowUnitPicker(null);
            };

            return (
              <View key={item.id + index}>
                <Bounceable
                  disabled={isCreateMode}
                  onPress={openUnitPicker}
                  onLongPress={hasExplicitUnit ? openUnitPicker : undefined}
                  contentStyle={styles.linkedItemRow}
                >
                  <View style={styles.linkedItemIcon}>
                    {item.image ? (
                      <Image
                        source={item.image}
                        style={{ width: "100%", height: "100%" }}
                        contentFit="cover"
                      />
                    ) : (
                      <Ionicons name="image-outline" size={20} color={ac.text3} />
                    )}
                  </View>
                  <View style={styles.linkedItemBody}>
                    <Text style={styles.linkedItemTitle}>{item.title}</Text>
                    <Text style={styles.linkedItemSubtitle}>
                      单位：{hasExplicitUnit ? item.link_unit : "设置单位"}
                    </Text>
                  </View>
                </Bounceable>

                {showUnitPicker === item.id && !isCreateMode && (
                  <View style={styles.unitPickerRow}>
                    {QUICK_UNITS.map((unit) => (
                      <Bounceable
                        key={unit}
                        style={[styles.unitBtn, item.link_unit === unit && styles.unitBtnActive]}
                        onPress={() => {
                          saveUnit(unit);
                        }}
                      >
                        <Text
                          style={[
                            styles.unitBtnText,
                            item.link_unit === unit && styles.unitBtnTextActive,
                          ]}
                        >
                          {unit}
                        </Text>
                      </Bounceable>
                    ))}
                    <Bounceable
                      style={styles.unitBtnCustom}
                      onPress={() => {
                        prompt(
                          "自定义单位",
                          "请输入单位名称",
                          [
                            { text: "取消", style: "cancel" },
                            {
                              text: "确定",
                              onPress: async (text) => {
                                if (text && text.trim()) {
                                  await saveUnit(text.trim());
                                }
                              },
                            },
                          ],
                          "plain-text",
                          "",
                        );
                      }}
                    >
                      <Text style={styles.unitBtnCustomText}>+ 自定义</Text>
                    </Bounceable>
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

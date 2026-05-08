import React from "react";
import { View, Text, FlatList, Modal, ScrollView } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import styles from "../screens/HomeScreen.styles";
import Bounceable from "@shared/components/ui/Bounceable";
import { getCategoryDisplayLabel } from "@shared/i18n/domainLabels";
import { useLanguage } from "@shared/i18n/LanguageContext";

/**
 * HomeModals
 * HomeScreen 中所有 Modal 组合（Stack创建、分类菜单、移动）。
 */
export default function HomeModals({
  // Stack Modal
  isStackModalVisible,
  setStackModalVisible,
  getAllItems,
  selectedItemsForStack,
  toggleItemSelection,
  handleCreateStack,
  // Menu Modal
  menuState,
  setMenuState,
  handleMenuAction,
  // Move Modal
  isMoveModalVisible,
  setMoveModalVisible,
  itemToMove,
  setItemToMove,
  categories,
  handleMoveItem,
  COLORS,
}) {
  const { t } = useLanguage();

  return (
    <>
      {/* Stack Creation Modal */}
      <Modal
        visible={isStackModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setStackModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t("warehouse.detail.createStack", "创建卡片堆")}</Text>
            <Text style={styles.modalSubtitle}>
              {t("warehouse.detail.selectEntitiesToArchive", "选择要归档的实体")}
            </Text>
            <FlatList
              data={getAllItems()}
              keyExtractor={(item) => item.id}
              style={{ maxHeight: 400, width: "100%" }}
              initialNumToRender={10}
              maxToRenderPerBatch={5}
              renderItem={({ item }) => (
                <Bounceable
                  style={[
                    styles.itemSelectRow,
                    selectedItemsForStack.includes(item.id) && styles.itemSelected,
                  ]}
                  onPress={() => toggleItemSelection(item.id)}
                >
                  {item.image ? (
                    <Image
                      source={item.image}
                      style={styles.selectThumb}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={styles.selectThumb} />
                  )}
                  <Text style={styles.selectTitle}>{item.title}</Text>
                  {selectedItemsForStack.includes(item.id) && (
                    <Ionicons name="checkmark-circle" size={20} color={COLORS.accent} />
                  )}
                </Bounceable>
              )}
            />
            <View style={styles.modalActions}>
              <Bounceable
                onPress={() => setStackModalVisible(false)}
                style={styles.modalBtnCancel}
              >
                <Text style={styles.modalBtnTextInternal}>{t("common.cancel", "取消")}</Text>
              </Bounceable>
              <Bounceable onPress={handleCreateStack} style={styles.modalBtnConfirm}>
                <Text style={[styles.modalBtnTextInternal, { color: "#FFF" }]}>
                  {t("common.create", "创建")}
                </Text>
              </Bounceable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Category Menu Modal */}
      <Modal
        visible={menuState.visible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setMenuState((prev) => ({ ...prev, visible: false }))}
      >
        <Bounceable
          style={styles.menuOverlay}
          onPress={() => setMenuState((prev) => ({ ...prev, visible: false }))}
        >
          <View
            style={[styles.customMenuContainer, { top: menuState.y + 10, right: 40 }]}
          >
            <Bounceable
              style={styles.menuOption}
              onPress={() => handleMenuAction("addSubColumn")}
            >
              <Text style={styles.menuOptionText}>
                + {t("warehouse.detail.addSubColumn", "增加子栏")}
              </Text>
            </Bounceable>
            <Bounceable
              style={styles.menuOption}
              onPress={() => handleMenuAction("stack")}
            >
              <Text style={styles.menuOptionText}>
                {t("warehouse.detail.stackIntoColumn", "组合到此栏")}
              </Text>
            </Bounceable>
            <Bounceable
              style={[styles.menuOption, { borderBottomWidth: 0 }]}
              onPress={() => handleMenuAction("delete")}
            >
              <Text style={[styles.menuOptionText, styles.menuOptionDestructive]}>
                {t("warehouse.detail.deleteColumn", "删除该栏")}
              </Text>
            </Bounceable>
          </View>
        </Bounceable>
      </Modal>

      {/* Move Item Modal */}
      <Modal
        visible={isMoveModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setMoveModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { maxHeight: "80%" }]}>
            <Text style={styles.modalTitle}>
              {t("warehouse.detail.moveToTitle", "移动 \"{{name}}\" 到...", {
                name: itemToMove?.title || t("common.unnamed", "未命名"),
              })}
            </Text>
            <ScrollView style={{ width: "100%" }}>
              {categories.map((cat) => (
                <View key={cat.id}>
                  <Bounceable
                    style={styles.modalCategoryRow}
                    onPress={() => {
                      if (itemToMove) {
                        handleMoveItem(itemToMove.id, cat.id).then(() => {
                          setMoveModalVisible(false);
                          setItemToMove(null);
                        });
                      }
                    }}
                  >
                    <Text style={styles.modalCategoryTitle}>{getCategoryDisplayLabel(cat, t)}</Text>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={COLORS.secondaryText}
                    />
                  </Bounceable>
                  {cat.children &&
                    cat.children.map((sub) => (
                      <Bounceable
                        key={sub.id}
                        style={styles.modalSubCategoryRow}
                        onPress={() => {
                          if (itemToMove) {
                            handleMoveItem(itemToMove.id, sub.id).then(() => {
                              setMoveModalVisible(false);
                              setItemToMove(null);
                            });
                          }
                        }}
                      >
                        <View style={styles.subCategoryIndicator} />
                        <Text style={styles.modalSubCategoryTitle}>
                          {getCategoryDisplayLabel(sub, t)}
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={14}
                          color={COLORS.secondaryText}
                        />
                      </Bounceable>
                    ))}
                </View>
              ))}
            </ScrollView>
            <Bounceable
              style={[styles.modalBtnCancel, { marginTop: 10 }]}
              onPress={() => {
                setMoveModalVisible(false);
                setItemToMove(null);
              }}
            >
              <Text style={styles.modalBtnTextInternal}>{t("common.cancel", "取消")}</Text>
            </Bounceable>
          </View>
        </View>
      </Modal>
    </>
  );
}

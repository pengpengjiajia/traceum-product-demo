import React from "react";
import {
    View, Text, FlatList, Modal,
    ScrollView, StyleSheet, Animated,
} from "react-native";
import { Image } from 'expo-image';
import { Ionicons } from "@expo/vector-icons";
import WishlistView from "./WishlistView";
import styles from "../screens/HomeScreen.styles";
import Bounceable from '@shared/components/ui/Bounceable';

/**
 * HomeModals
 * HomeScreen 中所有 Modal 组合（Drawer、Stack创建、分类菜单、移动、拖拽覆盖）。
 */
export default function HomeModals({
    // Drawer
    isDrawerOpen, closeDrawer, drawerAnim, overlayOpacity, DRAWER_WIDTH, COLORS,
    // Stack Modal
    isStackModalVisible, setStackModalVisible,
    getAllItems, selectedItemsForStack, toggleItemSelection, handleCreateStack,
    // Menu Modal
    menuState, setMenuState, handleMenuAction,
    // Move Modal
    isMoveModalVisible, setMoveModalVisible,
    itemToMove, setItemToMove, categories, handleMoveItem,
    // Screen width
    screenWidth,
}) {
    return (
        <>
            {/* Drawer Overlay */}
            {isDrawerOpen && (
                <Bounceable
                    style={StyleSheet.absoluteFill}
                   
                    onPress={closeDrawer}
                >
                    <Animated.View
                        style={[
                            StyleSheet.absoluteFill,
                            { backgroundColor: "rgba(0,0,0,0.4)", opacity: overlayOpacity },
                        ]}
                    />
                </Bounceable>
            )}

            {/* Wishlist Drawer Panel */}
            <Animated.View
                style={[
                    styles.drawerPanel,
                    {
                        transform: [{ translateX: drawerAnim }],
                        width: screenWidth * 0.75,
                        backgroundColor: '#FAF8F5',
                    },
                ]}
            >
                <View style={{
                    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
                    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12,
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: 'rgba(197, 168, 128, 0.2)',
                }}>
                    <Text style={{
                        fontSize: 22, fontFamily: 'NotoSerifSC_700Bold',
                        color: '#2A303C', letterSpacing: 0.5,
                    }}>
                        🎁 心愿单
                    </Text>
                    <Bounceable
                        onPress={closeDrawer}
                        style={{
                            width: 32, height: 32, borderRadius: 16,
                            backgroundColor: 'rgba(0,0,0,0.05)',
                            justifyContent: 'center', alignItems: 'center',
                        }}
                    >
                        <Ionicons name="close" size={18} color="#8E8E93" />
                    </Bounceable>
                </View>
                <WishlistView isVisible={isDrawerOpen} />
            </Animated.View>

            {/* Stack Creation Modal */}
            <Modal
                visible={isStackModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setStackModalVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>创建卡片堆</Text>
                        <Text style={styles.modalSubtitle}>选择要归档的实体</Text>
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
                                <Text style={styles.modalBtnTextInternal}>取消</Text>
                            </Bounceable>
                            <Bounceable
                                onPress={handleCreateStack}
                                style={styles.modalBtnConfirm}
                            >
                                <Text style={[styles.modalBtnTextInternal, { color: "#FFF" }]}>创建</Text>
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
                            <Text style={styles.menuOptionText}>+ 增加子栏</Text>
                        </Bounceable>
                        <Bounceable
                            style={styles.menuOption}
                            onPress={() => handleMenuAction("stack")}
                        >
                            <Text style={styles.menuOptionText}>组合到此栏</Text>
                        </Bounceable>
                        <Bounceable
                            style={[styles.menuOption, { borderBottomWidth: 0 }]}
                            onPress={() => handleMenuAction("delete")}
                        >
                            <Text style={[styles.menuOptionText, styles.menuOptionDestructive]}>
                                删除该栏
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
                            移动 "{itemToMove?.title}" 到...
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
                                        <Text style={styles.modalCategoryTitle}>{cat.title}</Text>
                                        <Ionicons name="chevron-forward" size={16} color={COLORS.secondaryText} />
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
                                                <Text style={styles.modalSubCategoryTitle}>{sub.title}</Text>
                                                <Ionicons name="chevron-forward" size={14} color={COLORS.secondaryText} />
                                            </Bounceable>
                                        ))}
                                </View>
                            ))}
                        </ScrollView>
                        <Bounceable
                            style={[styles.modalBtnCancel, { marginTop: 10 }]}
                            onPress={() => { setMoveModalVisible(false); setItemToMove(null); }}
                        >
                            <Text style={styles.modalBtnTextInternal}>取消</Text>
                        </Bounceable>
                    </View>
                </View>
            </Modal>
        </>
    );
}

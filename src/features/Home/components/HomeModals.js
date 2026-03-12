import React from "react";
import {
    View, Text, TouchableOpacity, Image, FlatList, Modal,
    ScrollView, StyleSheet, Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import WishlistView from "./WishlistView";
import SubCategoryManagerModal from "./SubCategoryManagerModal";
import styles from "../screens/HomeScreen.styles";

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
    // SubCategory Manager
    managerCategory, setManagerCategory,
    handleSubCategoryAdd, handleSubCategoryDelete,
    handleSubCategoryReorder, handleSubCategoryRename,
    handleDeleteCategory, openStackModal,
    navigateToCategoryDetail,
    // Move Modal
    isMoveModalVisible, setMoveModalVisible,
    itemToMove, setItemToMove, categories, handleMoveItem,
    // Drag
    draggingItem,
    // Screen width
    screenWidth,
}) {
    return (
        <>
            {/* Drawer Overlay */}
            {isDrawerOpen && (
                <TouchableOpacity
                    style={StyleSheet.absoluteFill}
                    activeOpacity={1}
                    onPress={closeDrawer}
                >
                    <Animated.View
                        style={[
                            StyleSheet.absoluteFill,
                            { backgroundColor: "rgba(0,0,0,0.4)", opacity: overlayOpacity },
                        ]}
                    />
                </TouchableOpacity>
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
                    <TouchableOpacity
                        onPress={closeDrawer}
                        style={{
                            width: 32, height: 32, borderRadius: 16,
                            backgroundColor: 'rgba(0,0,0,0.05)',
                            justifyContent: 'center', alignItems: 'center',
                        }}
                    >
                        <Ionicons name="close" size={18} color="#8E8E93" />
                    </TouchableOpacity>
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
                                <TouchableOpacity
                                    style={[
                                        styles.itemSelectRow,
                                        selectedItemsForStack.includes(item.id) && styles.itemSelected,
                                    ]}
                                    onPress={() => toggleItemSelection(item.id)}
                                >
                                    <Image
                                        source={item.image ? { uri: item.image } : null}
                                        style={styles.selectThumb}
                                    />
                                    <Text style={styles.selectTitle}>{item.title}</Text>
                                    {selectedItemsForStack.includes(item.id) && (
                                        <Ionicons name="checkmark-circle" size={20} color={COLORS.accent} />
                                    )}
                                </TouchableOpacity>
                            )}
                        />
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                onPress={() => setStackModalVisible(false)}
                                style={styles.modalBtnCancel}
                            >
                                <Text style={styles.modalBtnTextInternal}>取消</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={handleCreateStack}
                                style={styles.modalBtnConfirm}
                            >
                                <Text style={[styles.modalBtnTextInternal, { color: "#FFF" }]}>创建</Text>
                            </TouchableOpacity>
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
                <TouchableOpacity
                    style={styles.menuOverlay}
                    activeOpacity={1}
                    onPress={() => setMenuState((prev) => ({ ...prev, visible: false }))}
                >
                    <View
                        style={[styles.customMenuContainer, { top: menuState.y + 10, right: 40 }]}
                    >
                        <TouchableOpacity
                            style={styles.menuOption}
                            onPress={() => handleMenuAction("addSubColumn")}
                        >
                            <Text style={styles.menuOptionText}>+ 增加子栏</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.menuOption}
                            onPress={() => handleMenuAction("stack")}
                        >
                            <Text style={styles.menuOptionText}>组合到此栏</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.menuOption, { borderBottomWidth: 0 }]}
                            onPress={() => handleMenuAction("delete")}
                        >
                            <Text style={[styles.menuOptionText, styles.menuOptionDestructive]}>
                                删除该栏
                            </Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* SubCategory Manager */}
            <SubCategoryManagerModal
                visible={!!managerCategory}
                category={managerCategory}
                onClose={() => setManagerCategory(null)}
                onAddSubCategory={handleSubCategoryAdd}
                onDeleteSubCategory={handleSubCategoryDelete}
                onReorder={handleSubCategoryReorder}
                onRenameSubCategory={handleSubCategoryRename}
                onDeleteCategory={handleDeleteCategory}
                onStackItems={(catId) => openStackModal(catId)}
                onEditDetails={navigateToCategoryDetail}
            />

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
                                    <TouchableOpacity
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
                                    </TouchableOpacity>
                                    {cat.children &&
                                        cat.children.map((sub) => (
                                            <TouchableOpacity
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
                                            </TouchableOpacity>
                                        ))}
                                </View>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={[styles.modalBtnCancel, { marginTop: 10 }]}
                            onPress={() => { setMoveModalVisible(false); setItemToMove(null); }}
                        >
                            <Text style={styles.modalBtnTextInternal}>取消</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Drag Overlay */}
            {draggingItem && (
                <View style={StyleSheet.absoluteFill} pointerEvents="none" zIndex={999}>
                    <Animated.View
                        style={[
                            styles.card,
                            { position: "absolute", top: 0, left: 0, opacity: 0.9, shadowOpacity: 0.5, elevation: 10 },
                        ]}
                    >
                        <Image
                            source={{ uri: draggingItem.image }}
                            style={styles.itemImage}
                            resizeMode="cover"
                        />
                    </Animated.View>
                </View>
            )}
        </>
    );
}

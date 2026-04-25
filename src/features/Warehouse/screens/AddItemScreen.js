import React, { useLayoutEffect } from "react";
import { View, Text, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import styles, { COLORS } from "./AddItemScreen.styles";
import ItemDetailsSection from "../components/ItemDetailsSection";
import ItemIdentitySection from "../components/ItemIdentitySection";
import ItemNotesSection from "../components/ItemNotesSection";
import StackChildrenCarousel from "../components/StackChildrenCarousel";
import GlassCard from "@shared/components/ui/GlassCard";
import InlineCreateAction from "@shared/components/ui/InlineCreateAction";
import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import AddItemScreenModals from "./AddItemScreenModals";
import useAddItemScreenController from "../hooks/useAddItemScreenController";
import { enableLayoutAnimationExperimental } from "@shared/platform/layoutAnimation";

enableLayoutAnimationExperimental();

export default function AddItemScreen({ route, navigation }) {
  const { onSave, onDelete, item, categoryId } = route.params || {};
  const initialStatus = item?.status;
  const isStack = !!item?.isStack;
  const {
    stackChildren,
    handleUpdateChild,
    handleRemoveChild,
    isBasicInfoExpanded,
    isBasicInfoEditing,
    setIsBasicInfoEditing,
    name,
    setName,
    subtitle,
    setSubtitle,
    image,
    setImage,
    basicProperties,
    setBasicProperties,
    status,
    setStatus,
    categories,
    isCategoryPickerVisible,
    setCategoryPickerVisible,
    setSelectedCategory,
    habitDetails,
    showActionLogs,
    setShowActionLogs,
    expandedHabit,
    setExpandedHabit,
    isCoolingOffEnabled,
    setIsCoolingOffEnabled,
    coolingOffDate,
    setCoolingOffDate,
    handleSetCoolingOff,
    pickerVisible,
    pickerConfig,
    setPickerConfig,
    pickerInputValue,
    setPickerInputValue,
    openPicker,
    closePicker,
    setPickerVisible,
    isCalendarVisible,
    openCalendar,
    handleDateSelect,
    closeCalendar,
    selectedDateValue,
    isCropModalVisible,
    tempImageUri,
    closeCropModal,
    detailTemplates,
    setDetailTemplates,
    activeTemplateName,
    setActiveTemplateName,
    customFields,
    setCustomFields,
    fieldTemplates,
    setFieldTemplates,
    handleUpdateField,
    handleDeleteField,
    handleDeleteTag,
    handleOpenAddBlock,
    getDetailTemplates,
    insertDetailTemplate,
    deleteDetailTemplate,
    insertFieldTemplate,
    getFieldTemplates,
    nameRef,
    subtitleInputRef,
    handleAddImage,
    toggleBasicInfo,
    showFarewellModal,
    farewellReflection,
    setFarewellReflection,
    farewellImages,
    setFarewellImages,
    handleConfirmFarewell,
    handleFarewellAndIterate,
    handleDelete,
    cancelFarewell,
    mentionedDiaries,
    iterationLinks,
    combinedNotes,
    goToAddBio,
    goToEditBio,
    renderStatusSection,
  } = useAddItemScreenController({
    item,
    categoryId,
    isStack,
    initialStatus,
    onSave,
    onDelete,
    navigation,
    route,
  });

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  return (
    <View style={styles.screenRoot}>
      <SafeAreaView edges={["top", "bottom"]} style={styles.screenSafeArea}>
        <ScrollView
          contentContainerStyle={styles.screenScrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.inlineHeader}>
            <ToolbarIconButton
              onPress={() => navigation.goBack()}
              icon="chevron-back"
              color={COLORS.primaryText}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            />
            <ToolbarIconButton
              onPress={() => setIsBasicInfoEditing(!isBasicInfoEditing)}
              icon={isBasicInfoEditing ? "checkmark" : "create-outline"}
              color={isBasicInfoEditing ? "#0A84FF" : COLORS.primaryText}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            />
          </View>

          {/* Main Card — 毛玻璃悬浮岛 */}
          <GlassCard style={styles.mainCard}>
            <View style={styles.mainCardContent}>
              {/* 1. 实体名称与副标题 */}
              <ItemIdentitySection
                name={name}
                setName={setName}
                nameRef={nameRef}
                subtitle={subtitle}
                setSubtitle={setSubtitle}
                subtitleInputRef={subtitleInputRef}
                image={image}
                isStack={isStack}
                stackChildren={stackChildren}
                handleAddImage={handleAddImage}
                secondaryTextColor={COLORS.secondaryText}
              />

              {/* 3. 实体状态 — 组合实体不显示 */}
              {!isStack &&
                (status !== null
                  ? renderStatusSection()
                  : isBasicInfoEditing && (
                      <View style={styles.addStatusRow}>
                        <InlineCreateAction
                          onPress={() => setStatus("正在使用")}
                          label="添加实体状态"
                          icon="add-circle-outline"
                          color={COLORS.secondaryText}
                          style={styles.addStatusAction}
                          textStyle={styles.addStatusActionText}
                          iconSize={18}
                        />
                      </View>
                    ))}

              {/* 3b. 组合实体 — 子实体横向轮播 */}
              {isStack && (
                <StackChildrenCarousel
                  stackChildren={stackChildren}
                  navigation={navigation}
                  handleUpdateChild={handleUpdateChild}
                  handleRemoveChild={handleRemoveChild}
                />
              )}

              {/* 4. 详细信息 — 组合实体不显示属性 */}
              {!isStack && (
                <ItemDetailsSection
                  status={status}
                  isBasicInfoExpanded={isBasicInfoExpanded}
                  isBasicInfoEditing={isBasicInfoEditing}
                  toggleBasicInfo={toggleBasicInfo}
                  detailTemplates={detailTemplates}
                  activeTemplateName={activeTemplateName}
                  setActiveTemplateName={setActiveTemplateName}
                  basicProperties={basicProperties}
                  setBasicProperties={setBasicProperties}
                  customFields={customFields}
                  setCustomFields={setCustomFields}
                  fieldTemplates={fieldTemplates}
                  setFieldTemplates={setFieldTemplates}
                  setDetailTemplates={setDetailTemplates}
                  getDetailTemplates={getDetailTemplates}
                  insertDetailTemplate={insertDetailTemplate}
                  deleteDetailTemplate={deleteDetailTemplate}
                  insertFieldTemplate={insertFieldTemplate}
                  getFieldTemplates={getFieldTemplates}
                  setPickerConfig={setPickerConfig}
                  setPickerInputValue={setPickerInputValue}
                  setPickerVisible={setPickerVisible}
                  openCalendar={openCalendar}
                  openPicker={openPicker}
                  handleUpdateField={handleUpdateField}
                  handleDeleteField={handleDeleteField}
                  handleDeleteTag={handleDeleteTag}
                  handleOpenAddBlock={handleOpenAddBlock}
                  isCoolingOffEnabled={isCoolingOffEnabled}
                  setIsCoolingOffEnabled={setIsCoolingOffEnabled}
                  coolingOffDate={coolingOffDate}
                  setCoolingOffDate={setCoolingOffDate}
                  handleSetCoolingOff={handleSetCoolingOff}
                  iterationLinks={iterationLinks}
                  navigation={navigation}
                  route={route}
                />
              )}

              <ItemNotesSection
                status={status}
                headingStyle={styles.sectionHeading}
                accentColor={COLORS.accent}
                goToAddBio={goToAddBio}
                habitDetails={habitDetails}
                showActionLogs={showActionLogs}
                setShowActionLogs={setShowActionLogs}
                expandedHabit={expandedHabit}
                setExpandedHabit={setExpandedHabit}
                combinedNotes={combinedNotes}
                goToEditBio={goToEditBio}
                mentionedDiaries={mentionedDiaries}
                navigation={navigation}
              />

              {/* 6. 删除按钮 — 仅编辑模式可见 */}
              {item && isBasicInfoEditing && (
                <Bounceable style={styles.deleteButton} onPress={handleDelete}>
                  <Text style={styles.deleteButtonText}>删除实体</Text>
                </Bounceable>
              )}
            </View>
          </GlassCard>
        </ScrollView>

        <AddItemScreenModals
          pickerVisible={pickerVisible}
          pickerConfig={pickerConfig}
          pickerInputValue={pickerInputValue}
          setPickerInputValue={setPickerInputValue}
          closePicker={closePicker}
          isCropModalVisible={isCropModalVisible}
          tempImageUri={tempImageUri}
          closeCropModal={closeCropModal}
          setImage={setImage}
          categories={categories}
          isCategoryPickerVisible={isCategoryPickerVisible}
          setSelectedCategory={setSelectedCategory}
          setCategoryPickerVisible={setCategoryPickerVisible}
          setStatus={setStatus}
          isCalendarVisible={isCalendarVisible}
          closeCalendar={closeCalendar}
          handleDateSelect={handleDateSelect}
          selectedDateValue={selectedDateValue}
          showFarewellModal={showFarewellModal}
          item={item}
          farewellReflection={farewellReflection}
          setFarewellReflection={setFarewellReflection}
          farewellImages={farewellImages}
          setFarewellImages={setFarewellImages}
          handleConfirmFarewell={handleConfirmFarewell}
          handleFarewellAndIterate={handleFarewellAndIterate}
          cancelFarewell={cancelFarewell}
          handleAddImage={handleAddImage}
        />
      </SafeAreaView>
    </View>
  );
}

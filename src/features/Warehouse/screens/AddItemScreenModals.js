import React from "react";

import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import OptionPickerModal from "@shared/components/ui/OptionPickerModal";
import { persistImageUri } from "@shared/utils/persistImageUris";

import CategoryPickerModal from "../components/CategoryPickerModal";
import FarewellModal from "../components/FarewellModal";
import ImageCropModal from "../components/ImageCropModal";

const AddItemScreenModals = ({
  pickerVisible,
  pickerConfig,
  pickerInputValue,
  setPickerInputValue,
  closePicker,
  isCropModalVisible,
  tempImageUri,
  closeCropModal,
  setImage,
  categories,
  isCategoryPickerVisible,
  setSelectedCategory,
  setCategoryPickerVisible,
  setStatus,
  isCalendarVisible,
  closeCalendar,
  handleDateSelect,
  selectedDateValue,
  showFarewellModal,
  item,
  farewellReflection,
  setFarewellReflection,
  farewellImages,
  setFarewellImages,
  handleConfirmFarewell,
  handleFarewellAndIterate,
  cancelFarewell,
  handleAddImage,
}) => (
  <>
    <OptionPickerModal
      visible={pickerVisible}
      title={pickerConfig.title}
      subtitle={pickerConfig.subtitle}
      options={pickerConfig.options}
      onClose={closePicker}
      showInput={pickerConfig.showInput}
      inputPlaceholder={pickerConfig.inputPlaceholder}
      inputValue={pickerInputValue}
      onInputChange={setPickerInputValue}
      onInputSubmit={(text) => pickerConfig.onInputSubmit?.(text)}
      inputSubmitLabel={pickerConfig.inputSubmitLabel}
    />

    <ImageCropModal
      visible={isCropModalVisible}
      imageUri={tempImageUri}
      onClose={closeCropModal}
      onConfirm={async (croppedUri) => {
        try {
          const permanentPath = await persistImageUri(croppedUri, "item");
          setImage(permanentPath);
        } catch (error) {
          console.error("Save image failed", error);
        }
        closeCropModal();
      }}
    />

    <CategoryPickerModal
      visible={isCategoryPickerVisible}
      categories={categories}
      onSelect={(categoryId) => {
        setSelectedCategory(categoryId);
        setCategoryPickerVisible(false);
        setStatus("正在使用");
      }}
      onClose={() => setCategoryPickerVisible(false)}
    />

    <CustomCalendarModal
      visible={isCalendarVisible}
      onClose={closeCalendar}
      onDateSelect={handleDateSelect}
      selectedDate={selectedDateValue}
      title="选择日期"
    />

    <FarewellModal
      visible={showFarewellModal}
      item={item}
      farewellReflection={farewellReflection}
      setFarewellReflection={setFarewellReflection}
      farewellImages={farewellImages}
      setFarewellImages={setFarewellImages}
      onConfirmFarewell={handleConfirmFarewell}
      onFarewellAndIterate={handleFarewellAndIterate}
      onCancel={cancelFarewell}
      handleAddImage={handleAddImage}
    />
  </>
);

export default React.memo(AddItemScreenModals);

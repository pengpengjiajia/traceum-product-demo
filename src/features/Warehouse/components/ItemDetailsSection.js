import React from "react";
import { View } from "react-native";
import DisclosureRow from "@shared/components/ui/DisclosureRow";
import InlineCreateAction from "@shared/components/ui/InlineCreateAction";
import { useLanguage } from "@shared/i18n";
import styles, {
  COLORS,
  ENTITY_DETAIL_SPACING,
} from "../screens/AddItemScreen.styles";
import CustomFieldBlock from "./CustomFieldBlock";
import IterationLinksSection from "./IterationLinksSection";
import TemplateSwitcher from "./TemplateSwitcher";
import PropertyGrid from "./PropertyGrid";
import CoolingOffSection from "./CoolingOffSection";

export default function ItemDetailsSection({
  status,
  isBasicInfoExpanded,
  isBasicInfoEditing,
  toggleBasicInfo,
  detailTemplates,
  activeTemplateId,
  setActiveTemplateId,
  basicProperties,
  setBasicProperties,
  customFields,
  setCustomFields,
  fieldTemplates,
  setFieldTemplates,
  setDetailTemplates,
  getDetailTemplates,
  insertDetailTemplate,
  deleteDetailTemplate,
  insertFieldTemplate,
  getFieldTemplates,
  onTemplateStructureChange,
  onPropertyStructureChange,
  onPropertyValueChange,
  openCalendar,
  openPicker,
  handleUpdateField,
  handleDeleteField,
  handleDeleteTag,
  handleOpenAddBlock,
  isCoolingOffEnabled,
  setIsCoolingOffEnabled,
  coolingOffDate,
  setCoolingOffDate,
  handleSetCoolingOff,
  iterationLinks,
  navigation,
  route,
}) {
  const { t } = useLanguage();

  return (
    <View
      style={{
        paddingHorizontal: ENTITY_DETAIL_SPACING.sectionX,
        paddingBottom: 8,
        paddingTop: 2,
      }}
    >
      <DisclosureRow
        onPress={toggleBasicInfo}
        title={t("warehouse.detail.detailInfo", "详细信息")}
        expanded={isBasicInfoExpanded}
        chevronColor="#666"
        pressScaleTo={1}
        style={{
          marginBottom: isBasicInfoExpanded ? ENTITY_DETAIL_SPACING.detailExpandedGap : 0,
        }}
        titleStyle={[styles.sectionHeading, { marginBottom: 0 }]}
      />

      {isBasicInfoExpanded && (
        <View>
          {status !== "待购买" && isBasicInfoEditing && (
            <TemplateSwitcher
              detailTemplates={detailTemplates}
              activeTemplateId={activeTemplateId}
              setActiveTemplateId={setActiveTemplateId}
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
              onTemplateStructureChange={onTemplateStructureChange}
            />
          )}

          {status !== "待购买" && (
            <PropertyGrid
              basicProperties={basicProperties}
              setBasicProperties={setBasicProperties}
              isBasicInfoEditing={isBasicInfoEditing}
              onOpenCalendar={openCalendar}
              openPicker={openPicker}
              onStructureChange={onPropertyStructureChange}
              onValueChange={onPropertyValueChange}
            />
          )}

          <View style={{ marginTop: status !== "待购买" ? 5 : 0 }}>
            {customFields.map((field, fieldIndex) => {
              const matchedTemplate = fieldTemplates.find((template) => template.title === field.title);
              return (
                <CustomFieldBlock
                  key={field.id}
                  field={field}
                  fieldIndex={fieldIndex}
                  presetTags={matchedTemplate?.presetTags || []}
                  isEditing={isBasicInfoEditing}
                  onUpdate={(updated) => handleUpdateField(fieldIndex, updated)}
                  onDelete={() => handleDeleteField(fieldIndex)}
                  onDeleteTag={(deletedTag) =>
                    handleDeleteTag(fieldIndex, deletedTag, fieldTemplates)
                  }
                />
              );
            })}

            {isBasicInfoEditing && (
              <InlineCreateAction
                onPress={handleOpenAddBlock}
                label={t("warehouse.detail.addCustomBlock", "添加自定义区块")}
                icon="add-circle-outline"
                color={COLORS.primary}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 12,
                  justifyContent: "center",
                  marginTop: 10,
                  borderTopWidth: 1,
                  borderTopColor: "#F5F5F5",
                  opacity: 0.9,
                }}
                textStyle={{ fontSize: 15 }}
                iconSize={18}
              />
            )}
          </View>

          {status === "待购买" && (
            <CoolingOffSection
              isCoolingOffEnabled={isCoolingOffEnabled}
              setIsCoolingOffEnabled={setIsCoolingOffEnabled}
              coolingOffDate={coolingOffDate}
              setCoolingOffDate={setCoolingOffDate}
              handleSetCoolingOff={handleSetCoolingOff}
            />
          )}

          <IterationLinksSection
            iterationLinks={iterationLinks}
            navigation={navigation}
            route={route}
          />
        </View>
      )}
    </View>
  );
}

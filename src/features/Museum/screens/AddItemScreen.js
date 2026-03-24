import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useRef,
} from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Alert,
  StyleSheet,
  LayoutAnimation,
  Platform,
  UIManager,
  Pressable,
} from "react-native";
import { Image } from 'expo-image';
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import {
  getCategoriesWithItems,
  getItemLogs,
  getFieldTemplates,
  insertFieldTemplate,
  updateFieldTemplate,
  getDetailTemplates,
  insertDetailTemplate,
  deleteDetailTemplate,
  getItemHabitDetails,
} from "@shared/database";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import OptionPickerModal from "@shared/components/ui/OptionPickerModal";
import styles, { COLORS, STATUS_OPTIONS_WISHLIST, STATUS_OPTIONS_STANDARD } from "./AddItemScreen.styles";
import ImageCropModal from "../components/ImageCropModal";
import CustomFieldBlock from "../components/CustomFieldBlock";
import StatusSection from "../components/StatusSection";
import IterationLinksSection from "../components/IterationLinksSection";
import HabitLogsSection from "../components/HabitLogsSection";
import NotesList from "../components/NotesList";
import FarewellModal from "../components/FarewellModal";
import CategoryPickerModal from "../components/CategoryPickerModal";
import TemplateSwitcher from "../components/TemplateSwitcher";
import PropertyGrid from "../components/PropertyGrid";
import CoolingOffSection from "../components/CoolingOffSection";
import GlassCard from "@shared/components/ui/GlassCard";
import EditModeButton from "@shared/components/ui/EditModeButton";
import { useItemLifecycle } from "../hooks/useItemLifecycle";
import { useItemNotes } from "../hooks/useItemNotes";
import Bounceable from '@shared/components/ui/Bounceable';

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}


export default function AddItemScreen({ route, navigation }) {
  const { onSave, onDelete, item, categoryTitle, categoryId } = route.params || {};
  const initialStatus = item?.status;

  const [isBasicInfoExpanded, setIsBasicInfoExpanded] = useState(!item);
  const [isBasicInfoEditing, setIsBasicInfoEditing] = useState(false);

  // --- 选项选择器 Modal 状态 ---
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerConfig, setPickerConfig] = useState({
    title: '', subtitle: '', options: [], showInput: false,
    inputPlaceholder: '', inputSubmitLabel: '确认', onInputSubmit: null,
  });
  const [pickerInputValue, setPickerInputValue] = useState('');

  const [name, setName] = useState(item?.title || "");
  const [subtitle, setSubtitle] = useState(item?.subtitle || "");
  const [image, setImage] = useState(item?.image || null);

  // basicProperties 统一管理所有数据项（包括日期和价格）
  const [basicProperties, setBasicProperties] = useState(() => {
    if (item?.basicProperties && item.basicProperties.length > 0) {
      let props = item.basicProperties.map((p) => ({
        ...p,
        type: p.type || "text",
      }));
      const hasDateProp = props.some((p) => p.type === "date");
      if (!hasDateProp && item.date) {
        props = [{ id: "prop_date_compat", label: "开始使用", value: item.date, type: "date" }, ...props];
      }
      const hasPriceProp = props.some((p) => p.type === "price");
      if (!hasPriceProp && item.price) {
        const dateIdx = props.findIndex((p) => p.type === "date");
        const insertIdx = dateIdx >= 0 ? dateIdx + 1 : 0;
        props.splice(insertIdx, 0, { id: "prop_price_compat", label: "价格", value: String(item.price), type: "price" });
      }
      return props;
    }
    return [
      { id: "prop_date_default", label: "开始使用", value: item?.date || "", type: "date" },
    ];
  });

  const [status, setStatus] = useState(item?.status || null);
  const [categories, setCategories] = useState([]);
  const [isCategoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(item?.category_id || categoryId || null);

  useEffect(() => {
    getCategoriesWithItems().then((cats) => setCategories(cats));
  }, []);

  const [biography, setBiography] = useState(item?.biography || []);
  const [autoLogs, setAutoLogs] = useState([]);
  const [habitDetails, setHabitDetails] = useState([]);
  const [showActionLogs, setShowActionLogs] = useState(false);
  const [expandedHabit, setExpandedHabit] = useState(null);

  useEffect(() => {
    if (item?.id) {
      getItemLogs(item.id).then((logs) => setAutoLogs(logs || []));
      getItemHabitDetails(item.id).then((d) => setHabitDetails(d || []));
    }
  }, [item?.id]);

  const [customFields, setCustomFields] = useState(() => {
    if (item?.customFields && item.customFields.length > 0) return item.customFields;
    return [];
  });
  const [fieldTemplates, setFieldTemplates] = useState([]);
  const [detailTemplates, setDetailTemplates] = useState([]);
  const [activeTemplateName, setActiveTemplateName] = useState("当前模板");

  useEffect(() => {
    getFieldTemplates().then((tpls) => setFieldTemplates(tpls));
    getDetailTemplates().then((tpls) => setDetailTemplates(tpls));
  }, []);

  // 冷静期状态
  const [coolingOffDate, setCoolingOffDate] = useState(item?.cooling_off_date || null);
  const [isCoolingOffEnabled, setIsCoolingOffEnabled] = useState(!!item?.cooling_off_date);

  const handleSetCoolingOff = (days) => {
    if (days === 0) { setCoolingOffDate(null); return; }
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + days);
    setCoolingOffDate(targetDate.toISOString().split("T")[0]);
  };

  // 图片相关
  const [isCropModalVisible, setIsCropModalVisible] = useState(false);
  const [tempImageUri, setTempImageUri] = useState(null);

  // 日历 Modal
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [editingDatePropIndex, setEditingDatePropIndex] = useState(null);

  // Refs：用于在稳定的 saveData 回调中访问最新表单数据
  const nameRef = useRef(name);
  const subtitleRef = useRef(subtitle);
  const subtitleInputRef = useRef(null); // DOM ref for focus()
  const statusRef = useRef(status);
  const biographyRef = useRef(biography);
  const imageRef = useRef(image);
  const customFieldsRef = useRef(customFields);
  const basicPropertiesRef = useRef(basicProperties);
  const selectedCategoryRef = useRef(selectedCategory);
  const onSaveRef = useRef(onSave);

  useEffect(() => {
    nameRef.current = name;
    subtitleRef.current = subtitle;
    statusRef.current = status;
    biographyRef.current = biography;
    selectedCategoryRef.current = selectedCategory;
    imageRef.current = image;
    customFieldsRef.current = customFields;
    basicPropertiesRef.current = basicProperties;
    onSaveRef.current = onSave;
  });

  const saveData = useCallback(() => {
    const currentName = nameRef.current?.trim();
    if (!currentName) return;
    const newItem = {
      id: item?.id,
      title: currentName,
      subtitle: subtitleRef.current,
      image: imageRef.current,
      date: basicPropertiesRef.current.find((p) => p.type === "date")?.value || "",
      price: basicPropertiesRef.current.find((p) => p.type === "price")?.value || "",
      status: statusRef.current,
      biography: biographyRef.current,
      customFields: customFieldsRef.current,
      basicProperties: basicPropertiesRef.current,
      purchaseReason: "",
      expectedValue: "",
      purchaseTags: [],
      expectedTags: [],
      cooling_off_date: isCoolingOffEnabled ? coolingOffDate : null,
      categoryId: selectedCategoryRef.current,
    };
    if (onSaveRef.current) onSaveRef.current(newItem);
  }, [item, isCoolingOffEnabled, coolingOffDate]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", () => {
      saveData();
    });
    return unsubscribe;
  }, [navigation, saveData]);

  const handleSubmit = async () => {
    if (!nameRef.current) { Alert.alert("提示", "请至少填写实体名称"); return; }
    saveData();
    navigation.goBack();
  };

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const handleAddImage = (onPicked) => {
    const handleResult = (uri) => {
      if (onPicked) { onPicked(uri); }
      else { setTempImageUri(uri); setIsCropModalVisible(true); }
    };
    Alert.alert("上传照片", "请选择方式", [
      {
        text: "拍摄", onPress: async () => {
          const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
          if (permissionResult.granted === false) { Alert.alert("需要权限", "请允许访问相机以拍摄照片"); return; }
          let result = await ImagePicker.launchCameraAsync({ allowsEditing: false, quality: 0.8 });
          if (!result.canceled) handleResult(result.assets[0].uri);
        },
      },
      {
        text: "从相册选择", onPress: async () => {
          let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: false, quality: 0.8,
          });
          if (!result.canceled) handleResult(result.assets[0].uri);
        },
      },
      { text: "取消", style: "cancel" },
    ]);
  };

  const toggleBasicInfo = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsBasicInfoExpanded(!isBasicInfoExpanded);
  };

  // ── 生命周期 Hook ──
  const {
    showFarewellModal,
    farewellReflection, setFarewellReflection,
    farewellImages, setFarewellImages,
    handleStatusChange,
    handleConfirmFarewell,
    handleFarewellAndIterate,
    handleDelete,
    cancelFarewell,
  } = useItemLifecycle({
    item, status, setStatus,
    basicPropertiesRef, setBasicProperties,
    saveData, navigation, route, onDelete, setAutoLogs,
  });

  // ── 笔记 Hook ──
  const {
    iterationLinks,
    combinedNotes,
    goToAddBio,
    goToEditBio,
  } = useItemNotes({
    item, biography, setBiography,
    autoLogs, setAutoLogs, navigation,
  });

  // ── Render Helpers ──
  const renderStatusSection = () => (
    <StatusSection
      status={status}
      initialStatus={initialStatus}
      isBasicInfoEditing={isBasicInfoEditing}
      handleDelete={handleDelete}
      handleStatusChange={handleStatusChange}
      basicProperties={basicProperties}
      setBasicProperties={setBasicProperties}
      setCategoryPickerVisible={setCategoryPickerVisible}
      setStatus={setStatus}
    />
  );

  const renderDetailsSection = () => (
    <View style={{ paddingHorizontal: 12, paddingBottom: 6, paddingTop: 0 }}>
      <View style={{
        flexDirection: "row", justifyContent: "space-between",
        alignItems: "center", marginBottom: isBasicInfoExpanded ? 15 : 0,
      }}>
        <Bounceable onPress={toggleBasicInfo} contentStyle={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
          <Text style={[styles.sectionHeading, { marginBottom: 0 }]}>详细信息</Text>
        </Bounceable>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Bounceable onPress={toggleBasicInfo} style={{ padding: 4 }}>
            <Ionicons name={isBasicInfoExpanded ? "chevron-up" : "chevron-down"} size={18} color="#666" />
          </Bounceable>
        </View>
      </View>

      {isBasicInfoExpanded && (
        <View>
          {/* 模板选择器 */}
          {status !== "待购买" && isBasicInfoEditing && (
            <TemplateSwitcher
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
            />
          )}

          {/* 属性网格 */}
          {status !== "待购买" && (
            <PropertyGrid
              basicProperties={basicProperties}
              setBasicProperties={setBasicProperties}
              isBasicInfoEditing={isBasicInfoEditing}
              setIsCalendarVisible={setIsCalendarVisible}
              setEditingDatePropIndex={setEditingDatePropIndex}
              setPickerConfig={setPickerConfig}
              setPickerInputValue={setPickerInputValue}
              setPickerVisible={setPickerVisible}
            />
          )}

          {/* 自定义字段区块 */}
          <View style={{ marginTop: status !== "待购买" ? 5 : 0 }}>
            {customFields.map((field, fieldIndex) => {
              const matchedTemplate = fieldTemplates.find((t) => t.title === field.title);
              return (
                <CustomFieldBlock
                  key={field.id}
                  field={field}
                  fieldIndex={fieldIndex}
                  presetTags={matchedTemplate?.presetTags || []}
                  isEditing={isBasicInfoEditing}
                  onUpdate={(updated) => {
                    setCustomFields((prev) => {
                      const arr = [...prev];
                      arr[fieldIndex] = updated;
                      return arr;
                    });
                  }}
                  onDelete={() => setCustomFields((prev) => prev.filter((_, i) => i !== fieldIndex))}
                  onDeleteTag={(deletedTag) => {
                    setCustomFields((prev) => {
                      const arr = [...prev];
                      arr[fieldIndex] = { ...field, tags: field.tags.filter((t) => t !== deletedTag) };
                      return arr;
                    });
                    if (matchedTemplate && matchedTemplate.presetTags.includes(deletedTag)) {
                      const newPresetTags = matchedTemplate.presetTags.filter((t) => t !== deletedTag);
                      updateFieldTemplate(matchedTemplate.id, matchedTemplate.title, newPresetTags).then(() => {
                        getFieldTemplates().then((tpls) => setFieldTemplates(tpls));
                      });
                    }
                  }}
                />
              );
            })}

            {/* 添加自定义区块按钮 */}
            {isBasicInfoEditing && (
              <Bounceable
                style={{
                  flexDirection: "row", alignItems: "center",
                  paddingVertical: 12, justifyContent: "center",
                  marginTop: 10, borderTopWidth: 1, borderTopColor: "#F5F5F5",
                }}
                onPress={() => {
                  const commonBlocks = ["购买动机", "阅读动机", "核心收获", "搭配场景"];
                  setPickerInputValue('');
                  setPickerConfig({
                    title: '添加区块', subtitle: '选择一个模板或新建',
                    showInput: false,
                    options: [
                      ...commonBlocks.map(blockTitle => ({
                        label: blockTitle,
                        onPress: () => {
                          setCustomFields(prev => [...prev, { id: 'field_' + Date.now(), title: blockTitle, content: '', tags: [] }]);
                          setPickerVisible(false);
                        },
                      })),
                      {
                        icon: '✨', label: '新建自定义区块',
                        onPress: () => {
                          setPickerConfig(prev => ({
                            ...prev,
                            title: '新建区块', subtitle: '请输入区块标题',
                            showInput: true, options: [],
                            inputPlaceholder: '输入区块标题', inputSubmitLabel: '创建',
                            onInputSubmit: (title) => {
                              setCustomFields(prev => [...prev, { id: 'field_' + Date.now(), title, content: '', tags: [] }]);
                              insertFieldTemplate(title, []).then(() => {
                                getFieldTemplates().then(tpls => setFieldTemplates(tpls));
                              });
                              setPickerVisible(false);
                            },
                          }));
                          setPickerInputValue('');
                        },
                      },
                    ],
                  });
                  setPickerVisible(true);
                }}
              >
                <Ionicons name="add" size={18} color={COLORS.primary} />
                <Text style={{ fontSize: 14, color: COLORS.primary, marginLeft: 4 }}>添加自定义区块</Text>
              </Bounceable>
            )}
          </View>

          {/* 冷静期（仅「待购买」状态） */}
          {status === "待购买" && (
            <CoolingOffSection
              isCoolingOffEnabled={isCoolingOffEnabled}
              setIsCoolingOffEnabled={setIsCoolingOffEnabled}
              coolingOffDate={coolingOffDate}
              setCoolingOffDate={setCoolingOffDate}
              handleSetCoolingOff={handleSetCoolingOff}
            />
          )}
        </View>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#F4F5F9" }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
          {/* 内联 Header */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16, paddingVertical: 10,
            overflow: 'visible',
          }}>
            <Bounceable onPress={() => navigation.goBack()} style={{ padding: 8 }}>
              <Ionicons name="arrow-back" size={24} color="#1C1C1E" />
            </Bounceable>
            <Text style={{ fontSize: 17, fontWeight: '600', color: '#1C1C1E' }}>编辑实体</Text>
            <EditModeButton
                isActive={isBasicInfoEditing}
                onToggle={() => setIsBasicInfoEditing(!isBasicInfoEditing)}
            />
          </View>

          {/* Main Card — 毛玻璃悬浮岛 */}
          <GlassCard style={{
            borderRadius: 24,
            marginHorizontal: 16,
            marginBottom: 20,
          }}>
            <View style={{ paddingTop: 20, paddingBottom: 36 }}>
            {/* 1. 实体名称与副标题 */}
            <View style={{ alignItems: "center", paddingHorizontal: 20, marginBottom: 16 }}>
              <TextInput
                style={{
                  fontSize: 32, fontFamily: "NotoSerifSC_700Bold",
                  color: "#1C1C1E", textAlign: "center",
                  marginBottom: 4, paddingHorizontal: 20,
                  width: "100%", padding: 0,
                }}
                placeholder="输入实体名称"
                placeholderTextColor={COLORS.secondaryText}
                value={name}
                onChangeText={(text) => { nameRef.current = text; setName(text); }}
                returnKeyType="done"
              />
              {/* 副标题 — 聚光灯胶囊 */}
              <View style={{ alignItems: 'center', marginTop: 4 }}>
                {/* 第2层·弥散 */}
                <View style={{
                  borderRadius: 999, borderCurve: 'continuous',
                  shadowColor: '#1C1C1E', shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.018, shadowRadius: 6, elevation: 1,
                }}>
                {/* 第1层·本影 + 内容 — 去掉 overflow:hidden 让 TextInput 可直接接收触摸 */}
                <View style={{
                  borderRadius: 999, borderCurve: 'continuous',
                  shadowColor: '#1C1C1E', shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
                  backgroundColor: 'rgba(255,255,255,0.82)',
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: 'rgba(150,150,150,0.16)',
                  flexDirection: 'row', alignItems: 'center',
                }}>
                  <TextInput
                    ref={subtitleInputRef}
                    style={{
                      fontSize: 12, color: '#3C3C43',
                      fontFamily: 'NotoSerifSC_700Bold', textAlign: 'center',
                      paddingVertical: 7, paddingHorizontal: 18,
                      minWidth: 100,
                    }}
                    placeholder="一句短语描述..."
                    placeholderTextColor="#C7C7CC"
                    value={subtitle}
                    onChangeText={setSubtitle}
                    selectionColor="#FF6B6B"
                  />
                </View>
                </View>
              </View>
            </View>

            {/* 2. 图片 */}
            <View style={{ marginHorizontal: 35, marginBottom: 32 }}>
              <Bounceable
                style={{
                  width: "100%", aspectRatio: 1, borderRadius: 24,
                  backgroundColor: image ? undefined : 'rgba(0,0,0,0.02)', overflow: "hidden",
                  justifyContent: "center", alignItems: "center",
                  ...(image ? {} : {
                    borderWidth: 1.5,
                    borderColor: 'rgba(0,0,0,0.07)',
                    borderStyle: 'dashed',
                  }),
                }}
                onPress={() => handleAddImage()}
              >
                {image ? (
                  <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : (
                  <View style={{ alignItems: "center" }}>
                    <Text style={{ fontSize: 32, color: COLORS.secondaryText, marginBottom: 8 }}>+</Text>
                    <Text style={{ fontSize: 14, color: COLORS.secondaryText }}>上传照片</Text>
                  </View>
                )}
              </Bounceable>
            </View>

            {/* 3. 实体状态 */}
            {status !== null ? renderStatusSection() : (
              isBasicInfoEditing && (
                <View style={{ paddingHorizontal: 12, marginBottom: 6 }}>
                  <Bounceable
                    onPress={() => setStatus('正在使用')}
                    style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}
                  >
                    <Ionicons name="add-circle-outline" size={18} color="#8E8E93" />
                    <Text style={{ fontSize: 14, color: '#8E8E93', marginLeft: 6, fontWeight: '500' }}>添加实体状态</Text>
                  </Bounceable>
                </View>
              )
            )}

            {/* 迭代关联卡片 */}
            <IterationLinksSection
              iterationLinks={iterationLinks}
              navigation={navigation}
              route={route}
            />

            {/* 4. 详细信息 */}
            {renderDetailsSection()}

            {/* 5. 实体小记 */}
            {status !== "待购买" && (
              <View style={{ paddingHorizontal: 12, paddingTop: 6, paddingBottom: 20 }}>
                <View style={{
                  flexDirection: "row", justifyContent: "space-between",
                  alignItems: "center", marginBottom: 15,
                }}>
                  <Text style={[styles.sectionHeading, { marginBottom: 0 }]}>实体小记</Text>
                  <Bounceable onPress={goToAddBio}>
                    <Ionicons name="add-circle-outline" size={24} color={COLORS.accent} />
                  </Bounceable>
                </View>

                <HabitLogsSection
                  habitDetails={habitDetails}
                  showActionLogs={showActionLogs}
                  setShowActionLogs={setShowActionLogs}
                  expandedHabit={expandedHabit}
                  setExpandedHabit={setExpandedHabit}
                />

                <NotesList
                  combinedNotes={combinedNotes}
                  onEditNote={goToEditBio}
                />
              </View>
            )}

            {/* 6. 删除按钮 — 仅编辑模式可见 */}
            {item && isBasicInfoEditing && (
              <Bounceable style={styles.deleteButton} onPress={handleDelete}>
                <Text style={styles.deleteButtonText}>删除实体</Text>
              </Bounceable>
            )}
          </View>
          </GlassCard>
        </ScrollView>

        {/* 可复用选项选择器 */}
        <OptionPickerModal
          visible={pickerVisible}
          title={pickerConfig.title}
          subtitle={pickerConfig.subtitle}
          options={pickerConfig.options}
          onClose={() => setPickerVisible(false)}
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
          onClose={() => setIsCropModalVisible(false)}
          onConfirm={async (croppedUri) => {
            try {
              const timestamp = Date.now();
              const originalFilename = croppedUri.split("/").pop();
              const extension = originalFilename.split(".").pop() || "jpg";
              const uniqueFilename = `item_${timestamp}.${extension}`;
              const permanentPath = FileSystem.documentDirectory + uniqueFilename;
              await FileSystem.copyAsync({ from: croppedUri, to: permanentPath });
              const fileInfo = await FileSystem.getInfoAsync(permanentPath);
              if (fileInfo.exists) { setImage(permanentPath); }
              else { throw new Error("文件复制后不存在"); }
            } catch (e) {
              console.error("Save image failed", e);
              Alert.alert("保存失败", "图片保存失败，请重新选择图片");
            }
            setIsCropModalVisible(false);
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
          onClose={() => { setIsCalendarVisible(false); setEditingDatePropIndex(null); }}
          onDateSelect={(selectedDate) => {
            if (editingDatePropIndex !== null) {
              setBasicProperties((prev) => {
                const arr = [...prev];
                arr[editingDatePropIndex] = { ...arr[editingDatePropIndex], value: selectedDate };
                return arr;
              });
            }
            setIsCalendarVisible(false);
            setEditingDatePropIndex(null);
          }}
          selectedDate={editingDatePropIndex !== null ? basicProperties[editingDatePropIndex]?.value || "" : ""}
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
      </SafeAreaView>
    </View>
  );
}

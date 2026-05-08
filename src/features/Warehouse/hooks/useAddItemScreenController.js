import { useState, useEffect, useCallback, useRef } from "react";
import { Alert, LayoutAnimation } from "react-native";
import * as ImagePicker from "expo-image-picker";

import {
  getCategoriesWithItems,
  getItem,
  getItemHabitDetails,
  getItemLogs,
  updateItem as updateItemDB,
} from "@shared/database";
import { formatLocalDate } from "@shared/utils/date";
import { persistImageUri } from "@shared/utils/persistImageUris";
import { useLanguage } from "@shared/i18n/LanguageContext";

import StatusSection from "../components/StatusSection";
import { useItemTemplate } from "./useItemTemplate";
import { useItemModalPicker } from "./useItemModalPicker";
import { useItemLifecycle } from "./useItemLifecycle";
import { useItemNotes } from "./useItemNotes";
import { CUSTOM_DETAIL_MODE } from "../constants/detailTemplate";

const DATE_LABEL = "日期";
const PRICE_LABEL = "价格";
const HISTORICAL_DATE_LABEL = "历史日期";
const HISTORICAL_PRICE_LABEL = "历史价格";
const LEGACY_DATE_LABELS = new Set(["开始日期", "开始使用"]);
const LIFECYCLE_INFO_LABELS = new Set(["开始落灰", "告别日期"]);

const normalizeBasicPropertyLabel = (property) => {
  const label = typeof property?.label === "string" ? property.label.trim() : property?.label;
  if (property?.type === "date" && LEGACY_DATE_LABELS.has(label)) {
    return DATE_LABEL;
  }
  return label;
};

const isLifecycleBasicProperty = (property) =>
  LIFECYCLE_INFO_LABELS.has(
    normalizeBasicPropertyLabel(property),
  );

const isCoreDateProperty = (property) =>
  property?.type === "date" && !isLifecycleBasicProperty(property);

const getHistoricalTextLabel = (label, type) => {
  if (type === "date" && (label === DATE_LABEL || LEGACY_DATE_LABELS.has(label))) {
    return HISTORICAL_DATE_LABEL;
  }
  if (type === "price" && label === PRICE_LABEL) {
    return HISTORICAL_PRICE_LABEL;
  }
  return label;
};

const genPropertyId = (index) =>
  `prop_${Date.now().toString(36)}_${index}_${Math.random().toString(36).substring(2, 6)}`;

const normalizePropertyId = (id) => {
  if (id === null || id === undefined || id === "") return null;
  return String(id);
};

const normalizeBasicProperties = (properties = []) => {
  let hasCoreDate = false;
  let hasPrice = false;
  const usedIds = new Set();

  return properties
    .map((property, index) => {
      const type = property.type || "text";
      const label = normalizeBasicPropertyLabel({ ...property, type });
      if (!label) return null;
      const rawId = normalizePropertyId(property.id);
      const id = rawId && !usedIds.has(rawId) ? rawId : genPropertyId(index);
      usedIds.add(id);

      if (type === "date" && !LIFECYCLE_INFO_LABELS.has(label)) {
        if (!hasCoreDate) {
          hasCoreDate = true;
          return { ...property, id, type: "date", label: DATE_LABEL };
        }
        return { ...property, id, type: "text", label: getHistoricalTextLabel(label, type) };
      }

      if (type === "price") {
        if (!hasPrice) {
          hasPrice = true;
          return { ...property, id, type: "price", label: PRICE_LABEL };
        }
        return { ...property, id, type: "text", label: getHistoricalTextLabel(label, type) };
      }

      return { ...property, id, type, label };
    })
    .filter(Boolean);
};

const getCoreDateValue = (properties = []) =>
  properties.find(isCoreDateProperty)?.value ?? "";

const getPriceValue = (properties = []) =>
  properties.find((property) => property?.type === "price")?.value ?? "";

const hasStoredValue = (value) =>
  value !== null && value !== undefined && String(value).length > 0;

const safeParseJsonArray = (value) => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_error) {
    return [];
  }
};

const getHydratedBasicProperties = (item) => {
  if (Array.isArray(item?.basicProperties) && item.basicProperties.length > 0) {
    return item.basicProperties;
  }
  return safeParseJsonArray(item?.basic_properties);
};

const buildBasicProperties = (item) => {
  const sourceProperties = getHydratedBasicProperties(item);
  if (sourceProperties.length > 0) {
    const props = normalizeBasicProperties(sourceProperties);
    const nextProps = [...props];

    const hasDateProp = nextProps.some(isCoreDateProperty);
    if (!hasDateProp && item.date) {
      nextProps.unshift({
        id: "prop_date_compat",
        label: DATE_LABEL,
        value: item.date,
        type: "date",
      });
    }

    const hasPriceProp = nextProps.some((p) => p.type === "price");
    if (!hasPriceProp && hasStoredValue(item.price)) {
      const dateIdx = nextProps.findIndex(isCoreDateProperty);
      const insertIdx = dateIdx >= 0 ? dateIdx + 1 : 0;
      nextProps.splice(insertIdx, 0, {
        id: "prop_price_compat",
        label: PRICE_LABEL,
        value: String(item.price),
        type: "price",
      });
    }

    return nextProps;
  }

  const fallbackProps = [
    {
      id: "prop_date_default",
      label: DATE_LABEL,
      value: item?.date || "",
      type: "date",
    },
  ];
  if (hasStoredValue(item?.price)) {
    fallbackProps.push({
      id: "prop_price_compat",
      label: PRICE_LABEL,
      value: String(item.price),
      type: "price",
    });
  }
  return fallbackProps;
};

const getInitialImage = (item) =>
  item?.image ?? item?.image_uri ?? item?.imageUri ?? null;

const hasFullDetailPayload = (item) => {
  if (!item?.id) return true;
  return (
    (Array.isArray(item.basicProperties) && item.basicProperties.length > 0) ||
    typeof item.basic_properties === "string" ||
    (Array.isArray(item.customFields) && item.customFields.length > 0) ||
    typeof item.custom_fields === "string" ||
    Object.prototype.hasOwnProperty.call(item, "detailTemplateId") ||
    Object.prototype.hasOwnProperty.call(item, "detail_template_id")
  );
};

export default function useAddItemScreenController({
  item,
  categoryId,
  isStack,
  initialStatus,
  onSave,
  onDelete,
  navigation,
  route,
}) {
  const { t } = useLanguage();
  const [stackChildren, setStackChildren] = useState(item?.children || []);
  const [deletedChildIds, setDeletedChildIds] = useState([]);
  const stackChildrenRef = useRef(stackChildren);
  const deletedChildIdsRef = useRef(deletedChildIds);

  useEffect(() => {
    stackChildrenRef.current = stackChildren;
  }, [stackChildren]);

  useEffect(() => {
    deletedChildIdsRef.current = deletedChildIds;
  }, [deletedChildIds]);

  const handleUpdateChild = useCallback(async (updatedChild) => {
    if (updatedChild.status === "告别") {
      setStackChildren((prev) => prev.filter((c) => c.id !== updatedChild.id));
    } else {
      setStackChildren((prev) =>
        prev.map((c) => (c.id === updatedChild.id ? updatedChild : c)),
      );
    }

    try {
      await updateItemDB(updatedChild);
    } catch (e) {
      console.error("[AddItem] updateChild failed:", e);
    }
  }, []);

  const handleRemoveChild = useCallback((childId) => {
    setStackChildren((prev) => prev.filter((c) => c.id !== childId));
    setDeletedChildIds((prev) => [...prev, childId]);
  }, []);

  const [isBasicInfoExpanded, setIsBasicInfoExpanded] = useState(!item);
  const [isBasicInfoEditing, setIsBasicInfoEditing] = useState(false);
  const [name, setName] = useState(item?.title || "");
  const [subtitle, setSubtitle] = useState(item?.subtitle || "");
  const [image, setImageState] = useState(() => getInitialImage(item));
  const [basicProperties, setBasicPropertiesState] = useState(() => buildBasicProperties(item));
  const basicPropertiesRef = useRef(basicProperties);
  const [status, setStatus] = useState(item?.status || null);
  const [categories, setCategories] = useState([]);
  const [isCategoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(
    item?.category_id || categoryId || null,
  );
  const [biography, setBiographyState] = useState(item?.biography || []);
  const biographyRef = useRef(biography);
  const setBiographySynced = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(biographyRef.current) : nextValue;
    biographyRef.current = resolvedValue;
    setBiographyState(resolvedValue);
  }, []);
  const [autoLogs, setAutoLogs] = useState([]);
  const [habitDetails, setHabitDetails] = useState([]);
  const [showActionLogs, setShowActionLogs] = useState(false);
  const [expandedHabit, setExpandedHabit] = useState(null);
  const [coolingOffDate, setCoolingOffDate] = useState(item?.cooling_off_date || null);
  const [isCoolingOffEnabled, setIsCoolingOffEnabled] = useState(
    !!item?.cooling_off_date,
  );
  const coolingOffDateRef = useRef(coolingOffDate);
  const isCoolingOffEnabledRef = useRef(isCoolingOffEnabled);
  const saveDataRef = useRef(null);
  const autoSaveTimerRef = useRef(null);

  const scheduleAutoSave = useCallback((delay = 650) => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = setTimeout(() => {
      autoSaveTimerRef.current = null;
      void saveDataRef.current?.();
    }, delay);
  }, []);

  const scheduleImmediateAutoSave = useCallback(() => {
    scheduleAutoSave(0);
  }, [scheduleAutoSave]);

  const scheduleValueAutoSave = useCallback(() => {
    scheduleAutoSave(650);
  }, [scheduleAutoSave]);

  useEffect(() => () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  }, []);

  const setBasicPropertiesSynced = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(basicPropertiesRef.current) : nextValue;
    basicPropertiesRef.current = resolvedValue;
    setBasicPropertiesState(resolvedValue);
  }, []);

  const setCoolingOffDateSynced = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(coolingOffDateRef.current) : nextValue;
    coolingOffDateRef.current = resolvedValue;
    setCoolingOffDate(resolvedValue);
  }, []);

  const setIsCoolingOffEnabledSynced = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(isCoolingOffEnabledRef.current) : nextValue;
    isCoolingOffEnabledRef.current = resolvedValue;
    setIsCoolingOffEnabled(resolvedValue);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadCategories = async () => {
      try {
        const cats = await getCategoriesWithItems();
        if (!isCancelled) {
          setCategories(cats || []);
        }
      } catch (e) {
        console.error("[AddItem] loadCategories failed:", e);
        if (!isCancelled) {
          setCategories([]);
          Alert.alert(
            t("common.loadingFailed", "加载失败"),
            t("warehouse.detail.categoryLoadFailed", "分类数据暂时无法读取，请稍后再试。"),
          );
        }
      }
    };

    void loadCategories();

    return () => {
      isCancelled = true;
    };
  }, [t]);

  useEffect(() => {
    let isCancelled = false;

    const loadItemRelations = async () => {
      if (!item?.id) {
        if (!isCancelled) {
          setAutoLogs([]);
          setHabitDetails([]);
        }
        return;
      }

      try {
        const [logs, details] = await Promise.all([
          getItemLogs(item.id),
          getItemHabitDetails(item.id),
        ]);
        if (!isCancelled) {
          setAutoLogs(logs || []);
          setHabitDetails(details || []);
        }
      } catch (e) {
        console.error("[AddItem] loadItemRelations failed:", e);
        if (!isCancelled) {
          setAutoLogs([]);
          setHabitDetails([]);
          Alert.alert(
            t("common.loadingFailed", "加载失败"),
            t("warehouse.detail.relationLoadFailed", "实体关联记录暂时无法读取，请稍后再试。"),
          );
        }
      }
    };

    void loadItemRelations();

    return () => {
      isCancelled = true;
    };
  }, [item?.id, t]);

  const handleSetCoolingOff = useCallback((days) => {
    if (days === 0) {
      setCoolingOffDateSynced(null);
      return;
    }
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + days);
    setCoolingOffDateSynced(formatLocalDate(targetDate));
  }, [setCoolingOffDateSynced]);

  const {
    openPicker,
    isCalendarVisible,
    openCalendar,
    handleDateSelect,
    closeCalendar,
    selectedDateValue,
    isCropModalVisible,
    tempImageUri,
    openCropModal,
    closeCropModal,
  } = useItemModalPicker({
    basicProperties,
    setBasicProperties: setBasicPropertiesSynced,
    onBasicPropertiesValueChange: scheduleValueAutoSave,
  });

  const {
    customFields,
    setCustomFields,
    customFieldsRef,
    fieldTemplates,
    setFieldTemplates,
    detailTemplates,
    setDetailTemplates,
    activeTemplateId,
    setActiveTemplateId,
    activeTemplateIdRef,
    handleUpdateField,
    handleDeleteField,
    handleDeleteTag,
    handleOpenAddBlock,
    syncActiveTemplateInfoFields,
    flushTemplateStructureSync,
    getDetailTemplates,
    insertDetailTemplate,
    deleteDetailTemplate,
    insertFieldTemplate,
    getFieldTemplates,
  } = useItemTemplate({
    item,
    openPicker,
    onCustomFieldsChange: scheduleValueAutoSave,
  });

  const nameRef = useRef(name);
  const subtitleRef = useRef(subtitle);
  const subtitleInputRef = useRef(null);
  const statusRef = useRef(status);
  const imageRef = useRef(image);
  const selectedCategoryRef = useRef(selectedCategory);
  const onSaveRef = useRef(onSave);
  const savedItemIdRef = useRef(item?.id || null);
  const hydratedRouteItemIdRef = useRef(null);
  const routeItemHydrationPromiseRef = useRef(null);
  const routeItemHydrationFailedRef = useRef(false);

  const setStatusSynced = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(statusRef.current) : nextValue;
    statusRef.current = resolvedValue;
    setStatus(resolvedValue);
  }, []);

  const setSubtitleSynced = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(subtitleRef.current) : nextValue;
    subtitleRef.current = resolvedValue;
    setSubtitle(resolvedValue);
  }, []);

  const setImageSynced = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(imageRef.current) : nextValue;
    imageRef.current = resolvedValue;
    setImageState(resolvedValue);
  }, []);

  const setSelectedCategorySynced = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(selectedCategoryRef.current) : nextValue;
    selectedCategoryRef.current = resolvedValue;
    setSelectedCategory(resolvedValue);
  }, []);

  const handleSetImage = useCallback(
    (nextValue) => {
      setImageSynced(nextValue);
      if (saveDataRef.current) {
        void saveDataRef.current();
        return;
      }
      scheduleImmediateAutoSave();
    },
    [scheduleImmediateAutoSave, setImageSynced],
  );

  useEffect(() => {
    nameRef.current = name;
    subtitleRef.current = subtitle;
    statusRef.current = status;
    biographyRef.current = biography;
    selectedCategoryRef.current = selectedCategory;
    imageRef.current = image;
    basicPropertiesRef.current = basicProperties;
    coolingOffDateRef.current = coolingOffDate;
    isCoolingOffEnabledRef.current = isCoolingOffEnabled;
    onSaveRef.current = onSave;
    if (item?.id) {
      savedItemIdRef.current = item.id;
    }
  });

  const isSavingRef = useRef(false);
  const inFlightSaveRef = useRef(null);
  const saveQueuedRef = useRef(false);
  const pendingTemplateStructureRef = useRef(null);

  useEffect(() => {
    if (!item?.id || hasFullDetailPayload(item)) {
      routeItemHydrationFailedRef.current = false;
      return undefined;
    }
    if (hydratedRouteItemIdRef.current === item.id) return undefined;

    let isCancelled = false;
    hydratedRouteItemIdRef.current = item.id;
    routeItemHydrationFailedRef.current = false;

    const hydratePartialRouteItem = async () => {
      try {
        const fullItem = await getItem(item.id);
        if (isCancelled) return;
        if (!fullItem) {
          routeItemHydrationFailedRef.current = true;
          return;
        }

        const nextBasicProperties = buildBasicProperties(fullItem);
        const nextCustomFields = Array.isArray(fullItem.customFields)
          ? fullItem.customFields
          : [];
        const nextTemplateId = fullItem.detailTemplateId || CUSTOM_DETAIL_MODE;
        const nextImage = getInitialImage(fullItem);

        nameRef.current = fullItem.title || "";
        subtitleRef.current = fullItem.subtitle || "";
        statusRef.current = fullItem.status || null;
        biographyRef.current = fullItem.biography || [];
        selectedCategoryRef.current = fullItem.category_id || categoryId || null;
        imageRef.current = nextImage;
        savedItemIdRef.current = fullItem.id;
        coolingOffDateRef.current = fullItem.cooling_off_date || null;
        isCoolingOffEnabledRef.current = !!fullItem.cooling_off_date;

        setName(fullItem.title || "");
        setSubtitleSynced(fullItem.subtitle || "");
        setStatusSynced(fullItem.status || null);
        setBiographySynced(fullItem.biography || []);
        setSelectedCategorySynced(fullItem.category_id || categoryId || null);
        setImageSynced(nextImage);
        setCoolingOffDateSynced(fullItem.cooling_off_date || null);
        setIsCoolingOffEnabledSynced(!!fullItem.cooling_off_date);
        setBasicPropertiesSynced(nextBasicProperties);
        setCustomFields(nextCustomFields);
        setActiveTemplateId(nextTemplateId);
      } catch (error) {
        routeItemHydrationFailedRef.current = true;
        console.error("[AddItem] hydrate partial route item failed:", error);
      }
    };

    const hydrationPromise = hydratePartialRouteItem();
    routeItemHydrationPromiseRef.current = hydrationPromise;
    void hydrationPromise.finally(() => {
      if (routeItemHydrationPromiseRef.current === hydrationPromise) {
        routeItemHydrationPromiseRef.current = null;
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [
    categoryId,
    item,
    setActiveTemplateId,
    setBiographySynced,
    setBasicPropertiesSynced,
    setCoolingOffDateSynced,
    setCustomFields,
    setIsCoolingOffEnabledSynced,
    setImageSynced,
    setSelectedCategorySynced,
    setSubtitleSynced,
    setStatusSynced,
  ]);

  const saveData = useCallback(async () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }

    if (routeItemHydrationPromiseRef.current) {
      await routeItemHydrationPromiseRef.current;
    }

    if (routeItemHydrationFailedRef.current) {
      return savedItemIdRef.current || item?.id || null;
    }

    if (isSavingRef.current) {
      saveQueuedRef.current = true;
      return inFlightSaveRef.current || savedItemIdRef.current || null;
    }
    isSavingRef.current = true;

    const savePromise = (async () => {
      try {
        let latestSavedId = null;

        do {
          saveQueuedRef.current = false;

          const currentName = nameRef.current?.trim();
          if (!currentName) return latestSavedId;

          const newItem = {
            id: savedItemIdRef.current || item?.id,
            title: currentName,
            subtitle: subtitleRef.current,
            image: imageRef.current,
            date: getCoreDateValue(basicPropertiesRef.current),
            price: getPriceValue(basicPropertiesRef.current),
            status: statusRef.current,
            biography: biographyRef.current,
            customFields: customFieldsRef.current,
            basicProperties: basicPropertiesRef.current,
            detailTemplateId:
              activeTemplateIdRef.current === CUSTOM_DETAIL_MODE
                ? null
                : activeTemplateIdRef.current,
            purchaseReason: "",
            expectedValue: "",
            purchaseTags: [],
            expectedTags: [],
            cooling_off_date: isCoolingOffEnabledRef.current ? coolingOffDateRef.current : null,
            categoryId: selectedCategoryRef.current,
            ...(isStack
              ? {
                  isStack: true,
                  children: stackChildrenRef.current,
                  _deletedChildIds: deletedChildIdsRef.current,
                }
              : {}),
          };

          if (pendingTemplateStructureRef.current) {
            const pendingTemplateStructure = pendingTemplateStructureRef.current;
            await syncActiveTemplateInfoFields(pendingTemplateStructure);
            if (pendingTemplateStructureRef.current === pendingTemplateStructure) {
              pendingTemplateStructureRef.current = null;
            }
          }
          await flushTemplateStructureSync();

          if (onSaveRef.current) {
            const returnedId = await onSaveRef.current(newItem);
            if (returnedId) newItem.id = returnedId;
            if (!returnedId && newItem.id) {
              await updateItemDB(newItem);
            }
          } else if (newItem.id) {
            await updateItemDB(newItem);
          }

          if (newItem.id) {
            savedItemIdRef.current = newItem.id;
          }

          latestSavedId = newItem.id;
        } while (saveQueuedRef.current);

        return latestSavedId;
      } catch (e) {
        console.error("[AddItem] saveData failed:", e);
        return null;
      } finally {
        isSavingRef.current = false;
        inFlightSaveRef.current = null;
      }
    })();

    inFlightSaveRef.current = savePromise;
    return savePromise;
  }, [flushTemplateStructureSync, isStack, item?.id, syncActiveTemplateInfoFields]);

  useEffect(() => {
    saveDataRef.current = saveData;
  }, [saveData]);

  const handlePropertyStructureChange = useCallback(
    (nextBasicProperties) => {
      pendingTemplateStructureRef.current = nextBasicProperties;
      void syncActiveTemplateInfoFields(nextBasicProperties).finally(() => {
        if (pendingTemplateStructureRef.current === nextBasicProperties) {
          pendingTemplateStructureRef.current = null;
        }
      });
      scheduleImmediateAutoSave();
    },
    [scheduleImmediateAutoSave, syncActiveTemplateInfoFields],
  );

  const handleToggleBasicInfoEditing = useCallback(async () => {
    if (!isBasicInfoEditing) {
      setIsBasicInfoEditing(true);
      return;
    }

    const savedId = await saveData();
    if (savedId) {
      setIsBasicInfoEditing(false);
    }
  }, [isBasicInfoEditing, saveData]);

  const handleGoBack = useCallback(async () => {
    await saveData();
    navigation.goBack();
  }, [navigation, saveData]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", () => {
      void saveData();
    });
    return unsubscribe;
  }, [navigation, saveData]);

  const handleAddImage = useCallback(
    (onPicked) => {
      const handleResult = async (uri) => {
        try {
          if (onPicked) {
            const persistedUri = await persistImageUri(uri, "farewell");
            onPicked(persistedUri);
            return;
          }

          openCropModal(uri);
        } catch (error) {
          console.error("[AddItem] persist picked image failed:", error);
          Alert.alert(
            t("warehouse.detail.saveFailedTitle", "保存失败"),
            t("warehouse.detail.imageSaveFailed", "图片暂时没有保存到应用内部，请稍后再试。"),
          );
        }
      };

      Alert.alert(t("warehouse.detail.uploadPhoto", "上传照片"), t("warehouse.detail.choosePhotoSource", "请选择方式"), [
        {
          text: t("warehouse.detail.takePhoto", "拍摄"),
          onPress: async () => {
            const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
            if (permissionResult.granted === false) {
              Alert.alert(
                t("warehouse.detail.permissionRequired", "需要权限"),
                t("warehouse.detail.cameraPermissionMessage", "请允许访问相机以拍摄照片"),
              );
              return;
            }
            const result = await ImagePicker.launchCameraAsync({
              allowsEditing: false,
              quality: 0.8,
            });
            const pickedUri = result.assets?.[0]?.uri;
            if (!result.canceled && pickedUri) {
              void handleResult(pickedUri);
            }
          },
        },
        {
          text: t("warehouse.detail.chooseFromAlbum", "从相册选择"),
          onPress: async () => {
            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              allowsEditing: false,
              quality: 0.8,
            });
            const pickedUri = result.assets?.[0]?.uri;
            if (!result.canceled && pickedUri) {
              void handleResult(pickedUri);
            }
          },
        },
        { text: t("common.cancel", "取消"), style: "cancel" },
      ]);
    },
    [openCropModal, t],
  );

  const toggleBasicInfo = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsBasicInfoExpanded((prev) => !prev);
  }, []);

  const {
    showFarewellModal,
    farewellReflection,
    setFarewellReflection,
    farewellImages,
    setFarewellImages,
    handleStatusChange,
    handleConfirmFarewell,
    handleFarewellAndIterate,
    handleDelete,
    cancelFarewell,
  } = useItemLifecycle({
    item,
    status,
    setStatus: setStatusSynced,
    statusRef,
    basicPropertiesRef,
    customFieldsRef,
    activeTemplateIdRef,
    selectedCategoryRef,
    setBasicProperties: setBasicPropertiesSynced,
    saveData,
    navigation,
    onDelete,
    setAutoLogs,
  });

  const { mentionedDiaries, iterationLinks, combinedNotes, goToAddBio, goToEditBio } =
    useItemNotes({
      item,
      biography,
      setBiography: setBiographySynced,
      autoLogs,
      setAutoLogs,
      navigation,
    });

  const renderStatusSection = useCallback(
    () => (
      <StatusSection
        status={status}
        initialStatus={initialStatus}
        isBasicInfoEditing={isBasicInfoEditing}
        handleDelete={handleDelete}
        handleStatusChange={handleStatusChange}
        basicProperties={basicProperties}
        setBasicProperties={setBasicPropertiesSynced}
        setCategoryPickerVisible={setCategoryPickerVisible}
        setStatus={setStatusSynced}
      />
    ),
    [
      basicProperties,
      handleDelete,
      handleStatusChange,
      initialStatus,
      isBasicInfoEditing,
      setBasicPropertiesSynced,
      setStatusSynced,
      status,
    ],
  );

  return {
    stackChildren,
    handleUpdateChild,
    handleRemoveChild,
    isBasicInfoExpanded,
    isBasicInfoEditing,
    setIsBasicInfoEditing,
    handleToggleBasicInfoEditing,
    handleGoBack,
    name,
    setName,
    subtitle,
    setSubtitle: setSubtitleSynced,
    image,
    setImage: handleSetImage,
    basicProperties,
    setBasicProperties: setBasicPropertiesSynced,
    status,
    setStatus: setStatusSynced,
    categories,
    isCategoryPickerVisible,
    setCategoryPickerVisible,
    selectedCategory,
    setSelectedCategory: setSelectedCategorySynced,
    autoLogs,
    habitDetails,
    showActionLogs,
    setShowActionLogs,
    expandedHabit,
    setExpandedHabit,
    isCoolingOffEnabled,
    setIsCoolingOffEnabled: setIsCoolingOffEnabledSynced,
    coolingOffDate,
    setCoolingOffDate: setCoolingOffDateSynced,
    handleSetCoolingOff,
    openPicker,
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
    activeTemplateId,
    setActiveTemplateId,
    customFields,
    setCustomFields,
    fieldTemplates,
    setFieldTemplates,
    handleUpdateField,
    handleDeleteField,
    handleDeleteTag,
    handleOpenAddBlock,
    syncActiveTemplateInfoFields,
    getDetailTemplates,
    insertDetailTemplate,
    deleteDetailTemplate,
    insertFieldTemplate,
    getFieldTemplates,
    onTemplateStructureChange: scheduleImmediateAutoSave,
    onPropertyStructureChange: handlePropertyStructureChange,
    onPropertyValueChange: scheduleValueAutoSave,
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
  };
}

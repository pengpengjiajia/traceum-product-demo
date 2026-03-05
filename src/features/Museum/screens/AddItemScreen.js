import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import {
  View,
  Text,
  TextInput,
  Switch,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  LayoutAnimation,
  Platform,
  UIManager,
  Modal,
  FlatList,
  Dimensions,
  PanResponder,
  Animated,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from "expo-file-system/legacy";
import { captureRef } from "react-native-view-shot";
// calculateItemMetrics 已移除（状态历史逻辑简化）
import {
  getMentionsByItemId,
  getCategoriesWithItems,
  insertItem,
  getItemLogs,
  updateItemLog,
  deleteItemLog,
  insertThought,
  updateThought,
  deleteNode,
  createLink,
  deleteLink,
  getBacklinks,
  getFieldTemplates,
  insertFieldTemplate,
  updateFieldTemplate,
  getDetailTemplates,
  insertDetailTemplate,
  deleteDetailTemplate,
  getItemHabitDetails,
  iterateItem,
  getItem,
  addItemLog,
  getItemIterationLinks,
} from "@shared/database";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import OptionPickerModal from "@shared/components/ui/OptionPickerModal";
import styles, { COLORS, STATUS_OPTIONS_WISHLIST, STATUS_OPTIONS_STANDARD } from "./AddItemScreen.styles";
import ImageCropModal from "../components/ImageCropModal";
import CustomFieldBlock from "../components/CustomFieldBlock";
import StatusSection from "../components/StatusSection";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}


export default function AddItemScreen({ route, navigation }) {
  const { onSave, onDelete, item, categoryTitle } = route.params || {};
  const initialStatus = item?.status;

  const [isBasicInfoExpanded, setIsBasicInfoExpanded] = useState(!item);
  const [isBasicInfoEditing, setIsBasicInfoEditing] = useState(false); // 控制详细信息网格的编辑模式

  // --- 选项选择器 Modal 状态 ---
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerConfig, setPickerConfig] = useState({ title: '', subtitle: '', options: [], showInput: false, inputPlaceholder: '', inputSubmitLabel: '确认', onInputSubmit: null });
  const [pickerInputValue, setPickerInputValue] = useState('');

  const [name, setName] = useState(item?.title || "");
  const [subtitle, setSubtitle] = useState(item?.subtitle || "");
  const [image, setImage] = useState(item?.image || null);

  // basicProperties 统一管理所有数据项（包括日期和价格）
  // 每个项目结构: { id, label, value, type: "date" | "price" | "text" }
  const [basicProperties, setBasicProperties] = useState(() => {
    if (item?.basicProperties && item.basicProperties.length > 0) {
      // 向后兼容：检查旧实体是否已有 type 字段
      let props = item.basicProperties.map((p) => ({
        ...p,
        type: p.type || "text", // 旧数据默认为 text 类型
      }));

      // 如果旧实体有 item.date 但 basicProperties 中无 date 类型，自动注入
      const hasDateProp = props.some((p) => p.type === "date");
      if (!hasDateProp && item.date) {
        props = [
          {
            id: "prop_date_compat",
            label: "开始使用",
            value: item.date,
            type: "date",
          },
          ...props,
        ];
      }

      // 如果旧实体有 item.price 但 basicProperties 中无 price 类型，自动注入
      const hasPriceProp = props.some((p) => p.type === "price");
      if (!hasPriceProp && item.price) {
        // 找到date项后面插入，或者放在开头
        const dateIdx = props.findIndex((p) => p.type === "date");
        const insertIdx = dateIdx >= 0 ? dateIdx + 1 : 0;
        props.splice(insertIdx, 0, {
          id: "prop_price_compat",
          label: "价格",
          value: String(item.price),
          type: "price",
        });
      }

      return props;
    }

    // 新建实体时，默认包含"开始使用"和"价格"两个特殊类型属性
    return [
      {
        id: "prop_date_default",
        label: "开始使用",
        value: item?.date || "",
        type: "date",
      },
      {
        id: "prop_price_default",
        label: "价格",
        value: item?.price ? String(item.price) : "",
        type: "price",
      },
    ];
  });

  // 从 basicProperties 中派生出兼容的 date 和 price 值
  // 这些值供 saveData 和其他依赖它们的逻辑使用
  const date = useMemo(() => {
    const dateProp = basicProperties.find((p) => p.type === "date");
    return dateProp?.value || "";
  }, [basicProperties]);

  const price = useMemo(() => {
    const priceProp = basicProperties.find((p) => p.type === "price");
    return priceProp?.value || "";
  }, [basicProperties]);

  // 告别反思 Modal 状态
  const [showFarewellModal, setShowFarewellModal] = useState(false);
  const [farewellReflection, setFarewellReflection] = useState('');
  const [farewellImages, setFarewellImages] = useState([]);

  // Replace old status logic with direct status state
  const [status, setStatus] = useState(item?.status || "正在使用");

  // Category Picker State for Wishlist -> Purchased flow
  const [categories, setCategories] = useState([]);
  const [isCategoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(
    item?.category_id || null,
  );
  useEffect(() => {
    getCategoriesWithItems().then((cats) => setCategories(cats));
  }, []);
  // statusHistory/dailyCost/heldDays 已移除 — 状态切换直接注入日期属性
  const [biography, setBiography] = useState(item?.biography || []);
  const [autoLogs, setAutoLogs] = useState([]); // Auto-generated logs
  // 行动记录系统（从 habit_logs 聚合）
  const [habitDetails, setHabitDetails] = useState([]);
  const [showActionLogs, setShowActionLogs] = useState(false);
  const [expandedHabit, setExpandedHabit] = useState(null);

  useEffect(() => {
    // 刷新行动记录
    if (item?.id) {
      getItemLogs(item.id).then((logs) => setAutoLogs(logs || []));
      // 加载行动记录（从 habit_logs 聚合）
      getItemHabitDetails(item.id).then((d) => setHabitDetails(d || []));
    }
  }, [item?.id]);

  // 新增：日记提及
  const [mentionedDiaries, setMentionedDiaries] = useState([]);

  // 迭代关联（前任/继任）
  const [iterationLinks, setIterationLinks] = useState({ predecessor: null, successor: null });

  // 自定义字段系统（替代旧的固定字段）
  const [customFields, setCustomFields] = useState(() => {
    if (item?.customFields && item.customFields.length > 0)
      return item.customFields;
    return [{ id: "field_default", title: "购买动机", content: "", tags: [] }];
  });
  const [fieldTemplates, setFieldTemplates] = useState([]);
  // 详情模板系统（预设信息字段 + 自定义区块）
  const [detailTemplates, setDetailTemplates] = useState([]);
  const [activeTemplateName, setActiveTemplateName] = useState("当前模板");

  // 加载字段模板和详情模板
  useEffect(() => {
    getFieldTemplates().then((tpls) => setFieldTemplates(tpls));
    getDetailTemplates().then((tpls) => setDetailTemplates(tpls));
  }, []);

  // Cooling-off Period State
  const [coolingOffDate, setCoolingOffDate] = useState(
    item?.cooling_off_date || null,
  );
  const [isCoolingOffEnabled, setIsCoolingOffEnabled] = useState(
    !!item?.cooling_off_date,
  );

  // Helper to set cooling off days
  const handleSetCoolingOff = (days) => {
    if (days === 0) {
      setCoolingOffDate(null);
      return;
    }
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + days);
    const dateStr = targetDate.toISOString().split("T")[0];
    setCoolingOffDate(dateStr);
  };

  // Crop Modal State
  const [isCropModalVisible, setIsCropModalVisible] = useState(false);
  const [tempImageUri, setTempImageUri] = useState(null);

  // Date Picker Modal State
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  // 记录当前正在编辑哪个日期属性的索引（用于日历回调）
  const [editingDatePropIndex, setEditingDatePropIndex] = useState(null);

  useFocusEffect(
    useCallback(() => {
      if (item?.id) {
        // Fetch both legacy mentions (diary_mentions table) and new neural links (links table)
        Promise.all([
          // Legacy mentions mostly migrated, but we check backlinks from unified thoughts
          getBacklinks(item.id),
        ]).then(([linkedBacklinks]) => {
          setMentionedDiaries(linkedBacklinks);
        });

        // 加载迭代关联
        getItemIterationLinks(item.id).then(setIterationLinks);
      }
    }, [item?.id]),
  );

  // Refs for form data to access in stable handleSubmit without re-running effect
  // Refs：用于在稳定的 saveData 回调中访问最新表单数据
  const nameRef = React.useRef(name);
  const subtitleRef = React.useRef(subtitle);
  // dateRef/priceRef 已移除，从 basicProperties 派生
  const statusRef = React.useRef(status);
  const biographyRef = React.useRef(biography);
  const imageRef = React.useRef(image);
  // statusHistoryRef 已移除
  const customFieldsRef = React.useRef(customFields);
  const basicPropertiesRef = React.useRef(basicProperties);
  const selectedCategoryRef = React.useRef(selectedCategory);

  // 统一同步所有 ref（每次渲染后自动更新，确保 ref 始终是最新值）
  useEffect(() => {
    nameRef.current = name;
    subtitleRef.current = subtitle;
    // dateRef/priceRef 已移除，从 basicProperties 派生
    statusRef.current = status;
    biographyRef.current = biography;
    selectedCategoryRef.current = selectedCategory;
    imageRef.current = image;
    // statusHistoryRef 已移除
    customFieldsRef.current = customFields;
    basicPropertiesRef.current = basicProperties;
  });

  // 持有天数/日均成本计算已移除

  // Stable Header Input Component
  const HeaderTitleInput = React.useMemo(() => {
    return ({ initialName, onNameChange, placeholder }) => {
      return (
        <TextInput
          style={{
            fontSize: 17,
            fontWeight: "600",
            color: COLORS.primaryText,
            minWidth: 150,
            textAlign: "center",
          }}
          placeholder={placeholder}
          placeholderTextColor={COLORS.secondaryText}
          defaultValue={initialName}
          onChangeText={(text) => {
            onNameChange(text);
          }}
          returnKeyType="done"
        />
      );
    };
  }, []);

  const saveData = useCallback(() => {
    const currentName = nameRef.current?.trim();
    if (!currentName) return;

    const newItem = {
      id: item?.id,
      title: currentName,
      subtitle: subtitleRef.current,
      image: imageRef.current,
      date:
        basicPropertiesRef.current.find((p) => p.type === "date")?.value || "",
      price:
        basicPropertiesRef.current.find((p) => p.type === "price")?.value || "",
      status: statusRef.current,
      biography: biographyRef.current,
      // statusHistory 字段已移除
      customFields: customFieldsRef.current,
      basicProperties: basicPropertiesRef.current,
      // 保留旧字段以兼容其他读取点
      purchaseReason: "",
      expectedValue: "",
      purchaseTags: [],
      expectedTags: [],
      cooling_off_date: isCoolingOffEnabled ? coolingOffDate : null,
      categoryId: selectedCategoryRef.current,
    };

    if (onSave) {
      onSave(newItem);
    }
  }, [item, onSave, isCoolingOffEnabled, coolingOffDate, subtitle]);

  // Global Auto-Save (for both New and Edit modes)
  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e) => {
      saveData();
    });

    return unsubscribe;
  }, [navigation, saveData]);

  const handleSubmit = async () => {
    const currentName = nameRef.current;

    if (!currentName) {
      Alert.alert("提示", "请至少填写实体名称");
      return;
    }

    // Item Logic (Manual Save for New Item)
    saveData();
    navigation.goBack();
  };

  // 隐藏 React Navigation 原生 Header，改用内联 Header（随内容一起滚动）
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  // calculateHoldingCost 函数已移除

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false, // 禁用系统编辑，使用自定义裁剪
      quality: 1,
    });
    if (!result.canceled) {
      setTempImageUri(result.assets[0].uri);
      setIsCropModalVisible(true);
    }
  };

  const takePhoto = async () => {
    // Request camera permissions first if needed (Expo usually handles this, but good to keep in mind)
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (permissionResult.granted === false) {
      Alert.alert("需要权限", "请允许访问相机以拍摄照片");
      return;
    }

    let result = await ImagePicker.launchCameraAsync({
      allowsEditing: false, // 禁用系统编辑，使用自定义裁剪
      quality: 1,
    });

    if (!result.canceled) {
      setTempImageUri(result.assets[0].uri);
      setIsCropModalVisible(true);
    }
  };

  const handleAddImage = (onPicked) => {
    // onPicked 回调用于复用：默认设置封面图，传入回调时写入指定位置
    const handleResult = (uri) => {
      if (onPicked) {
        onPicked(uri);
      } else {
        setTempImageUri(uri);
        setIsCropModalVisible(true);
      }
    };

    Alert.alert("上传照片", "请选择方式", [
      {
        text: "拍摄", onPress: async () => {
          const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
          if (permissionResult.granted === false) {
            Alert.alert("需要权限", "请允许访问相机以拍摄照片");
            return;
          }
          let result = await ImagePicker.launchCameraAsync({
            allowsEditing: false,
            quality: 0.8,
          });
          if (!result.canceled) handleResult(result.assets[0].uri);
        }
      },
      {
        text: "从相册选择", onPress: async () => {
          let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            quality: 0.8,
          });
          if (!result.canceled) handleResult(result.assets[0].uri);
        }
      },
      { text: "取消", style: "cancel" },
    ]);
  };

  const toggleBasicInfo = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsBasicInfoExpanded(!isBasicInfoExpanded);
  };

  // 简化后的状态切换：点击状态后直接注入对应的日期数据项到 basicProperties
  // 告别时拦截，弹出反思 Modal
  const handleStatusChange = (newStatus) => {
    if (newStatus === status) return; // 已处于该状态，不重复操作

    // 告别时弹出反思 Modal，不直接切换状态
    if (newStatus === "告别") {
      setShowFarewellModal(true);
      return;
    }

    setStatus(newStatus);

    const today = new Date().toISOString().split("T")[0];

    // 点击"落灰期"时，注入"开始落灰"日期数据项
    if (newStatus === "冷落期") {
      const alreadyHas = basicPropertiesRef.current.some(
        (p) => p.label === "开始落灰",
      );
      if (!alreadyHas) {
        setBasicProperties((prev) => [
          ...prev,
          {
            id:
              "prop_" +
              Date.now().toString(36) +
              Math.random().toString(36).substring(2, 6),
            label: "开始落灰",
            value: today,
            type: "date",
          },
        ]);
      }
    }
  };

  // 确认告别（仅告别，不迭代）
  const handleConfirmFarewell = async () => {
    const today = new Date().toISOString().split("T")[0];
    setStatus("告别");

    // 注入告别日期
    const alreadyHas = basicPropertiesRef.current.some(
      (p) => p.label === "告别日期",
    );
    if (!alreadyHas) {
      setBasicProperties((prev) => [
        ...prev,
        {
          id:
            "prop_" +
            Date.now().toString(36) +
            Math.random().toString(36).substring(2, 6),
          label: "告别日期",
          value: today,
          type: "date",
        },
      ]);
    }

    // 保存反思为第二类实体小记（item_log）
    if (item?.id && (farewellReflection.trim() || farewellImages.length > 0)) {
      await addItemLog(
        item.id,
        "farewell",
        null,
        farewellReflection.trim() || "告别实体",
        today,
        farewellImages.length > 0 ? farewellImages : null,
      );
      // 刷新行动记录列表
      const logs = await getItemLogs(item.id);
      setAutoLogs(logs || []);
    }

    setShowFarewellModal(false);
    setFarewellReflection('');
    setFarewellImages([]);
  };

  // 告别并迭代：告别旧实体 + 创建继任实体 + 跳转
  const handleFarewellAndIterate = async () => {
    if (!item?.id) {
      Alert.alert("提示", "请先保存当前实体后再进行迭代");
      return;
    }

    // 先保存反思为第二类实体小记（item_log）
    const today = new Date().toISOString().split("T")[0];
    if (farewellReflection.trim() || farewellImages.length > 0) {
      await addItemLog(
        item.id,
        "farewell",
        null,
        farewellReflection.trim() || "告别实体（迭代）",
        today,
        farewellImages.length > 0 ? farewellImages : null,
      );
    }

    // 先保存当前实体数据
    saveData();

    // 调用迭代函数
    const categoryId = item.category_id || selectedCategory;
    const newId = await iterateItem(item.id, categoryId);

    setShowFarewellModal(false);
    setFarewellReflection('');
    setFarewellImages([]);

    if (newId) {
      // 获取新实体完整数据，确保导航后能正确显示
      const newItem = await getItem(newId);
      // 导航到新实体编辑页
      Alert.alert(
        "🔄 迭代成功",
        "已告别旧实体并创建继任者。是否前往编辑？",
        [
          {
            text: "留在这里", style: "cancel", onPress: () => {
              // 更新当前页面状态为告别
              setStatus("告别");
            }
          },
          {
            text: "前往新实体",
            onPress: () => {
              navigation.replace("AddItem", {
                item: newItem || { id: newId },
                categoryTitle: "继任实体",
                onSave: route.params?.onSave,
                onDelete: route.params?.onDelete,
              });
            },
          },
        ],
      );
    } else {
      Alert.alert("迭代失败", "请重试");
    }
  };

  const handleDelete = () => {
    Alert.alert("删除实体", "确定要删除这个实体吗？操作无法撤销。", [
      { text: "取消", style: "cancel" },
      {
        text: "确定删除",
        style: "destructive",
        onPress: () => {
          if (onDelete) {
            onDelete();
            navigation.goBack();
          }
        },
      },
    ]);
  };

  const goToAddBio = () => {
    navigation.navigate("BioDetail", {
      onSave: async (newBioItem) => {
        if (item?.id) {
          // 已有实体：保存为 Thought 节点并与实体建立双向链接
          try {
            const thoughtId = await insertThought(
              newBioItem.title || "实体小记",
              newBioItem.content,
              newBioItem.date,
              newBioItem.images,
            );
            // 显式链接: Thought -> Item
            await createLink(thoughtId, "thought", item.id, "item_manual");

            // 刷新关联列表
            const mentions = await getBacklinks(item.id);
            setMentionedDiaries(mentions);
          } catch (e) {
            console.error("Failed to add thought note", e);
            Alert.alert("保存失败", "无法创建记录");
          }
        } else {
          // 新建实体（草稿模式）：仅更新本地状态
          setBiography((prev) => [newBioItem, ...prev]);
        }
      },
    });
  };

  const goToEditBio = (bioItem) => {
    navigation.navigate("BioDetail", {
      bioItem,
      onSave: async (updatedBioItem) => {
        if (bioItem.source === "auto") {
          // Update Auto Log
          await updateItemLog(
            updatedBioItem.id,
            updatedBioItem.content,
            updatedBioItem.date,
            updatedBioItem.images,
            updatedBioItem.title,
          );
          const logs = await getItemLogs(item.id);
          setAutoLogs(logs || []);
          return;
        }

        if (bioItem.source === "diary" || bioItem.source === "thought") {
          // Update Thought
          try {
            // updateThought(id, title, content, date, images)
            // Note: old diary might not have title, use fallback
            await updateThought(
              bioItem.id,
              updatedBioItem.title || "实体小记",
              updatedBioItem.content,
              updatedBioItem.date,
              updatedBioItem.images,
            );

            const mentions = await getBacklinks(item.id);
            setMentionedDiaries(mentions);
          } catch (e) {
            console.error("Failed to update thought", e);
          }
          return;
        }

        setBiography((prev) =>
          prev.map((item) =>
            item.id === updatedBioItem.id ? updatedBioItem : item,
          ),
        );
      },
      onDelete: async (bioId) => {
        if (bioItem.source === "auto") {
          await deleteItemLog(bioId);
          const logs = await getItemLogs(item.id);
          setAutoLogs(logs || []);
          return;
        }
        if (bioItem.source === "diary" || bioItem.source === "thought") {
          try {
            await deleteNode(bioId); // unified delete
            const mentions = await getBacklinks(item.id);
            setMentionedDiaries(mentions);
          } catch (e) {
            console.error("Failed to delete thought", e);
          }
          return;
        }
        setBiography((prev) => prev.filter((item) => item.id !== bioId));
      },
    });
  };

  const combinedNotes = React.useMemo(() => {
    const bios = biography.map((b) => ({ ...b, source: "user" }));
    const autos = autoLogs.map((l) => ({
      id: l.id,
      date: l.date,
      content: l.content,
      source: "auto",
      emotion: null,
      images: [],
    }));
    // Merge mentionedDiaries (Linked Thoughts/Diaries)
    const mentions = mentionedDiaries.map((d) => ({
      ...d,
      source: d.type || "thought", // 'diary' or 'thought' or 'node'
    }));

    // Deduplicate by ID just in case
    const allItems = [...bios, ...autos, ...mentions];
    const uniqueItems = [];
    const seenIds = new Set();

    for (const item of allItems) {
      if (item.id && seenIds.has(item.id)) continue;
      if (item.id) seenIds.add(item.id);
      uniqueItems.push(item);
    }

    return uniqueItems.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [biography, autoLogs, mentionedDiaries]);

  // ==========================================
  // RENDER HELPERS
  // ==========================================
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

  const renderDetailsSection = () => {
    return (
      <View
        style={{ paddingHorizontal: 20, paddingBottom: 6, paddingTop: 6 }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: isBasicInfoExpanded ? 15 : 0,
          }}
        >
          <TouchableOpacity
            onPress={toggleBasicInfo}
            style={{ flex: 1, flexDirection: "row", alignItems: "center" }}
          >
            <Text style={[styles.sectionHeading, { marginBottom: 0 }]}>
              详细信息
            </Text>
          </TouchableOpacity>

          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <TouchableOpacity onPress={toggleBasicInfo} style={{ padding: 4 }}>
              <Ionicons
                name={isBasicInfoExpanded ? "chevron-up" : "chevron-down"}
                size={18}
                color="#666"
              />
            </TouchableOpacity>
          </View>
        </View>

        {isBasicInfoExpanded && (
          <View>
            {/* 分类与模板选择 (合并在一行横向滚动) */}
            {status !== "待购买" && isBasicInfoEditing && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 25, marginHorizontal: -5 }}
                contentContainerStyle={{ paddingHorizontal: 5, gap: 8 }}
              >
                {/* 1. 预设模板列表 */}

                {/* 2. 预设模板列表 */}
                <>
                  {detailTemplates.map((tpl) => {
                    const isActive = activeTemplateName === tpl.name;
                    return (
                      <TouchableOpacity
                        key={tpl.id}
                        style={{
                          paddingHorizontal: 18,
                          paddingVertical: 10,
                          borderRadius: 12,
                          backgroundColor: isActive ? "#1C1C1E" : "#F5F5F7",
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                        }}
                        onLongPress={() => {
                          Alert.alert(
                            "删除模板",
                            `确定要删除"${tpl.name}"模板吗？`,
                            [
                              { text: "取消", style: "cancel" },
                              {
                                text: "删除",
                                style: "destructive",
                                onPress: () => {
                                  deleteDetailTemplate(tpl.id).then(() => {
                                    getDetailTemplates().then((tpls) =>
                                      setDetailTemplates(tpls),
                                    );
                                    if (activeTemplateName === tpl.name) {
                                      setActiveTemplateName("当前模板");
                                    }
                                  });
                                },
                              },
                            ],
                          );
                        }}
                        onPress={() => {
                          setActiveTemplateName(tpl.name);

                          // 1. 提取当前已填写的值
                          const currentPropValues = {};
                          basicProperties.forEach((p) => {
                            if (p.value) currentPropValues[p.label] = { value: p.value, type: p.type };
                          });

                          const currentBlockData = {};
                          customFields.forEach((f) => {
                            if (f.content || (f.tags && f.tags.length > 0)) {
                              currentBlockData[f.title] = {
                                content: f.content,
                                tags: f.tags,
                              };
                            }
                          });

                          // 2. 始终保留"开始使用"和"价格"两个基础字段
                          const genId = () =>
                            "prop_" +
                            Date.now().toString(36) +
                            Math.random().toString(36).substring(2, 6);

                          const coreProps = [
                            {
                              id: genId(),
                              label: "开始使用",
                              value: currentPropValues["开始使用"]?.value || "",
                              type: "date",
                            },
                            {
                              id: genId(),
                              label: "价格",
                              value: currentPropValues["价格"]?.value || "",
                              type: "price",
                            },
                          ];

                          // 3. 追加模板中的其他字段（排除已有的 开始使用/价格）
                          const templateProps = (tpl.infoFields || [])
                            .filter((f) => f.label !== "开始使用" && f.label !== "价格")
                            .map((f) => ({
                              id: genId(),
                              label: f.label,
                              value: currentPropValues[f.label]?.value || "",
                              type: f.type || "text",
                            }));

                          setBasicProperties([...coreProps, ...templateProps]);

                          // 4. 覆盖 customBlocks
                          const newBlocks = (tpl.customBlocks || []).map(
                            (b) => ({
                              id:
                                "field_" +
                                Date.now() +
                                Math.random().toString(36).substring(2, 6),
                              title: b.title,
                              content: currentBlockData[b.title]?.content || "",
                              tags: currentBlockData[b.title]?.tags || [],
                            }),
                          );
                          setCustomFields(newBlocks);

                          // 5. 同步 fieldTemplates
                          (tpl.customBlocks || []).forEach((block) => {
                            const existing = fieldTemplates.find(
                              (ft) => ft.title === block.title,
                            );
                            if (!existing) {
                              insertFieldTemplate(
                                block.title,
                                block.presetTags || [],
                              ).then(() => {
                                getFieldTemplates().then((tpls) =>
                                  setFieldTemplates(tpls),
                                );
                              });
                            }
                          });
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 14,
                            color: isActive ? "#FFF" : COLORS.primaryText,
                            fontWeight: isActive ? "600" : "500",
                          }}
                        >
                          {tpl.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}

                  {/* “保存为模板”按钮 */}
                  <TouchableOpacity
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: "#FFF",
                      borderWidth: 1,
                      borderColor: "#E0E0E0",
                      borderStyle: "dashed",
                      flexDirection: "row",
                      alignItems: "center",
                    }}
                    onPress={() => {
                      setPickerInputValue('');
                      setPickerConfig({
                        title: '新增模板',
                        subtitle: '请输入模板名称',
                        showInput: true,
                        options: [],
                        inputPlaceholder: '输入模板名称',
                        inputSubmitLabel: '保存',
                        onInputSubmit: (templateName) => {
                          const currentInfoFields = basicProperties.map(
                            (p) => ({
                              label: p.label,
                              type: p.type || "text",
                            }),
                          );
                          const currentBlocks = customFields.map((f) => ({
                            title: f.title,
                            presetTags:
                              fieldTemplates.find(
                                (ft) => ft.title === f.title,
                              )?.presetTags || [],
                          }));
                          insertDetailTemplate(
                            templateName,
                            currentInfoFields,
                            currentBlocks,
                          ).then(() => {
                            getDetailTemplates().then((tpls) =>
                              setDetailTemplates(tpls),
                            );
                            setActiveTemplateName(templateName);
                          });
                          setPickerVisible(false);
                        },
                      });
                      setPickerVisible(true);
                    }}
                  >
                    <Ionicons
                      name="add"
                      size={14}
                      color={COLORS.secondaryText}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        color: COLORS.secondaryText,
                        marginLeft: 4,
                      }}
                    >
                      新增模板
                    </Text>
                  </TouchableOpacity>
                </>
              </ScrollView>
            )}

            {/* Property Grid: 统一渲染所有 basicProperties（包括 date/price/text 类型） */}
            {status !== "待购买" && (
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                }}
              >
                {basicProperties.map((prop, index) => (
                  <View key={prop.id} style={styles.propertyGridItem}>
                    {/* 标签行：名称 + 删除按钮 */}
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        marginBottom: 4,
                      }}
                    >
                      <TouchableOpacity
                        disabled={!isBasicInfoEditing}
                        onPress={() => {
                          Alert.prompt(
                            "重命名信息",
                            "请输入新的信息名称（如品牌、尺码等）",
                            [
                              { text: "取消", style: "cancel" },
                              {
                                text: "确认",
                                onPress: (newLabel) => {
                                  if (newLabel && newLabel.trim()) {
                                    const updatedProps = [...basicProperties];
                                    updatedProps[index].label = newLabel.trim();
                                    setBasicProperties(updatedProps);
                                  }
                                },
                              },
                            ],
                            "plain-text",
                            prop.label,
                          );
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            color: "#666",
                          }}
                        >
                          {prop.label}
                        </Text>
                      </TouchableOpacity>

                      {isBasicInfoEditing && (
                        <TouchableOpacity
                          style={{ marginLeft: 6 }}
                          onPress={() => {
                            const updatedProps = basicProperties.filter(
                              (_, i) => i !== index,
                            );
                            setBasicProperties(updatedProps);
                          }}
                        >
                          <Ionicons
                            name="close-circle"
                            size={14}
                            color="#FF6B6B"
                          />
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* 值渲染：根据 type 显示不同的交互组件 */}
                    {prop.type === "date" ? (
                      // 日期类型：点击弹出日历选择器
                      <TouchableOpacity
                        onPress={() => {
                          // 记住当前编辑的是哪个属性的索引，用于日历回调
                          setEditingDatePropIndex(index);
                          setIsCalendarVisible(true);
                        }}
                        style={{ minHeight: 28, justifyContent: "center" }}
                      >
                        <Text
                          style={{
                            fontSize: prop.value ? 20 : 16,
                            fontFamily: prop.value
                              ? "NotoSerifSC_700Bold"
                              : undefined,
                            fontWeight: prop.value ? undefined : "400",
                            color: prop.value
                              ? COLORS.primaryText
                              : COLORS.secondaryText,
                          }}
                        >
                          {prop.value
                            ? prop.value.replace(/-/g, ".")
                            : "选择日期"}
                        </Text>
                      </TouchableOpacity>
                    ) : prop.type === "number" || prop.type === "price" ? (
                      // 数字/价格类型：数字键盘，仅价格带 ¥ 前缀
                      <View
                        style={{ flexDirection: "row", alignItems: "center" }}
                      >
                        {prop.type === "price" && (
                          <Text
                            style={{
                              fontSize: 20,
                              fontFamily: "NotoSerifSC_700Bold",
                              color: COLORS.primaryText,
                              marginRight: 4,
                            }}
                          >
                            ¥
                          </Text>
                        )}
                        <TextInput
                          style={{
                            fontSize: 20,
                            fontFamily: "NotoSerifSC_700Bold",
                            color: COLORS.primaryText,
                            padding: 0,
                            minHeight: 0,
                            flex: 1,
                          }}
                          placeholder={prop.type === "price" ? "0.00" : "0"}
                          placeholderTextColor={COLORS.secondaryText}
                          keyboardType="numeric"
                          value={prop.value ? String(prop.value) : ""}
                          onChangeText={(text) => {
                            const updatedProps = [...basicProperties];
                            updatedProps[index].value = text;
                            setBasicProperties(updatedProps);
                          }}
                        />
                      </View>
                    ) : (
                      // 默认文本类型
                      <TextInput
                        style={{
                          fontSize: 20,
                          fontFamily: "NotoSerifSC_700Bold",
                          color: COLORS.primaryText,
                          padding: 0,
                          minHeight: 0,
                        }}
                        placeholder="——"
                        placeholderTextColor={COLORS.secondaryText}
                        value={prop.value}
                        onChangeText={(text) => {
                          const updatedProps = [...basicProperties];
                          updatedProps[index].value = text;
                          setBasicProperties(updatedProps);
                        }}
                      />
                    )}
                  </View>
                ))}

                {/* Add New Property Button (Only in Edit Mode) */}
                {isBasicInfoEditing && (
                  <TouchableOpacity
                    style={{
                      width: "48%",
                      marginBottom: 20,
                      justifyContent: "center",
                    }}
                    onPress={() => {
                      setPickerInputValue('');
                      setPickerConfig({
                        title: '添加数据项',
                        subtitle: '请选择数据项的类型',
                        showInput: false,
                        options: [
                          {
                            icon: '📅', label: '日期',
                            onPress: () => {
                              setPickerConfig(prev => ({
                                ...prev,
                                title: '添加日期项',
                                subtitle: '如：购买日期、保修截止',
                                showInput: true,
                                options: [],
                                inputPlaceholder: '请输入名称',
                                inputSubmitLabel: '添加',
                                onInputSubmit: (label) => {
                                  setBasicProperties(p => [...p, {
                                    id: 'prop_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
                                    label, value: '', type: 'date',
                                  }]);
                                  setPickerVisible(false);
                                },
                              }));
                              setPickerInputValue('');
                            },
                          },
                          {
                            icon: '🔢', label: '数字',
                            onPress: () => {
                              setPickerConfig(prev => ({
                                ...prev,
                                title: '添加数字项',
                                subtitle: '如：原价、重量、数量',
                                showInput: true,
                                options: [],
                                inputPlaceholder: '请输入名称',
                                inputSubmitLabel: '添加',
                                onInputSubmit: (label) => {
                                  setBasicProperties(p => [...p, {
                                    id: 'prop_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
                                    label, value: '', type: 'number',
                                  }]);
                                  setPickerVisible(false);
                                },
                              }));
                              setPickerInputValue('');
                            },
                          },
                          {
                            icon: '✏️', label: '文本',
                            onPress: () => {
                              setPickerConfig(prev => ({
                                ...prev,
                                title: '添加文本项',
                                subtitle: '如：品牌、材质、尺码',
                                showInput: true,
                                options: [],
                                inputPlaceholder: '请输入名称',
                                inputSubmitLabel: '添加',
                                onInputSubmit: (label) => {
                                  setBasicProperties(p => [...p, {
                                    id: 'prop_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
                                    label, value: '', type: 'text',
                                  }]);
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
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        opacity: 0.6,
                      }}
                    >
                      <Ionicons
                        name="add-circle-outline"
                        size={16}
                        color={COLORS.primary}
                        style={{ marginRight: 4 }}
                      />
                      <Text style={{ fontSize: 13, color: COLORS.primary }}>
                        添加数据项
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Cost Metrics 和 Status History 已移除，状态转换通过 basicProperties 中的日期数据项体现 */}

            {/* 3. 自定义字段区块 (Dynamic Custom Fields) */}
            <View style={{ marginTop: status !== "待购买" ? 5 : 0 }}>
              {customFields.map((field, fieldIndex) => {
                const matchedTemplate = fieldTemplates.find(
                  (t) => t.title === field.title,
                );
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
                    onDelete={() => {
                      setCustomFields((prev) =>
                        prev.filter((_, i) => i !== fieldIndex),
                      );
                    }}
                    onDeleteTag={(deletedTag) => {
                      // 1. Remove from local item state
                      setCustomFields((prev) => {
                        const arr = [...prev];
                        arr[fieldIndex] = {
                          ...field,
                          tags: field.tags.filter((t) => t !== deletedTag),
                        };
                        return arr;
                      });

                      // 2. Remove from global template preset
                      if (
                        matchedTemplate &&
                        matchedTemplate.presetTags.includes(deletedTag)
                      ) {
                        const newPresetTags = matchedTemplate.presetTags.filter(
                          (t) => t !== deletedTag,
                        );
                        updateFieldTemplate(
                          matchedTemplate.id,
                          matchedTemplate.title,
                          newPresetTags,
                        ).then(() => {
                          getFieldTemplates().then((tpls) =>
                            setFieldTemplates(tpls),
                          );
                        });
                      }
                    }}
                  />
                );
              })}

              {/* Add Custom Block Button (Simplified Style) */}
              {isBasicInfoEditing && (
                <TouchableOpacity
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: 12,
                    justifyContent: "center",
                    marginTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: "#F5F5F5",
                  }}
                  onPress={() => {
                    const commonBlocks = [
                      "购买动机",
                      "阅读动机",
                      "核心收获",
                      "搭配场景",
                    ];
                    setPickerInputValue('');
                    setPickerConfig({
                      title: '添加区块',
                      subtitle: '选择一个模板或新建',
                      showInput: false,
                      options: [
                        ...commonBlocks.map(blockTitle => ({
                          label: blockTitle,
                          onPress: () => {
                            setCustomFields(prev => [...prev, {
                              id: 'field_' + Date.now(),
                              title: blockTitle,
                              content: '',
                              tags: [],
                            }]);
                            setPickerVisible(false);
                          },
                        })),
                        {
                          icon: '✨', label: '新建自定义区块',
                          onPress: () => {
                            setPickerConfig(prev => ({
                              ...prev,
                              title: '新建区块',
                              subtitle: '请输入区块标题',
                              showInput: true,
                              options: [],
                              inputPlaceholder: '输入区块标题',
                              inputSubmitLabel: '创建',
                              onInputSubmit: (title) => {
                                const newField = {
                                  id: 'field_' + Date.now(),
                                  title,
                                  content: '',
                                  tags: [],
                                };
                                setCustomFields(prev => [...prev, newField]);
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
                  <Text
                    style={{
                      fontSize: 14,
                      color: COLORS.primary,
                      marginLeft: 4,
                    }}
                  >
                    添加自定义区块
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* 4. 冷静期 (Cooling-off Period) */}
            {status === "待购买" && (
              <View style={{ marginTop: 20 }}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 10,
                  }}
                >
                  <Text style={styles.label}>开启冷静期?</Text>
                  <Switch
                    value={isCoolingOffEnabled}
                    onValueChange={(val) => {
                      setIsCoolingOffEnabled(val);
                      if (val && !coolingOffDate) {
                        handleSetCoolingOff(7); // Default 7 days
                      } else if (!val) {
                        setCoolingOffDate(null);
                      }
                    }}
                    trackColor={{ false: "#E0E0E0", true: COLORS.accent }}
                  />
                </View>
                {isCoolingOffEnabled && (
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    {[3, 7, 30].map((days) => (
                      <TouchableOpacity
                        key={days}
                        style={[
                          styles.tagButton,
                          coolingOffDate &&
                          new Date(coolingOffDate).getDate() ===
                          new Date(
                            new Date().setDate(new Date().getDate() + days),
                          ).getDate() &&
                          styles.tagButtonSelected,
                        ]}
                        onPress={() => handleSetCoolingOff(days)}
                      >
                        <Text
                          style={[
                            styles.tagText,
                            coolingOffDate && styles.tagTextSelected,
                          ]}
                        >
                          {days}天
                        </Text>
                      </TouchableOpacity>
                    ))}
                    <View style={{ width: "100%", marginTop: 5 }}>
                      <Text style={{ color: COLORS.secondaryText }}>
                        将在 {coolingOffDate} 解锁购买提醒
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#F4F5F9" }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
          {/* --- 内联 Header（随内容一起滚动） --- */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              paddingVertical: 10,
            }}
          >
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{ padding: 8 }}
            >
              <Ionicons name="arrow-back" size={24} color="#1C1C1E" />
            </TouchableOpacity>
            <Text style={{ fontSize: 17, fontWeight: '600', color: '#1C1C1E' }}>
              编辑实体
            </Text>
            <TouchableOpacity
              onPress={() => setIsBasicInfoEditing(!isBasicInfoEditing)}
              style={{ padding: 8 }}
            >
              <Ionicons
                name={isBasicInfoEditing ? "checkmark-circle" : "create-outline"}
                size={24}
                color={isBasicInfoEditing ? COLORS.primary : "#1C1C1E"}
              />
            </TouchableOpacity>
          </View>

          {/* --- Main White Card Wrapper --- */}
          <View
            style={{
              backgroundColor: "#FFF",
              borderRadius: 36,
              marginHorizontal: 16,
              marginBottom: 20,
              paddingTop: 24,
              paddingBottom: 40,
            }}
          >
            {/* 1. 实体名称与标签 (Title & Tags) */}
            <View
              style={{
                alignItems: "center",
                paddingHorizontal: 20,
                marginBottom: 16, // Margin before the image
              }}
            >
              <TextInput
                style={{
                  fontSize: 32,
                  fontFamily: "NotoSerifSC_700Bold",
                  color: "#1C1C1E",
                  textAlign: "center",
                  marginBottom: 4, // Space between title and tags
                  paddingHorizontal: 20,
                  width: "100%",
                  padding: 0,
                }}
                placeholder="输入实体名称"
                placeholderTextColor={COLORS.secondaryText}
                value={name}
                onChangeText={(text) => {
                  nameRef.current = text;
                  setName(text);
                }}
                returnKeyType="done"
              />

              {/* Subtitle / Remark Input */}
              {(isBasicInfoEditing || subtitle) && (
                <View
                  style={{
                    alignItems: "center",
                    marginTop: 0,
                  }}
                >
                  <TextInput
                    style={{
                      fontSize: 12,
                      color: "#8E8E93", // Gray color text
                      fontFamily: "NotoSerifSC_700Bold",
                      textAlign: "center",
                      paddingVertical: 6,
                      paddingHorizontal: 16,
                      minWidth: 80,
                      backgroundColor: "#F5F6F8", // Light gray background for the pill
                      borderRadius: 20, // Oval shape
                      overflow: "hidden",
                    }}
                    placeholder="添加副标题..."
                    placeholderTextColor="#C7C7CC"
                    value={subtitle}
                    onChangeText={setSubtitle}
                    editable={isBasicInfoEditing}
                  />
                </View>
              )}
            </View>

            {/* 2. 图片 (Image Card) */}
            <View style={{ marginHorizontal: 35, marginBottom: 24 }}>
              <TouchableOpacity
                style={{
                  width: "100%",
                  aspectRatio: 1,
                  borderRadius: 24,
                  backgroundColor: "#F5F6F8",
                  overflow: "hidden",
                  justifyContent: "center",
                  alignItems: "center",
                }}
                onPress={() => handleAddImage()}
              >
                {image ? (
                  <Image
                    source={{ uri: image }}
                    style={{
                      width: "100%",
                      height: "100%",
                      resizeMode: "cover",
                    }}
                  />
                ) : (
                  <View style={{ alignItems: "center" }}>
                    <Text
                      style={{
                        fontSize: 32,
                        color: COLORS.secondaryText,
                        marginBottom: 8,
                      }}
                    >
                      +
                    </Text>
                    <Text style={{ fontSize: 14, color: COLORS.secondaryText }}>
                      上传照片
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* 3. 实体状态 (Item Status) - Always Visible */}
            {renderStatusSection()}

            {/* 迭代关联卡片：显示前任 / 继任 */}
            {(iterationLinks.predecessor || iterationLinks.successor) && (
              <View style={{ paddingHorizontal: 20, marginBottom: 10 }}>
                {/* 前任 */}
                {iterationLinks.predecessor && (
                  <TouchableOpacity
                    onPress={() => {
                      navigation.push("AddItem", {
                        item: iterationLinks.predecessor,
                        categoryTitle: "前任",
                        onSave: route.params?.onSave,
                        onDelete: route.params?.onDelete,
                      });
                    }}
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      backgroundColor: '#F8F8FA', borderRadius: 14,
                      padding: 12, marginBottom: 8,
                    }}
                  >
                    {iterationLinks.predecessor.image ? (
                      <Image
                        source={{ uri: iterationLinks.predecessor.image }}
                        style={{ width: 36, height: 36, borderRadius: 8, marginRight: 10 }}
                      />
                    ) : (
                      <View style={{
                        width: 36, height: 36, borderRadius: 8, marginRight: 10,
                        backgroundColor: '#EFEFEF', justifyContent: 'center', alignItems: 'center',
                      }}>
                        <Ionicons name="arrow-back" size={16} color="#999" />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 11, color: '#8E8E93', marginBottom: 2 }}>前任</Text>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: '#1C1C1E' }} numberOfLines={1}>
                        {iterationLinks.predecessor.title}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                  </TouchableOpacity>
                )}
                {/* 继任 */}
                {iterationLinks.successor && (
                  <TouchableOpacity
                    onPress={() => {
                      navigation.push("AddItem", {
                        item: iterationLinks.successor,
                        categoryTitle: "继任",
                        onSave: route.params?.onSave,
                        onDelete: route.params?.onDelete,
                      });
                    }}
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      backgroundColor: '#F8F8FA', borderRadius: 14,
                      padding: 12,
                    }}
                  >
                    {iterationLinks.successor.image ? (
                      <Image
                        source={{ uri: iterationLinks.successor.image }}
                        style={{ width: 36, height: 36, borderRadius: 8, marginRight: 10 }}
                      />
                    ) : (
                      <View style={{
                        width: 36, height: 36, borderRadius: 8, marginRight: 10,
                        backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center',
                      }}>
                        <Ionicons name="arrow-forward" size={16} color="#4CAF50" />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 11, color: '#8E8E93', marginBottom: 2 }}>继任</Text>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: '#1C1C1E' }} numberOfLines={1}>
                        {iterationLinks.successor.title}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* 4. 基本信息 (Details Section) */}
            {renderDetailsSection()}
            {/* 5. 传记 (Biography) - Only in Standard Mode */}
            {status !== "待购买" && (
              <View style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 20 }}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 15,
                  }}
                >
                  <Text style={[styles.sectionHeading, { marginBottom: 0 }]}>
                    实体小记
                  </Text>
                  <TouchableOpacity onPress={goToAddBio}>
                    <Ionicons
                      name="add-circle-outline"
                      size={24}
                      color={COLORS.accent}
                    />
                  </TouchableOpacity>
                </View>

                {/* 行动记录聚合卡片 */}
                {habitDetails.length > 0 && (
                  <View
                    style={{
                      backgroundColor: "#F8F9FA",
                      borderRadius: 14,
                      marginBottom: 14,
                      overflow: "hidden",
                      borderWidth: 1,
                      borderColor: "#EFEFEF",
                    }}
                  >
                    {/* 文件夹头部 */}
                    <TouchableOpacity
                      onPress={() => setShowActionLogs(!showActionLogs)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        padding: 14,
                      }}
                    >
                      <View
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          backgroundColor: "#E8F5E9",
                          justifyContent: "center",
                          alignItems: "center",
                          marginRight: 10,
                        }}
                      >
                        <Ionicons name="fitness" size={18} color="#4CAF50" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontSize: 15,
                            fontWeight: "600",
                            color: "#333",
                          }}
                        >
                          行动记录
                        </Text>
                        <Text
                          style={{ fontSize: 12, color: "#999", marginTop: 2 }}
                        >
                          {habitDetails.length} 个关联行动
                          {habitDetails.reduce((acc, h) => {
                            const s = h.totalValue > 0 ? ` · ${h.totalValue}${h.unit}` : '';
                            return acc + (acc ? '' : '') + s;
                          }, '')}
                        </Text>
                      </View>
                      <Ionicons
                        name={showActionLogs ? "chevron-up" : "chevron-down"}
                        size={18}
                        color="#999"
                      />
                    </TouchableOpacity>

                    {/* 展开的行动列表 - 按习惯分组 */}
                    {showActionLogs && (
                      <View style={{ paddingHorizontal: 14, paddingBottom: 10 }}>
                        {habitDetails.map((habit) => (
                          <View key={habit.habitId} style={{ marginBottom: 8 }}>
                            {/* 习惯汇总卡片 */}
                            <TouchableOpacity
                              onPress={() => setExpandedHabit(
                                expandedHabit === habit.habitId ? null : habit.habitId
                              )}
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                backgroundColor: "#FFF",
                                borderRadius: 10,
                                padding: 12,
                                borderWidth: 1,
                                borderColor: expandedHabit === habit.habitId ? '#4CAF5040' : '#F0F0F0',
                              }}
                            >
                              <View style={{
                                width: 8, height: 8, borderRadius: 4,
                                backgroundColor: '#4CAF50',
                                marginRight: 10,
                              }} />
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#333' }}>
                                  {habit.habitTitle}
                                </Text>
                                <Text style={{ fontSize: 12, color: '#999', marginTop: 2 }}>
                                  共 {habit.totalCount} 次
                                  {habit.totalValue > 0 ? ` · 累计 ${habit.totalValue} ${habit.unit}` : ''}
                                </Text>
                              </View>
                              <Ionicons
                                name={expandedHabit === habit.habitId ? "chevron-up" : "chevron-forward"}
                                size={16}
                                color="#CCC"
                              />
                            </TouchableOpacity>

                            {/* 展开的每日明细 */}
                            {expandedHabit === habit.habitId && habit.logs.length > 0 && (
                              <View style={{
                                marginTop: 4,
                                marginLeft: 18,
                                borderLeftWidth: 1.5,
                                borderLeftColor: '#E0E0E0',
                                paddingLeft: 12,
                              }}>
                                {habit.logs.slice(0, 30).map((log, idx) => (
                                  <View
                                    key={`${log.date}-${idx}`}
                                    style={{
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      paddingVertical: 6,
                                      borderBottomWidth: idx < habit.logs.length - 1 ? 0.5 : 0,
                                      borderBottomColor: '#F0F0F0',
                                    }}
                                  >
                                    <View style={{
                                      width: 6, height: 6, borderRadius: 3,
                                      backgroundColor: '#4CAF50',
                                      marginLeft: -15.5,
                                      marginRight: 10,
                                    }} />
                                    <Text style={{ fontSize: 12, color: '#999', width: 80 }}>
                                      {log.date}
                                    </Text>
                                    {log.value ? (
                                      <View style={{
                                        backgroundColor: '#E8F5E9',
                                        paddingHorizontal: 8,
                                        paddingVertical: 2,
                                        borderRadius: 8,
                                      }}>
                                        <Text style={{ fontSize: 12, color: '#4CAF50', fontWeight: '600' }}>
                                          {log.value} {log.unit}
                                        </Text>
                                      </View>
                                    ) : (
                                      <Text style={{ fontSize: 12, color: '#CCC' }}>✓</Text>
                                    )}
                                  </View>
                                ))}
                                {habit.logs.length > 30 && (
                                  <Text style={{ fontSize: 11, color: '#BBB', paddingVertical: 6, textAlign: 'center' }}>
                                    仅显示最近 30 条记录
                                  </Text>
                                )}
                              </View>
                            )}
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                )}

                {combinedNotes.length === 0 ? (
                  <View style={styles.emptyBio}>
                    <Text style={styles.emptyBioText}>
                      还没有记录，去写下关于它的故事吧~
                    </Text>
                  </View>
                ) : (
                  combinedNotes.map((noteItem) => (
                    <TouchableOpacity
                      key={noteItem.id}
                      style={{
                        flexDirection: "row",
                        padding: 12,
                        backgroundColor: "#FFF",
                        borderRadius: 10,
                        marginBottom: 10,
                        borderWidth: 1,
                        borderColor: "#EEE",
                        // Shadow style
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 1 },
                        shadowOpacity: 0.05,
                        shadowRadius: 2,
                        elevation: 1,
                      }}
                      onPress={() => goToEditBio(noteItem)}
                    >
                      {/* Icon Column */}
                      <View style={{ marginRight: 10, marginTop: 2 }}>
                        <Ionicons
                          name={
                            noteItem.source === "auto"
                              ? "time-outline"
                              : "document-text-outline"
                          }
                          size={18}
                          color={
                            noteItem.source === "auto"
                              ? COLORS.secondaryText
                              : COLORS.accent
                          }
                        />
                      </View>

                      {/* Content Column */}
                      <View style={{ flex: 1 }}>
                        {/* Header Row: Title/Date */}
                        <View
                          style={{
                            flexDirection: "row",
                            justifyContent: "space-between",
                            marginBottom: 4,
                          }}
                        >
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              flex: 1,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 15,
                                fontWeight: "600",
                                color: COLORS.primaryText,
                                marginRight: 6,
                              }}
                              numberOfLines={1}
                            >
                              {noteItem.title || "实体小记"}
                            </Text>
                            {noteItem.source === "auto" && (
                              <View
                                style={{
                                  backgroundColor: "#F0F0F0",
                                  paddingHorizontal: 4,
                                  borderRadius: 3,
                                }}
                              >
                                <Text style={{ fontSize: 10, color: "#999" }}>
                                  自动
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text
                            style={{ fontSize: 12, color: COLORS.secondaryText }}
                          >
                            {noteItem.date}
                          </Text>
                        </View>

                        {/* Content */}
                        <Text
                          style={{ fontSize: 14, color: "#666", lineHeight: 20 }}
                          numberOfLines={3}
                        >
                          {noteItem.content}
                        </Text>

                        {/* Images (Preserve existing image logic) */}
                        {noteItem.images &&
                          Array.isArray(noteItem.images) &&
                          noteItem.images.length > 0 && (
                            <ScrollView
                              horizontal
                              showsHorizontalScrollIndicator={false}
                              style={{ marginTop: 8 }}
                            >
                              {noteItem.images.map((img, idx) => (
                                <Image
                                  key={idx}
                                  source={{ uri: img }}
                                  style={{
                                    width: 60,
                                    height: 60,
                                    borderRadius: 6,
                                    marginRight: 8,
                                    backgroundColor: "#FAFAFA",
                                  }}
                                />
                              ))}
                            </ScrollView>
                          )}
                      </View>
                    </TouchableOpacity>
                  ))
                )
                }
              </View >
            )}

            {/* 6. Delete Button */}
            {
              item && (
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={handleDelete}
                >
                  <Text style={styles.deleteButtonText}>删除实体</Text>
                </TouchableOpacity>
              )
            }

            {/* End of Main White Card Wrapper */}
          </View>
        </ScrollView>

        {/* --- 可复用选项选择器 --- */}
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
              // 使用时间戳确保文件名唯一，避免覆盖
              const timestamp = Date.now();
              const originalFilename = croppedUri.split("/").pop();
              const extension = originalFilename.split(".").pop() || "jpg";
              const uniqueFilename = `item_${timestamp}.${extension}`;
              const permanentPath = FileSystem.documentDirectory + uniqueFilename;

              // 复制到持久化目录
              await FileSystem.copyAsync({
                from: croppedUri,
                to: permanentPath,
              });

              // 验证文件确实存在
              const fileInfo = await FileSystem.getInfoAsync(permanentPath);
              if (fileInfo.exists) {
                setImage(permanentPath);

              } else {
                throw new Error("文件复制后不存在");
              }
            } catch (e) {
              console.error("Save image failed", e);
              // 不再使用临时路径作为 fallback，而是提示用户重试
              Alert.alert("保存失败", "图片保存失败，请重新选择图片");
            }
            setIsCropModalVisible(false);
          }}
        />
        {/* Category Picker Modal */}
        <Modal
          visible={isCategoryPickerVisible}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setCategoryPickerVisible(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
              justifyContent: "flex-end",
            }}
          >
            <View
              style={{
                backgroundColor: "#FFF",
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 20,
                maxHeight: "50%",
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "bold",
                  marginBottom: 15,
                  textAlign: "center",
                }}
              >
                归入分类
              </Text>
              <FlatList
                data={categories}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={{
                      padding: 15,
                      borderBottomWidth: 1,
                      borderBottomColor: "#EEE",
                    }}
                    onPress={() => {
                      setSelectedCategory(item.id);
                      setCategoryPickerVisible(false);
                      setStatus("正在使用"); // Commit status change
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Text style={{ fontSize: 24, marginRight: 10 }}>
                        {item.icon}
                      </Text>
                      <Text style={{ fontSize: 16 }}>{item.title}</Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
              <TouchableOpacity
                style={{ padding: 15, marginTop: 10, alignItems: "center" }}
                onPress={() => setCategoryPickerVisible(false)}
              >
                <Text style={{ color: COLORS.secondaryText }}>取消</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <CustomCalendarModal
          visible={isCalendarVisible}
          onClose={() => {
            setIsCalendarVisible(false);
            setEditingDatePropIndex(null);
          }}
          onDateSelect={(selectedDate) => {
            // 将选中的日期写回对应的 basicProperty
            if (editingDatePropIndex !== null) {
              setBasicProperties((prev) => {
                const arr = [...prev];
                arr[editingDatePropIndex] = {
                  ...arr[editingDatePropIndex],
                  value: selectedDate,
                };
                return arr;
              });
            }
            setIsCalendarVisible(false);
            setEditingDatePropIndex(null);
          }}
          selectedDate={
            editingDatePropIndex !== null
              ? basicProperties[editingDatePropIndex]?.value || ""
              : ""
          }
          title="选择日期"
        />

        {/* 告别反思 Modal — 悬浮卡片 */}
        <Modal
          visible={showFarewellModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowFarewellModal(false)}
        >
          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.5)',
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 28,
            }}
            activeOpacity={1}
            onPress={() => setShowFarewellModal(false)}
          >
            <TouchableOpacity activeOpacity={1} onPress={() => { }}>
              <View
                style={{
                  backgroundColor: '#FFF',
                  borderRadius: 24,
                  paddingHorizontal: 24,
                  paddingTop: 28,
                  paddingBottom: 28,
                  width: '100%',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.15,
                  shadowRadius: 24,
                  elevation: 10,
                }}
              >
                {/* 标题区域 */}
                <View style={{ alignItems: 'center', marginBottom: 20 }}>
                  <Text style={{ fontSize: 36, marginBottom: 10 }}>🍂</Text>
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: '700',
                      color: '#1C1C1E',
                      marginBottom: 6,
                    }}
                  >
                    和它道个别
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      color: '#8E8E93',
                      textAlign: 'center',
                      lineHeight: 20,
                    }}
                  >
                    留下最后一笔记录吧
                  </Text>
                </View>

                {/* 反思输入框 */}
                <TextInput
                  style={{
                    backgroundColor: '#F8F8FA',
                    borderRadius: 16,
                    padding: 16,
                    fontSize: 15,
                    color: '#1C1C1E',
                    minHeight: 90,
                    textAlignVertical: 'top',
                    marginBottom: 12,
                  }}
                  placeholder="可以留空，也可以写下你的感悟..."
                  placeholderTextColor="#C7C7CC"
                  multiline
                  value={farewellReflection}
                  onChangeText={setFarewellReflection}
                />

                {/* 照片区域 */}
                <View style={{ flexDirection: 'row', marginBottom: 20, gap: 8, flexWrap: 'wrap' }}>
                  {/* 已选照片预览 */}
                  {farewellImages.map((uri, idx) => (
                    <View key={idx} style={{ position: 'relative' }}>
                      <Image
                        source={{ uri }}
                        style={{ width: 60, height: 60, borderRadius: 10 }}
                      />
                      <TouchableOpacity
                        onPress={() => setFarewellImages(prev => prev.filter((_, i) => i !== idx))}
                        style={{
                          position: 'absolute', top: -6, right: -6,
                          width: 20, height: 20, borderRadius: 10,
                          backgroundColor: '#FF3B30', justifyContent: 'center', alignItems: 'center',
                        }}
                      >
                        <Ionicons name="close" size={12} color="#FFF" />
                      </TouchableOpacity>
                    </View>
                  ))}
                  {/* 添加照片按钮 — 复用 handleAddImage */}
                  <TouchableOpacity
                    onPress={() => handleAddImage((uri) => setFarewellImages(prev => [...prev, uri]))}
                    style={{
                      width: 60, height: 60, borderRadius: 10,
                      backgroundColor: '#F5F5F7',
                      justifyContent: 'center', alignItems: 'center',
                      borderWidth: 1.5, borderColor: '#E5E5EA', borderStyle: 'dashed',
                    }}
                  >
                    <Ionicons name="camera-outline" size={22} color="#8E8E93" />
                  </TouchableOpacity>
                </View>

                {/* 按钮区域 */}
                <View style={{ gap: 10 }}>
                  {/* 告别并迭代按钮 */}
                  {item?.id && (
                    <TouchableOpacity
                      onPress={handleFarewellAndIterate}
                      style={{
                        backgroundColor: '#1C1C1E',
                        borderRadius: 14,
                        paddingVertical: 14,
                        alignItems: 'center',
                        flexDirection: 'row',
                        justifyContent: 'center',
                        gap: 8,
                      }}
                    >
                      <Ionicons name="repeat" size={17} color="#FFF" />
                      <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '600' }}>
                        告别并迭代
                      </Text>
                    </TouchableOpacity>
                  )}

                  {/* 仅告别按钮 */}
                  <TouchableOpacity
                    onPress={handleConfirmFarewell}
                    style={{
                      backgroundColor: '#F5F5F7',
                      borderRadius: 14,
                      paddingVertical: 14,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: '#8E8E93', fontSize: 15, fontWeight: '500' }}>
                      仅告别
                    </Text>
                  </TouchableOpacity>

                  {/* 取消按钮 */}
                  <TouchableOpacity
                    onPress={() => {
                      setShowFarewellModal(false);
                      setFarewellReflection('');
                      setFarewellImages([]);
                    }}
                    style={{ paddingVertical: 8, alignItems: 'center' }}
                  >
                    <Text style={{ color: '#C7C7CC', fontSize: 13 }}>取消</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    </View >
  );
}

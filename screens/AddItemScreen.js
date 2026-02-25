import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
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
  SafeAreaView,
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
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from "expo-file-system/legacy";
import { captureRef } from "react-native-view-shot";
import { calculateItemMetrics } from "../utils/itemHelper";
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
  getDetailTemplates,
  insertDetailTemplate,
  deleteDetailTemplate,
  getItemActionLogs,
  getItemActionStats,
} from "../database";
import CustomCalendarModal from "./components/CustomCalendarModal";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const COLORS = {
  background: "#F4F5F9",
  inputBg: "#FFF",
  border: "#E0E0E0",
  primaryText: "#4A4A4A",
  secondaryText: "#8D9EA5",
  accent: "#9AADBC",
  delete: "#D4A5A5",
  highlight: "#D9C8B0",
};

const ImageCropModal = ({ visible, imageUri, onClose, onConfirm }) => {
  const screenWidth = Dimensions.get("window").width;
  const cropSize = screenWidth; // Full width square crop

  // Ref to capture the crop view
  const viewRef = React.useRef();

  // Animated Values
  const scale = React.useRef(new Animated.Value(1)).current;
  const translateX = React.useRef(new Animated.Value(0)).current;
  const translateY = React.useRef(new Animated.Value(0)).current;

  // Gesture State references for continuity
  const gestureValues = React.useRef({
    scale: 1,
    lastScale: 1,
    x: 0,
    y: 0,
    lastX: 0,
    lastY: 0,
    initialDistance: 0,
  });

  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [initialRenderSize, setInitialRenderSize] = useState({
    width: cropSize,
    height: cropSize,
  });

  useEffect(() => {
    if (imageUri) {
      Image.getSize(imageUri, (w, h) => {
        setImageSize({ width: w, height: h });
        // Calculate initial fit dimensions (contain)
        const aspectRatio = w / h;
        let initW = cropSize;
        let initH = cropSize;
        if (aspectRatio > 1) {
          initW = cropSize;
          initH = cropSize / aspectRatio;
        } else {
          initH = cropSize;
          initW = cropSize * aspectRatio;
        }
        setInitialRenderSize({ width: initW, height: initH });

        // Reset transforms
        scale.setValue(1);
        translateX.setValue(0);
        translateY.setValue(0);
        gestureValues.current = {
          scale: 1,
          lastScale: 1,
          x: 0,
          y: 0,
          lastX: 0,
          lastY: 0,
          initialDistance: 0,
        };
      });
    }
  }, [imageUri]);

  const calcDistance = (x1, y1, x2, y2) => {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const panResponder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        if (evt.nativeEvent.touches.length === 2) {
          const t1 = evt.nativeEvent.touches[0];
          const t2 = evt.nativeEvent.touches[1];
          gestureValues.current.initialDistance = calcDistance(
            t1.pageX,
            t1.pageY,
            t2.pageX,
            t2.pageY,
          );
        }
      },
      onPanResponderMove: (evt, gestureState) => {
        if (evt.nativeEvent.touches.length === 1) {
          // Pan
          const newX = gestureValues.current.lastX + gestureState.dx;
          const newY = gestureValues.current.lastY + gestureState.dy;
          gestureValues.current.x = newX;
          gestureValues.current.y = newY;
          translateX.setValue(newX);
          translateY.setValue(newY);
        } else if (evt.nativeEvent.touches.length === 2) {
          // Pinch
          const t1 = evt.nativeEvent.touches[0];
          const t2 = evt.nativeEvent.touches[1];
          const dist = calcDistance(t1.pageX, t1.pageY, t2.pageX, t2.pageY);
          if (gestureValues.current.initialDistance > 0) {
            const factor = dist / gestureValues.current.initialDistance;
            const newScale = gestureValues.current.lastScale * factor;
            // Limit minimum scale generally, but allow some freedom
            const constrainedScale = Math.max(0.1, newScale);
            gestureValues.current.scale = constrainedScale;
            scale.setValue(constrainedScale);
          }
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        // If single finger pan ended
        if (evt.nativeEvent.touches.length === 0) {
          gestureValues.current.lastX = gestureValues.current.x;
          gestureValues.current.lastY = gestureValues.current.y;
          gestureValues.current.lastScale = gestureValues.current.scale;
        }
      },
      onPanResponderTerminate: () => {
        // Usually commit
      },
    }),
  ).current;

  if (!imageUri) return null;

  const handleConfirm = async () => {
    try {
      const resultUri = await captureRef(viewRef, {
        format: "jpg",
        quality: 0.9,
        result: "tmpfile",
      });
      onConfirm(resultUri);
    } catch (error) {
      console.log("Crop failed", error);
      Alert.alert("裁剪失败", "请重试");
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#000" }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            padding: 16,
            zIndex: 10,
          }}
        >
          <TouchableOpacity onPress={onClose}>
            <Text style={{ color: "#FFF", fontSize: 18 }}>取消</Text>
          </TouchableOpacity>
          <Text style={{ color: "#FFF", fontSize: 18, fontWeight: "bold" }}>
            自由裁剪
          </Text>
          <TouchableOpacity onPress={handleConfirm}>
            <Text style={{ color: "#FFD700", fontSize: 18 }}>完成</Text>
          </TouchableOpacity>
        </View>

        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          {/* The Capture Container */}
          <View
            ref={viewRef}
            style={{
              width: cropSize,
              height: cropSize,
              overflow: "hidden",
              backgroundColor: "#FFF",
            }}
            {...panResponder.panHandlers}
          >
            <Animated.Image
              source={{ uri: imageUri }}
              style={{
                width: initialRenderSize.width,
                height: initialRenderSize.height,
                // Center initially
                marginLeft: (cropSize - initialRenderSize.width) / 2,
                marginTop: (cropSize - initialRenderSize.height) / 2,
                transform: [
                  { translateX: translateX },
                  { translateY: translateY },
                  { scale: scale },
                ],
              }}
              resizeMode="contain"
            />
          </View>
          <Text style={{ color: "#999", marginTop: 20 }}>
            单指拖动，双指缩放
          </Text>
        </View>
      </SafeAreaView>
    </Modal>
  );
};
// ==========================================
// 自定义字段区块组件 (Custom Field Block)
// 每个字段区块包含：标题 + 删除按钮 + 标签选择 + 文本输入
// ==========================================
const CustomFieldBlock = React.memo(
  ({ field, fieldIndex, presetTags, onUpdate, onDelete, isEditing }) => {
    // 合并模板预设和已选标签，确保显示完整
    const visibleTags = React.useMemo(() => {
      const tags = [...presetTags];
      field.tags.forEach((t) => {
        if (!tags.includes(t)) tags.push(t);
      });
      return tags;
    }, [presetTags, field.tags]);

    // 切换标签选中状态
    const handleToggleTag = (tag) => {
      const isSelected = field.tags.includes(tag);
      const newTags = isSelected
        ? field.tags.filter((t) => t !== tag)
        : [...field.tags, tag];
      onUpdate({ ...field, tags: newTags });
    };

    // 添加自定义标签
    const handleAddCustomTag = () => {
      Alert.prompt(
        "新建标签",
        "请输入标签名称",
        [
          { text: "取消", style: "cancel" },
          {
            text: "添加",
            onPress: (text) => {
              const newTag = text?.trim();
              if (newTag) {
                const formatted = newTag.startsWith("#")
                  ? newTag
                  : `#${newTag}`;
                onUpdate({ ...field, tags: [...field.tags, formatted] });
              }
            },
          },
        ],
        "plain-text",
      );
    };

    // 确认删除区块
    const handleDelete = () => {
      Alert.alert("删除区块", `确定要删除“${field.title}”吗？`, [
        { text: "取消", style: "cancel" },
        { text: "删除", style: "destructive", onPress: onDelete },
      ]);
    };

    return (
      <View style={fieldBlockStyles.container}>
        {/* 标题行：标题 + 删除按钮 */}
        <View style={fieldBlockStyles.headerRow}>
          <Text style={fieldBlockStyles.title}>{field.title}</Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <TouchableOpacity
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginRight: isEditing ? 12 : 0,
              }}
              onPress={handleAddCustomTag}
            >
              <Text
                style={{
                  color: "#D69F3A",
                  fontSize: 16,
                  marginRight: 2,
                  fontWeight: "500",
                }}
              >
                +
              </Text>
              <Text
                style={{ color: "#D69F3A", fontSize: 13, fontWeight: "500" }}
              >
                添加
              </Text>
            </TouchableOpacity>
            {isEditing && (
              <TouchableOpacity
                onPress={handleDelete}
                style={fieldBlockStyles.deleteBtn}
              >
                <Ionicons name="close-circle" size={18} color="#C7C7CC" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* 标签选择区 */}
        <View style={fieldBlockStyles.tagContainer}>
          {visibleTags.map((tag) => {
            const isSelected = field.tags.includes(tag);
            return (
              <TouchableOpacity
                key={tag}
                style={[
                  fieldBlockStyles.tag,
                  isSelected && fieldBlockStyles.tagSelected,
                ]}
                onPress={() => handleToggleTag(tag)}
              >
                <Text
                  style={[
                    fieldBlockStyles.tagText,
                    isSelected && fieldBlockStyles.tagTextSelected,
                  ]}
                >
                  {tag}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 文本输入框 */}
        <TextInput
          style={fieldBlockStyles.input}
          placeholder="补充更多想法..."
          placeholderTextColor={COLORS.secondaryText + "80"}
          value={field.content}
          onChangeText={(text) => onUpdate({ ...field, content: text })}
          multiline
          numberOfLines={2}
        />
      </View>
    );
  },
);

// CustomFieldBlock 専用样式
const fieldBlockStyles = StyleSheet.create({
  container: {
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    paddingBottom: 5,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 12,
    color: "#A0A0A0",
    marginBottom: 8,
    fontWeight: "500",
  },
  deleteBtn: {
    padding: 4,
  },
  tagContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 10,
    gap: 8,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#EFEFEF",
  },
  tagSelected: {
    borderColor: "#D69F3A",
    backgroundColor: "#FFFDF5",
  },
  addTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderStyle: "dashed",
  },
  tagText: {
    fontSize: 12,
    color: "#A0A0A0",
  },
  tagTextSelected: {
    color: "#D69F3A",
    fontWeight: "600",
  },
  input: {
    fontSize: 15,
    color: COLORS.primaryText,
    padding: 10,
    backgroundColor: "#FAFAFA",
    borderRadius: 10,
    textAlignVertical: "top",
    minHeight: 60,
  },
});

export default function AddItemScreen({ route, navigation }) {
  const { onSave, onDelete, item, categoryTitle } = route.params || {};
  const initialStatus = item?.status;

  const [isBasicInfoExpanded, setIsBasicInfoExpanded] = useState(!item);
  const [isBasicInfoEditing, setIsBasicInfoEditing] = useState(false); // 控制详细信息网格的编辑模式

  const [name, setName] = useState(item?.title || "");
  const [subtitle, setSubtitle] = useState(item?.subtitle || "");
  const [image, setImage] = useState(item?.image || null);

  const [basicProperties, setBasicProperties] = useState(() => {
    if (item?.basicProperties && item.basicProperties.length > 0)
      return item.basicProperties;
    return [];
  });

  const [date, setDate] = useState(item?.date || "");
  const [price, setPrice] = useState(item?.price || "");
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
  // statusHistory format: [{ status: '冷落期', date: '2023-01-01' }, { status: '正在使用', date: '2023-05-01' }, ...]
  const [statusHistory, setStatusHistory] = useState(item?.statusHistory || []);
  const [dailyCost, setDailyCost] = useState(null);
  const [heldDays, setHeldDays] = useState(null); // 新增：持有天数
  const [biography, setBiography] = useState(item?.biography || []);
  const [autoLogs, setAutoLogs] = useState([]); // Auto-generated logs
  // 行动小记系统
  const [actionLogs, setActionLogs] = useState([]);
  const [actionStats, setActionStats] = useState({
    totalCount: 0,
    unitSums: {},
  });
  const [showActionLogs, setShowActionLogs] = useState(false);

  useEffect(() => {
    if (item?.id) {
      getItemLogs(item.id).then((logs) => setAutoLogs(logs || []));
      // 加载行动小记
      getItemActionLogs(item.id).then((logs) => setActionLogs(logs || []));
      getItemActionStats(item.id).then((stats) =>
        setActionStats(stats || { totalCount: 0, unitSums: {} }),
      );
    }
  }, [item?.id]);

  // 新增：日记提及
  const [mentionedDiaries, setMentionedDiaries] = useState([]);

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
      }
    }, [item?.id]),
  );

  // Refs for form data to access in stable handleSubmit without re-running effect
  const nameRef = React.useRef(name);
  const dateRef = React.useRef(date);
  const priceRef = React.useRef(price);
  const statusRef = React.useRef(status);
  const biographyRef = React.useRef(biography);
  const imageRef = React.useRef(image);
  const statusHistoryRef = React.useRef(statusHistory);
  const customFieldsRef = React.useRef(customFields);
  const basicPropertiesRef = React.useRef(basicProperties);
  const selectedCategoryRef = React.useRef(selectedCategory);

  // Sync refs
  useEffect(() => {
    nameRef.current = name;
  }, [name]);
  useEffect(() => {
    dateRef.current = date;
  }, [date]);
  useEffect(() => {
    priceRef.current = price;
  }, [price]);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  useEffect(() => {
    biographyRef.current = biography;
  }, [biography]);
  useEffect(() => {
    selectedCategoryRef.current = selectedCategory;
  }, [selectedCategory]);
  useEffect(() => {
    imageRef.current = image;
  }, [image]);
  useEffect(() => {
    statusHistoryRef.current = statusHistory;
  }, [statusHistory]);
  useEffect(() => {
    customFieldsRef.current = customFields;
  }, [customFields]);
  useEffect(() => {
    basicPropertiesRef.current = basicProperties;
  }, [basicProperties]);

  useEffect(() => {
    // 只要有日期就计算持有天数，有价格才计算成本
    if (date) calculateHoldingCost(price, date);
    else {
      setDailyCost(null);
      setHeldDays(null);
    }
  }, [price, date]);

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
      subtitle: subtitle,
      image: imageRef.current,
      date: dateRef.current,
      price: priceRef.current,
      status: statusRef.current,
      biography: biographyRef.current,
      statusHistory: statusHistoryRef.current,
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
  }, [item, onSave, isCoolingOffEnabled, coolingOffDate]);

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

  // --- Header Configuration ---
  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: "编辑实体",
      headerTitleAlign: "center",
      headerTitleStyle: {
        fontSize: 18,
        fontWeight: "600",
        color: "#1C1C1E",
      },
      headerLeft: () => (
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{ padding: 8, marginLeft: 8 }}
        >
          <Ionicons name="arrow-back" size={24} color="#1C1C1E" />
        </TouchableOpacity>
      ),
      headerRight: () => (
        <TouchableOpacity
          onPress={() => setIsBasicInfoEditing(!isBasicInfoEditing)}
          style={{ padding: 8, marginRight: 8 }}
        >
          <Ionicons
            name={isBasicInfoEditing ? "checkmark-circle" : "create-outline"}
            size={24}
            color={isBasicInfoEditing ? COLORS.primary : "#1C1C1E"}
          />
        </TouchableOpacity>
      ),
      headerShadowVisible: false,
      headerStyle: { backgroundColor: COLORS.background },
    });
  }, [navigation, item, isBasicInfoEditing]);

  const calculateHoldingCost = (priceVal, dateVal) => {
    const { heldDays: days, dailyCost: cost } = calculateItemMetrics(
      priceVal,
      dateVal,
      statusHistory,
      status,
    );
    setHeldDays(days);
    setDailyCost(cost);
  };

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

  const handleAddImage = () => {
    Alert.alert("上传照片", "请选择方式", [
      { text: "拍摄", onPress: takePhoto },
      { text: "从相册选择", onPress: pickImage },
      { text: "取消", style: "cancel" },
    ]);
  };

  const toggleBasicInfo = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsBasicInfoExpanded(!isBasicInfoExpanded);
  };

  const handleStatusChange = (newStatus) => {
    // 1. Farewell Logic (告别)
    if (newStatus === "告别") {
      if (status === "告别") return; // Already in farewell

      const today = new Date().toISOString().split("T")[0];
      Alert.prompt(
        "确认告别?",
        "真的不再使用该实体了吗？\n请确认告别的时间：",
        [
          { text: "取消", style: "cancel" },
          {
            text: "确认告别",
            onPress: (dateText) => {
              // Update Status & History
              setStatus("告别");
              setStatusHistory((prev) => [
                ...prev,
                { status: "告别", date: dateText },
              ]);

              // Invite to Bio
              setTimeout(() => {
                Alert.alert(
                  "👋 告别时刻",
                  "已确认告别，是否要最后记录下该实体最后的模样?",
                  [
                    { text: "否", style: "cancel" },
                    { text: "去记录", onPress: goToAddBio },
                  ],
                );
              }, 500);
            },
          },
        ],
        "plain-text",
        today,
      );
      return;
    }

    // 2. Tracked Switch Logic (In Use <-> Dusty)
    // If switching between tracked statuses (Dusty <-> In Use)
    const isTrackedSwitch =
      (newStatus === "冷落期" && status === "正在使用") ||
      (newStatus === "正在使用" && status === "冷落期");

    if (isTrackedSwitch) {
      const today = new Date().toISOString().split("T")[0];
      const promptTitle = newStatus === "冷落期" ? "进入落灰期" : "再次使用";
      const promptMessage =
        newStatus === "冷落期"
          ? "请填写开始落灰的时间"
          : "请填写再次开始使用的时间";

      Alert.prompt(
        promptTitle,
        promptMessage,
        [
          { text: "取消", style: "cancel" },
          {
            text: "确定",
            onPress: (dateText) => {
              setStatus(newStatus);
              setStatusHistory((prev) => [
                ...prev,
                { status: newStatus, date: dateText },
              ]);
            },
          },
        ],
        "plain-text",
        today,
      );
      return;
    }

    // 3. Fallback for other cases (e.g. initial set or non-tracked switches if any)
    if (newStatus !== status) {
      setStatus(newStatus);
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
          // Existing Item: Save as Diary + Link
          if (item?.id) {
            // Existing Item: Save as Thought (Node) + Link to Item
            try {
              const thoughtId = await insertThought(
                newBioItem.title || "实体小记",
                newBioItem.content,
                newBioItem.date,
                newBioItem.images,
              );
              // Explicit Link: Thought -> Item
              await createLink(thoughtId, "thought", item.id, "item_manual");

              // Refresh
              const mentions = await getBacklinks(item.id);
              setMentionedDiaries(mentions);
            } catch (e) {
              console.error("Failed to add thought note", e);
              Alert.alert("保存失败", "无法创建记录");
            }
          }
        } else {
          // New Item (Draft): Local State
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F4F5F9" }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        {/* --- Main White Card Wrapper --- */}
        <View
          style={{
            flex: 1,
            backgroundColor: "#FFF",
            borderTopLeftRadius: 36,
            borderTopRightRadius: 36,
            paddingTop: 32, // Padding at the top of the white card
            paddingBottom: 40,
            marginTop: 10, // A slight gap below the navigation header
          }}
        >
          {/* 1. 实体名称与标签 (Title & Tags) */}
          <View
            style={{
              alignItems: "center",
              paddingHorizontal: 20,
              marginBottom: 24, // Margin before the image
            }}
          >
            <TextInput
              style={{
                fontSize: 32,
                fontFamily: "NotoSerifSC_700Bold",
                color: "#1C1C1E",
                textAlign: "center",
                marginBottom: 12, // Space between title and tags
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
                  marginTop: 4,
                }}
              >
                <TextInput
                  style={{
                    fontSize: 13,
                    color: "#8E8E93", // Gray color as requested
                    fontFamily: "NotoSerifSC_400Regular",
                    textAlign: "center",
                    padding: 4,
                    minWidth: 100,
                    borderBottomWidth: isBasicInfoEditing ? 1 : 0,
                    borderBottomColor: "#EFEFEF",
                  }}
                  placeholder="添加副标题/备注..."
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
              onPress={handleAddImage}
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
          <View style={[{ marginBottom: 20, paddingHorizontal: 20 }]}>
            <Text
              style={{
                fontSize: 14, // 统一的标题字号
                color: "#666", // 统一的标题颜色
                fontWeight: "600", // 统一的标题字重
                marginBottom: 10, // 与其他模块间距对齐
              }}
            >
              实体状态
            </Text>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              {initialStatus === "待购买" || status === "待购买"
                ? // Wishlist Mode
                  [
                    {
                      key: "待购买",
                      icon: "🛒",
                      label: "未购买",
                      color: "#F9F9F9",
                      activeColor: "#FFFDF5",
                      borderColor: "#FFE082",
                    },
                    {
                      key: "已购买",
                      icon: "✅",
                      label: "已购买",
                      color: "#F9F9F9",
                      activeColor: "#F0F8F1",
                      borderColor: "#81C784",
                    },
                  ].map((option) => (
                    <TouchableOpacity
                      key={option.key}
                      style={[
                        {
                          flex: 1,
                          alignItems: "center",
                          justifyContent: "center",
                          paddingVertical: 10, // 原为 14，已缩小
                          borderRadius: 20,
                          backgroundColor:
                            status === option.key
                              ? option.activeColor
                              : option.color,
                          borderWidth: 1,
                          borderColor:
                            status === option.key
                              ? option.borderColor
                              : "transparent",
                        },
                      ]}
                      onPress={() => {
                        if (option.key === "已购买") {
                          if (!date) {
                            setDate(new Date().toISOString().split("T")[0]);
                          }
                          setCategoryPickerVisible(true);
                        } else {
                          setStatus("待购买");
                        }
                      }}
                    >
                      <Text style={{ fontSize: 20, marginBottom: 4 }}>
                        {option.icon}
                      </Text>
                      <Text
                        style={[
                          {
                            fontSize: 13,
                            fontWeight: status === option.key ? "600" : "500",
                            color:
                              status === option.key
                                ? "#D69F3A"
                                : COLORS.secondaryText,
                          },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))
                : // Standard Mode
                  [
                    {
                      key: "正在使用",
                      icon: "✨",
                      label: "使用中",
                      color: "#F9F9F9",
                      activeColor: "#FFF",
                      borderColor: "#E8D2B4",
                      activeTextColor: "#B58E52",
                    },
                    {
                      key: "冷落期",
                      icon: "🍂",
                      label: "落灰期",
                      color: "#F9F9F9",
                      activeColor: "#F9F9F9",
                      borderColor: "transparent",
                      activeTextColor: "#8E8E93",
                    },
                    {
                      key: "告别",
                      icon: "👋",
                      label: "告别",
                      color: "#F9F9F9",
                      activeColor: "#F9F9F9",
                      borderColor: "transparent",
                      activeTextColor: "#8E8E93",
                    },
                  ].map((option) => (
                    <TouchableOpacity
                      key={option.key}
                      style={[
                        {
                          flex: 1,
                          alignItems: "center",
                          justifyContent: "center",
                          paddingVertical: 10, // 原为 14，已缩小
                          borderRadius: 20,
                          backgroundColor:
                            status === option.key
                              ? option.activeColor
                              : option.color,
                          borderWidth: 1,
                          borderColor:
                            status === option.key
                              ? option.borderColor
                              : "transparent",
                        },
                      ]}
                      onPress={() => handleStatusChange(option.key)}
                    >
                      <Text style={{ fontSize: 24, marginBottom: 6 }}>
                        {option.icon}
                      </Text>
                      <Text
                        style={[
                          {
                            fontSize: 14,
                            fontWeight: status === option.key ? "600" : "500",
                            color:
                              status === option.key
                                ? option.activeTextColor
                                : "#A0A0A0",
                          },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
            </View>
            <Text
              style={{
                textAlign: "center",
                fontSize: 11,
                color: "#C4C4C4",
                marginTop: 12,
              }}
            >
              {status === "正在使用" && "实体崭新光亮，发挥价值中"}
              {status === "冷落期" && "稍显陈旧，暂时被遗忘"}
              {status === "告别" && "变成一张泛黄的旧照片，封存回忆"}
              {status === "已购买" && "点击归入分类，正式启用"}
            </Text>
          </View>

          {/* 4. 基本信息 (Details Section) */}
          <View
            style={{ paddingHorizontal: 20, paddingBottom: 10, paddingTop: 20 }}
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
                <Text
                  style={{
                    fontSize: 14,
                    color: "#666",
                    fontWeight: "600",
                  }}
                >
                  详细信息
                </Text>
              </TouchableOpacity>

              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <TouchableOpacity
                  onPress={toggleBasicInfo}
                  style={{ padding: 4 }}
                >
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
                    {/* 1. 分类选择器 (深色背景，仅在编辑模式显示) */}
                    <TouchableOpacity
                      style={{
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                        borderRadius: 20,
                        backgroundColor: "#1C1C1E", // Dark pill for category
                      }}
                      onPress={() => setCategoryPickerVisible(true)}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          color: "#FFF",
                          fontWeight: "600",
                        }}
                      >
                        {selectedCategory
                          ? categories.find((c) => c.id === selectedCategory)
                              ?.name || "选择分类"
                          : "选择分类"}
                      </Text>
                    </TouchableOpacity>

                    {/* 分隔线 (若有模板) */}
                    {detailTemplates.length > 0 && (
                      <View
                        style={{
                          width: 1,
                          height: "60%",
                          backgroundColor: "#E0E0E0",
                          marginHorizontal: 4,
                          alignSelf: "center",
                        }}
                      />
                    )}

                    {/* 2. 预设模板列表 */}
                    <>
                      {detailTemplates.map((tpl) => {
                        const isActive = activeTemplateName === tpl.name;
                        return (
                          <TouchableOpacity
                            key={tpl.id}
                            style={{
                              paddingHorizontal: 16,
                              paddingVertical: 8,
                              borderRadius: 20,
                              backgroundColor: isActive ? "#1C1C1E" : "#FFF",
                              borderWidth: isActive ? 0 : 1,
                              borderColor: "#F0F0F0",
                            }}
                            onLongPress={() => {
                              // 长按删除模板
                              Alert.alert(
                                "删除模板",
                                `确定要删除“${tpl.name}”模板吗？`,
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
                              // 应用模板：切换信息字段和自定义区块 (保留共有数据)
                              setActiveTemplateName(tpl.name);

                              // 1. 提取当前界面已填写的值
                              const currentPropValues = {};
                              basicProperties.forEach((p) => {
                                if (p.value)
                                  currentPropValues[p.label] = p.value;
                              });

                              const currentBlockData = {};
                              customFields.forEach((f) => {
                                if (
                                  f.content ||
                                  (f.tags && f.tags.length > 0)
                                ) {
                                  currentBlockData[f.title] = {
                                    content: f.content,
                                    tags: f.tags,
                                  };
                                }
                              });

                              // 2. 根据新模板生成全新的 basicProperties
                              const newProps = (tpl.infoFields || []).map(
                                (f) => ({
                                  id:
                                    "prop_" +
                                    Date.now().toString(36) +
                                    Math.random().toString(36).substring(2, 6),
                                  label: f.label,
                                  value: currentPropValues[f.label] || "", // 取回原有的值，如果没有则为空
                                }),
                              );
                              setBasicProperties(newProps);

                              // 3. 根据新模板生成全新的 customBlocks
                              const newBlocks = (tpl.customBlocks || []).map(
                                (b) => ({
                                  id:
                                    "field_" +
                                    Date.now() +
                                    Math.random().toString(36).substring(2, 6),
                                  title: b.title,
                                  content:
                                    currentBlockData[b.title]?.content || "",
                                  tags: currentBlockData[b.title]?.tags || [],
                                }),
                              );
                              setCustomFields(newBlocks);

                              // 4. 同步更新 fieldTemplates（确保模板的区块有对应的标签预设）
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
                                fontSize: 13,
                                color: isActive ? "#FFF" : COLORS.primaryText,
                                fontWeight: isActive ? "600" : "400",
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
                          // 把当前配置存为新模板
                          Alert.prompt(
                            "保存为模板",
                            "请输入模板名称",
                            [
                              { text: "取消", style: "cancel" },
                              {
                                text: "保存",
                                onPress: (templateName) => {
                                  if (templateName && templateName.trim()) {
                                    const currentInfoFields =
                                      basicProperties.map((p) => ({
                                        label: p.label,
                                      }));
                                    const currentBlocks = customFields.map(
                                      (f) => ({
                                        title: f.title,
                                        presetTags:
                                          fieldTemplates.find(
                                            (ft) => ft.title === f.title,
                                          )?.presetTags || [],
                                      }),
                                    );
                                    insertDetailTemplate(
                                      templateName.trim(),
                                      currentInfoFields,
                                      currentBlocks,
                                    ).then(() => {
                                      getDetailTemplates().then((tpls) =>
                                        setDetailTemplates(tpls),
                                      );
                                      setActiveTemplateName(
                                        templateName.trim(),
                                      );
                                    });
                                  }
                                },
                              },
                            ],
                            "plain-text",
                          );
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
                          保存模板
                        </Text>
                      </TouchableOpacity>
                    </>
                  </ScrollView>
                )}

                {/* Property Grid (Date, Price, basicProperties) */}
                {status !== "待购买" && (
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                    }}
                  >
                    {/* Grid Item 1: Date */}
                    <View style={{ width: "48%", marginBottom: 20 }}>
                      <Text
                        style={{
                          fontSize: 12,
                          color: "#666",
                          marginBottom: 4,
                        }}
                      >
                        开始使用
                      </Text>
                      <TouchableOpacity
                        onPress={() => setIsCalendarVisible(true)}
                      >
                        <Text
                          style={{
                            fontSize: date ? 20 : 16,
                            fontFamily: date
                              ? "NotoSerifSC_700Bold"
                              : undefined,
                            fontWeight: date ? undefined : "400",
                            color: date
                              ? COLORS.primaryText
                              : COLORS.secondaryText,
                          }}
                        >
                          {date ? date.replace(/-/g, ".") : "选择日期"}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Grid Item 2: Price */}
                    <View style={{ width: "48%", marginBottom: 20 }}>
                      <Text
                        style={{
                          fontSize: 12,
                          color: "#666",
                          marginBottom: 4,
                        }}
                      >
                        价格
                      </Text>
                      <View
                        style={{ flexDirection: "row", alignItems: "center" }}
                      >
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
                        <TextInput
                          style={{
                            fontSize: 20,
                            fontFamily: "NotoSerifSC_700Bold",
                            color: COLORS.primaryText,
                            padding: 0,
                            minHeight: 0,
                            flex: 1,
                          }}
                          placeholder="0.00"
                          placeholderTextColor={COLORS.secondaryText}
                          keyboardType="numeric"
                          value={price ? String(price) : ""}
                          onChangeText={setPrice}
                        />
                      </View>
                    </View>

                    {/* Grid Items 3+: Dynamic Basic Properties */}
                    {basicProperties.map((prop, index) => (
                      <View
                        key={prop.id}
                        style={{ width: "48%", marginBottom: 20 }}
                      >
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
                                        const updatedProps = [
                                          ...basicProperties,
                                        ];
                                        updatedProps[index].label =
                                          newLabel.trim();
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
                          Alert.prompt(
                            "添加详细信息",
                            "例如：材质、购买渠道等",
                            [
                              { text: "取消", style: "cancel" },
                              {
                                text: "添加",
                                onPress: (label) => {
                                  if (label && label.trim()) {
                                    const newProp = {
                                      id: "prop_" + Date.now().toString(36),
                                      label: label.trim(),
                                      value: "",
                                    };
                                    setBasicProperties([
                                      ...basicProperties,
                                      newProp,
                                    ]);
                                  }
                                },
                              },
                            ],
                            "plain-text",
                          );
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

                {/* Cost Metrics placed below the grid */}
                {status !== "待购买" && (dailyCost || heldDays) && (
                  <View
                    style={[
                      styles.costContainer,
                      {
                        marginTop: 0,
                        marginBottom: 15,
                        alignSelf: "flex-start",
                        backgroundColor: "transparent",
                        paddingLeft: 0,
                      },
                    ]}
                  >
                    {heldDays && (
                      <>
                        <Text style={styles.costLabel}>已持有</Text>
                        <Text style={[styles.costValue, { marginRight: 15 }]}>
                          {heldDays} 天
                        </Text>
                      </>
                    )}
                    {dailyCost && (
                      <>
                        <Text style={styles.costLabel}>日均</Text>
                        <Text style={styles.costValue}>{dailyCost} 元</Text>
                      </>
                    )}
                  </View>
                )}

                {/* --- Dynamic Status History Iteration --- */}

                {/* 1. Base Period (Start Use -> First History Event or Today) */}
                {date && (
                  <View style={styles.formGroup}>
                    <Text style={styles.label}>使用期</Text>
                    <View
                      style={[
                        styles.input,
                        {
                          borderBottomWidth: 0,
                          paddingVertical: 0,
                          flexDirection: "row",
                          alignItems: "center",
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 16,
                          color: COLORS.primaryText,
                          paddingVertical: 8,
                        }}
                      >
                        {date} ~{" "}
                      </Text>
                      <Text
                        style={{
                          fontSize: 16,
                          color: COLORS.primaryText,
                          paddingVertical: 8,
                        }}
                      >
                        {statusHistory.length > 0
                          ? statusHistory[0].date
                          : new Date().toISOString().split("T")[0]}
                      </Text>
                    </View>
                  </View>
                )}

                {/* 2. History Periods */}
                {statusHistory.map((historyItem, index) => {
                  const nextItem = statusHistory[index + 1];
                  const endDate = nextItem
                    ? nextItem.date
                    : new Date().toISOString().split("T")[0];

                  // Title Logic
                  let title = "";
                  if (historyItem.status === "冷落期") {
                    title = index === 0 ? "落灰期" : "再次落灰期";
                  } else if (historyItem.status === "正在使用") {
                    title = "再次使用期"; // Usually index is never 0 for 'In Use' in history if we start with 'In Use'
                  } else {
                    title = historyItem.status; // Fallback
                  }

                  return (
                    <View key={index} style={styles.formGroup}>
                      <Text style={styles.label}>{title}</Text>
                      <View
                        style={[
                          styles.input,
                          {
                            borderBottomWidth: 0,
                            paddingVertical: 0,
                            flexDirection: "row",
                            alignItems: "center",
                          },
                        ]}
                      >
                        {/* Allow editing the Start Date of this period (which is historyItem.date) */}
                        <TextInput
                          style={{
                            fontSize: 16,
                            color: COLORS.primaryText,
                            paddingVertical: 8,
                            minWidth: 100,
                          }}
                          value={historyItem.date}
                          onChangeText={(text) => {
                            // Update date in history array
                            const cleanText = text.replace(/[^0-9-]/g, ""); // Allow digits and dash only
                            setStatusHistory((prev) => {
                              const newHist = [...prev];
                              newHist[index] = {
                                ...newHist[index],
                                date: cleanText,
                              };
                              return newHist;
                            });
                          }}
                          keyboardType="number-pad"
                          maxLength={10}
                        />
                        <Text
                          style={{
                            fontSize: 16,
                            color: COLORS.primaryText,
                            paddingVertical: 8,
                          }}
                        >
                          {" "}
                          ~ {endDate}
                        </Text>
                      </View>
                    </View>
                  );
                })}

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
                        const options = [
                          ...fieldTemplates.map((t) => t.title),
                          "✨ 新建自定义区块",
                          "取消",
                        ];
                        const cancelIndex = options.length - 1;
                        Alert.alert(
                          "添加区块",
                          "选择一个模板或新建",
                          options.map((opt, i) => {
                            if (i === cancelIndex)
                              return { text: opt, style: "cancel" };
                            if (i === fieldTemplates.length) {
                              return {
                                text: opt,
                                onPress: () => {
                                  Alert.prompt(
                                    "新建区块",
                                    "请输入区块标题",
                                    [
                                      { text: "取消", style: "cancel" },
                                      {
                                        text: "创建",
                                        onPress: (title) => {
                                          if (title?.trim()) {
                                            const newField = {
                                              id: "field_" + Date.now(),
                                              title: title.trim(),
                                              content: "",
                                              tags: [],
                                            };
                                            setCustomFields((prev) => [
                                              ...prev,
                                              newField,
                                            ]);
                                            insertFieldTemplate(
                                              title.trim(),
                                              [],
                                            ).then(() => {
                                              getFieldTemplates().then((tpls) =>
                                                setFieldTemplates(tpls),
                                              );
                                            });
                                          }
                                        },
                                      },
                                    ],
                                    "plain-text",
                                  );
                                },
                              };
                            }
                            const template = fieldTemplates[i];
                            return {
                              text: opt,
                              onPress: () => {
                                setCustomFields((prev) => [
                                  ...prev,
                                  {
                                    id: "field_" + Date.now(),
                                    title: template.title,
                                    content: "",
                                    tags: [],
                                  },
                                ]);
                              },
                            };
                          }),
                        );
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
                                    new Date().setDate(
                                      new Date().getDate() + days,
                                    ),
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

          {/* 5. 传记 (Biography) - Only in Standard Mode */}
          {status !== "待购买" && (
            <View style={{ paddingHorizontal: 20, paddingVertical: 20 }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 15,
                }}
              >
                <Text style={styles.label}>实体小记</Text>
                <TouchableOpacity onPress={goToAddBio}>
                  <Ionicons
                    name="add-circle-outline"
                    size={24}
                    color={COLORS.accent}
                  />
                </TouchableOpacity>
              </View>

              {/* 行动记录置顶文件夹 */}
              {actionLogs.length > 0 && (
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
                        共 {actionStats.totalCount} 次
                        {Object.entries(actionStats.unitSums)
                          .map(
                            ([unit, sum]) =>
                              ` · 累计 ${Number(sum).toFixed(1)} ${unit}`,
                          )
                          .join("")}
                      </Text>
                    </View>
                    <Ionicons
                      name={showActionLogs ? "chevron-up" : "chevron-down"}
                      size={18}
                      color="#999"
                    />
                  </TouchableOpacity>

                  {/* 展开的行动小记列表 */}
                  {showActionLogs && (
                    <View style={{ paddingHorizontal: 14, paddingBottom: 10 }}>
                      {actionLogs.map((log, idx) => (
                        <View
                          key={log.id || idx}
                          style={{
                            flexDirection: "row",
                            paddingVertical: 10,
                            borderTopWidth: idx === 0 ? 1 : 0,
                            borderTopColor: "#F0F0F0",
                            alignItems: "flex-start",
                          }}
                        >
                          {/* 连接线 + 圆点 */}
                          <View
                            style={{
                              width: 20,
                              alignItems: "center",
                              marginRight: 8,
                              paddingTop: 4,
                            }}
                          >
                            <View
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: 3,
                                backgroundColor: "#4CAF50",
                              }}
                            />
                            {idx < actionLogs.length - 1 && (
                              <View
                                style={{
                                  width: 1,
                                  flex: 1,
                                  backgroundColor: "#E0E0E0",
                                  marginTop: 2,
                                }}
                              />
                            )}
                          </View>
                          {/* 内容 */}
                          <View style={{ flex: 1 }}>
                            <View
                              style={{
                                flexDirection: "row",
                                justifyContent: "space-between",
                                alignItems: "center",
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 13,
                                  fontWeight: "500",
                                  color: "#555",
                                }}
                              >
                                {log.habit_title || "行动打卡"}
                              </Text>
                              <Text style={{ fontSize: 11, color: "#BBB" }}>
                                {log.date}
                              </Text>
                            </View>
                            {log.value && log.unit && (
                              <View
                                style={{
                                  flexDirection: "row",
                                  alignItems: "center",
                                  marginTop: 4,
                                }}
                              >
                                <View
                                  style={{
                                    backgroundColor: "#E8F5E9",
                                    paddingHorizontal: 8,
                                    paddingVertical: 3,
                                    borderRadius: 10,
                                  }}
                                >
                                  <Text
                                    style={{
                                      fontSize: 12,
                                      color: "#4CAF50",
                                      fontWeight: "600",
                                    }}
                                  >
                                    {log.value} {log.unit}
                                  </Text>
                                </View>
                              </View>
                            )}
                            {log.content && (
                              <Text
                                style={{
                                  fontSize: 13,
                                  color: "#666",
                                  marginTop: 4,
                                  lineHeight: 18,
                                }}
                                numberOfLines={2}
                              >
                                {log.content}
                              </Text>
                            )}
                            {log.images && log.images.length > 0 && (
                              <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                style={{ marginTop: 6 }}
                              >
                                {log.images.map((img, i) => (
                                  <Image
                                    key={i}
                                    source={{ uri: img }}
                                    style={{
                                      width: 50,
                                      height: 50,
                                      borderRadius: 6,
                                      marginRight: 6,
                                    }}
                                  />
                                ))}
                              </ScrollView>
                            )}
                          </View>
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
              )}
            </View>
          )}

          {/* 6. Delete Button */}
          {item && (
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDelete}
            >
              <Text style={styles.deleteButtonText}>删除实体</Text>
            </TouchableOpacity>
          )}

          {/* End of Main White Card Wrapper */}
        </View>
      </ScrollView>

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
              console.log("[Image] Saved permanently to:", permanentPath);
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
        onClose={() => setIsCalendarVisible(false)}
        onDateSelect={(selectedDate) => {
          setDate(selectedDate);
          setIsCalendarVisible(false);
        }}
        selectedDate={date}
        title="选择开始使用日期"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  // Top Name Input
  nameInputContainer: {
    marginBottom: 20,
    alignItems: "center",
  },
  nameHeaderInput: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.primaryText,
    textAlign: "center",
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: "#FFF",
    borderRadius: 30, // Pill shape
    overflow: "hidden",
    minWidth: 160,
    // Light floating shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  // Image Picker
  imagePicker: {
    width: "100%",
    backgroundColor: "#FFF",
    borderRadius: 24, // Larger modern radius
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    overflow: "hidden",
    // Softer shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  imagePreview: {
    width: "100%",
    height: "100%",
    resizeMode: "contain", // Changed to contain for white padding effect (logic handled by crop but display here too)
  },
  placeholder: {
    alignItems: "center",
  },
  plusIcon: {
    fontSize: 40,
    color: COLORS.accent,
    marginBottom: 10,
  },
  placeholderText: {
    fontSize: 14,
    color: COLORS.secondaryText,
  },
  // Cards
  card: {
    backgroundColor: "#FFF",
    borderRadius: 24, // Larger modern radius
    padding: 24, // More breathable padding
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 1,
  },
  label: {
    fontSize: 13, // Slightly larger label for clarity
    color: "#666", // Darker grey for better contrast
    marginBottom: 8,
    fontWeight: "500",
  },
  formGroup: {
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5", // Lighter borderline
    paddingBottom: 5,
  },
  input: {
    fontSize: 15, // Standardize input text size
    color: "#333", // Darker text for input value
    paddingVertical: 5,
    fontWeight: "500",
  },
  // Status Buttons
  statusContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 12, // Reduced from 14
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16, // Reduced from 20
    marginHorizontal: 4,
    borderWidth: 1, // Ready for border on select
    borderColor: "transparent",
  },
  statusButtonSelected: {
    // Handled inline via item data mapping
  },
  statusIcon: {
    fontSize: 18, // Reduced from 22
    marginBottom: 2, // Reduced from 4
  },
  statusText: {
    fontSize: 13,
    color: COLORS.secondaryText,
    fontWeight: "500",
  },
  statusTextSelected: {
    color: "#8D6E63", // A warm earthy brown for selection
    fontWeight: "bold",
  },
  statusHint: {
    fontSize: 11, // Slightly smaller
    color: "#A0A0A0", // Lighter grey script
    fontStyle: "italic",
    marginTop: 4, // Reduced from 8
    textAlign: "center",
  },
  // Metrics
  costContainer: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F5F5F5",
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  costLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginRight: 5,
  },
  costValue: {
    fontSize: 14,
    color: COLORS.accent,
    fontWeight: "bold",
  },
  // Tags
  tagContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 15,
    gap: 8,
  },
  tagButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8, // Softer square
    backgroundColor: "#F5F6F8", // Slightly cooler light grey
  },
  tagButtonSelected: {
    backgroundColor: COLORS.primaryText, // High contrast selection
  },
  addTagButton: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderStyle: "dashed",
  },
  tagText: {
    fontSize: 12,
    color: COLORS.secondaryText,
  },
  tagTextSelected: {
    color: "#FFF", // White text on dark select
    fontWeight: "600",
  },
  reflectionLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 8,
    fontWeight: "500",
  },
  reflectionInput: {
    fontSize: 14,
    color: COLORS.primaryText,
    padding: 12,
    backgroundColor: "#FAFAFA",
    borderRadius: 12, // Softer inner block
    textAlignVertical: "top",
    minHeight: 80, // Slightly taller
  },
  // Bio list
  emptyBio: {
    padding: 20,
    alignItems: "center",
  },
  emptyBioText: {
    color: COLORS.secondaryText,
  },
  bioItem: {
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  bioDate: {
    fontSize: 12,
    color: COLORS.secondaryText,
  },
  bioEmotion: {
    fontSize: 12,
    marginBottom: 5,
  },
  bioContent: {
    fontSize: 14,
    color: COLORS.primaryText,
    lineHeight: 20,
  },
  deleteButton: {
    alignItems: "center",
    padding: 15,
  },
  deleteButtonText: {
    color: COLORS.delete,
    fontSize: 14,
  },
  // Segmented Control
  segmentedControl: {
    flexDirection: "row",
    backgroundColor: "#E0E0E0",
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 10,
  },
  segmentBtnActive: {
    backgroundColor: "#FFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentText: {
    fontSize: 14,
    color: "#8E8E93",
    fontWeight: "600",
  },
  segmentTextActive: {
    color: "#000",
    fontWeight: "700",
  },
  // Task UI Actions
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  actionLabel: {
    fontSize: 16,
    color: "#4A4A4A",
    marginLeft: 10,
    fontWeight: "500",
  },
  actionValue: {
    fontSize: 16,
    color: "#8E8E93",
    marginRight: 5,
  },
  // 添加自定义区块按钮
  addFieldBlock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#E5E5EA",
    borderRadius: 12,
    borderStyle: "dashed",
  },
});

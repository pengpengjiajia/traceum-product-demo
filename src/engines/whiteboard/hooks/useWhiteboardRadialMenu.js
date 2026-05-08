/**
 * useWhiteboardRadialMenu — 白板新增动作源 + 径向菜单状态
 *
 * 职责拆分：
 * - `runAction()` 仍然是唯一的业务动作入口
 * - 长按空白区只负责打开同一组动作的径向呈现，不另起第二套业务逻辑
 */

import { useRef, useEffect, useCallback, useMemo, useState } from "react";
import { Alert, Animated, Dimensions } from "react-native";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useLanguage } from "@shared/i18n/LanguageContext";
import { persistImageUri } from "@shared/utils/persistImageUris";
import { prompt } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";
import { WHITEBOARD_IMAGE_CARD_STATUS } from "@engines/whiteboard/whiteboardMedia";
import {
  createBoardGroup,
  insertThought,
  updateBoardPosition,
  createBoardNote,
} from "@shared/database";

const CLOSED_MENU = {
  visible: false,
  x: 0,
  y: 0,
  canvasX: 0,
  canvasY: 0,
  activeKey: null,
};

const MENU_SAFE_RADIUS = 124;
const RADIAL_RADIUS = 88;
const RADIAL_ITEM_HIT_RADIUS = 42;
const RADIAL_DIRECTION_MIN_RADIUS = 42;
const RADIAL_DIRECTION_MAX_RADIUS = 136;
const RADIAL_DIRECTION_HALF_ANGLE = 30;
const DEFAULT_GROUP_WIDTH = 320;
const DEFAULT_GROUP_HEIGHT = 220;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const WHITEBOARD_RADIAL_ITEMS = [
  {
    key: "card",
    icon: "add-circle-outline",
    labelKey: "whiteboard.radial.card",
    fallback: "卡片",
    angle: 0,
  },
  {
    key: "note",
    icon: "document-text-outline",
    labelKey: "whiteboard.radial.note",
    fallback: "便签",
    angle: 60,
  },
  {
    key: "photo",
    icon: "image-outline",
    labelKey: "whiteboard.radial.photo",
    fallback: "照片",
    angle: 120,
  },
  {
    key: "camera",
    icon: "camera-outline",
    labelKey: "whiteboard.radial.camera",
    fallback: "拍照",
    angle: 180,
  },
  {
    key: "import",
    icon: "search-outline",
    labelKey: "whiteboard.radial.import",
    fallback: "导入",
    angle: 240,
  },
  {
    key: "group",
    icon: "albums-outline",
    labelKey: "whiteboard.radial.group",
    fallback: "分组",
    angle: 300,
  },
];

const localizeRadialItems = (items, t) =>
  items.map((item) => ({
    ...item,
    label: t(item.labelKey, item.fallback),
  }));

const getRadialItems = (t) => localizeRadialItems(WHITEBOARD_RADIAL_ITEMS, t);

const triggerRadialSelectionHaptic = () => {
  Haptics.selectionAsync().catch(() => {});
};

const getRadialItemCenter = (menu, item) => {
  const rad = (item.angle * Math.PI) / 180;
  return {
    x: menu.x + Math.cos(rad) * RADIAL_RADIUS,
    y: menu.y + Math.sin(rad) * RADIAL_RADIUS,
  };
};

const getGestureSelectedKey = (items, menu, pageX, pageY) => {
  if (!menu.visible) {
    return null;
  }

  const vectorX = pageX - menu.x;
  const vectorY = pageY - menu.y;
  const centerDistance = Math.hypot(vectorX, vectorY);
  const gestureAngle = (Math.atan2(vectorY, vectorX) * 180 / Math.PI + 360) % 360;
  let nearestKey = null;
  let nearestDistance = Infinity;
  let nearestAngleDistance = Infinity;
  let nearestAngleKey = null;

  items.forEach((item) => {
    const center = getRadialItemCenter(menu, item);
    const distance = Math.hypot(pageX - center.x, pageY - center.y);
    const angleDistance = Math.min(
      Math.abs(gestureAngle - item.angle),
      360 - Math.abs(gestureAngle - item.angle),
    );
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestKey = item.key;
    }
    if (angleDistance < nearestAngleDistance) {
      nearestAngleDistance = angleDistance;
      nearestAngleKey = item.key;
    }
  });

  if (nearestDistance <= RADIAL_ITEM_HIT_RADIUS) {
    return nearestKey;
  }

  if (
    centerDistance >= RADIAL_DIRECTION_MIN_RADIUS &&
    centerDistance <= RADIAL_DIRECTION_MAX_RADIUS &&
    nearestAngleDistance <= RADIAL_DIRECTION_HALF_ANGLE
  ) {
    return nearestAngleKey;
  }

  return null;
};

export default function useWhiteboardRadialMenu({
  boardId,
  boardType,
  notesCount,
  editMode,
  loadCards,
  loadNotes,
  loadGroups,
  setScrollEnabled,
  setImportVisible,
}) {
  const { t } = useLanguage();
  const boardIdRef = useRef(boardId);
  const boardTypeRef = useRef(boardType);
  const notesCountRef = useRef(notesCount);
  const loadCardsRef = useRef(loadCards);
  const loadNotesRef = useRef(loadNotes);
  const loadGroupsRef = useRef(loadGroups);
  const setScrollEnabledRef = useRef(setScrollEnabled);
  const setImportVisibleRef = useRef(setImportVisible);
  const editModeRef = useRef(editMode);
  const radialMenuRef = useRef(CLOSED_MENU);
  const radialItemsRef = useRef([]);
  const activeKeyRef = useRef(null);
  const radialAnimationTokenRef = useRef(0);

  const [radialMenu, setRadialMenu] = useState(CLOSED_MENU);
  const radialAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    boardIdRef.current = boardId;
  }, [boardId]);

  useEffect(() => {
    boardTypeRef.current = boardType;
  }, [boardType]);

  useEffect(() => {
    notesCountRef.current = notesCount;
  }, [notesCount]);

  useEffect(() => {
    loadCardsRef.current = loadCards;
  }, [loadCards]);

  useEffect(() => {
    loadNotesRef.current = loadNotes;
  }, [loadNotes]);

  useEffect(() => {
    loadGroupsRef.current = loadGroups;
  }, [loadGroups]);

  useEffect(() => {
    setScrollEnabledRef.current = setScrollEnabled;
  }, [setScrollEnabled]);

  useEffect(() => {
    setImportVisibleRef.current = setImportVisible;
  }, [setImportVisible]);

  useEffect(() => {
    editModeRef.current = editMode;
  }, [editMode]);

  const radialItems = useMemo(() => getRadialItems(t), [t]);

  useEffect(() => {
    radialItemsRef.current = radialItems;
  }, [radialItems]);

  const insertImageCard = useCallback(async (imageUri, x, y) => {
    const now = getTodayDate();
    const id = await insertThought(
      "",
      "",
      now,
      [imageUri],
      WHITEBOARD_IMAGE_CARD_STATUS,
      "thought",
      boardIdRef.current,
    );
    await updateBoardPosition(id, x, y);
    loadCardsRef.current?.();
  }, []);

  const closeRadialMenu = useCallback(() => {
    setScrollEnabledRef.current?.(true);
    activeKeyRef.current = null;
    const animationToken = radialAnimationTokenRef.current + 1;
    radialAnimationTokenRef.current = animationToken;
    radialAnim.stopAnimation();
    Animated.timing(radialAnim, {
      toValue: 0,
      duration: 110,
      useNativeDriver: true,
    }).start(() => {
      if (radialAnimationTokenRef.current !== animationToken) {
        return;
      }
      radialMenuRef.current = CLOSED_MENU;
      setRadialMenu(CLOSED_MENU);
    });
  }, [radialAnim]);

  const runAction = useCallback(
    (key, x, y) => {
      const boardIdValue = boardIdRef.current;

      const handlers = {
        card: () => {
          prompt(
            t("whiteboard.prompts.newCard", "新建卡片"),
            t("whiteboard.prompts.inputTitle", "输入标题"),
            [
              { text: t("common.cancel", "取消"), style: "cancel" },
              {
                text: t("common.add", "添加"),
                onPress: async (text) => {
                  if (!text?.trim()) {
                    return;
                  }
                  const now = getTodayDate();
                  const id = await insertThought(
                    text.trim(),
                    "",
                    now,
                    [],
                    "seed",
                    "thought",
                    boardIdValue,
                  );
                  await updateBoardPosition(id, x, y);
                  loadCardsRef.current?.();
                },
              },
            ],
            "plain-text",
          );
        },
        note: () => {
          prompt(
            t("whiteboard.prompts.newNote", "新建便签"),
            t("whiteboard.prompts.inputContent", "输入内容"),
            [
              { text: t("common.cancel", "取消"), style: "cancel" },
              {
                text: t("common.add", "添加"),
                onPress: async (text) => {
                  if (!text?.trim()) {
                    return;
                  }
                  const colors = ["yellow", "blue", "green", "pink"];
                  await createBoardNote(
                    boardIdValue,
                    text.trim(),
                    x,
                    y,
                    colors[notesCountRef.current % colors.length],
                  );
                  loadNotesRef.current?.();
                },
              },
            ],
            "plain-text",
          );
        },
        import: () => {
          setImportVisibleRef.current?.(true);
        },
        group: async () => {
          if (!boardIdValue) {
            return;
          }
          if (boardTypeRef.current === "panorama") {
            Alert.alert(
              t("whiteboard.alerts.planningNoGroupsTitle", "规划空间不使用分组框"),
              t(
                "whiteboard.alerts.planningNoGroupsMessage",
                "阶段只作为项目归属和布局线索，白板不会手动新建普通分组。",
              ),
            );
            return;
          }
          await createBoardGroup(
            boardIdValue,
            t("whiteboard.prompts.groupTitle", "分组"),
            x - DEFAULT_GROUP_WIDTH / 2,
            y - DEFAULT_GROUP_HEIGHT / 2,
            DEFAULT_GROUP_WIDTH,
            DEFAULT_GROUP_HEIGHT,
          );
          loadGroupsRef.current?.();
        },
        photo: async () => {
          try {
            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              allowsMultipleSelection: false,
              quality: 0.8,
            });
            if (!result.canceled && result.assets?.[0]?.uri) {
              const persistedUri = await persistImageUri(
                result.assets[0].uri,
                "whiteboard",
              );
              await insertImageCard(persistedUri, x, y);
            }
          } catch (error) {
            console.error("[Whiteboard] Pick photo error:", error);
          }
        },
        camera: async () => {
          try {
            const perm = await ImagePicker.requestCameraPermissionsAsync();
            if (!perm.granted) {
              Alert.alert(
                t("whiteboard.alerts.cameraPermissionTitle", "需要相机权限"),
                t("whiteboard.alerts.cameraPermissionMessage", "请在设置中允许访问相机"),
              );
              return;
            }
            const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
            if (!result.canceled && result.assets?.[0]?.uri) {
              const persistedUri = await persistImageUri(
                result.assets[0].uri,
                "whiteboard",
              );
              await insertImageCard(persistedUri, x, y);
            }
          } catch (error) {
            console.error("[Whiteboard] Camera error:", error);
          }
        },
      };

      handlers[key]?.();
    },
    [insertImageCard, t],
  );

  const openRadialMenuAt = useCallback(
    ({ pageX, pageY, canvasX, canvasY }) => {
      if (editModeRef.current) {
        return;
      }

      const window = Dimensions.get("window");
      const clampedX = clamp(pageX, MENU_SAFE_RADIUS, window.width - MENU_SAFE_RADIUS);
      const clampedY = clamp(pageY, MENU_SAFE_RADIUS, window.height - MENU_SAFE_RADIUS);

      const nextMenu = {
        visible: true,
        x: clampedX,
        y: clampedY,
        canvasX,
        canvasY,
        activeKey: null,
      };

      radialAnimationTokenRef.current += 1;
      radialAnim.stopAnimation();
      activeKeyRef.current = null;
      radialMenuRef.current = nextMenu;
      setRadialMenu(nextMenu);
      setScrollEnabledRef.current?.(false);
      radialAnim.setValue(0);
      Animated.spring(radialAnim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 22,
        stiffness: 320,
        mass: 0.55,
      }).start();
    },
    [radialAnim],
  );

  const updateRadialGestureSelection = useCallback((pageX, pageY) => {
    const menu = radialMenuRef.current;
    const nextKey = getGestureSelectedKey(
      radialItemsRef.current,
      menu,
      pageX,
      pageY,
    );

    if (nextKey !== activeKeyRef.current) {
      if (nextKey) {
        triggerRadialSelectionHaptic();
      }
      activeKeyRef.current = nextKey;
      radialMenuRef.current = {
        ...menu,
        activeKey: nextKey,
      };
      setRadialMenu((current) =>
        current.visible ? { ...current, activeKey: nextKey } : current,
      );
    }

    return nextKey;
  }, []);

  const handleRadialSelect = useCallback(
    (key) => {
      if (activeKeyRef.current !== key) {
        triggerRadialSelectionHaptic();
      }
      const { canvasX, canvasY } = radialMenuRef.current;
      closeRadialMenu();
      requestAnimationFrame(() => {
        runAction(key, canvasX, canvasY);
      });
    },
    [closeRadialMenu, runAction],
  );

  const handleRadialGestureMove = useCallback(
    ({ pageX, pageY }) => {
      updateRadialGestureSelection(pageX, pageY);
    },
    [updateRadialGestureSelection],
  );

  const handleRadialGestureEnd = useCallback(
    ({ pageX, pageY }) => {
      const selectedKey = updateRadialGestureSelection(pageX, pageY);
      const { canvasX, canvasY } = radialMenuRef.current;
      closeRadialMenu();

      if (!selectedKey) {
        return;
      }

      requestAnimationFrame(() => {
        runAction(selectedKey, canvasX, canvasY);
      });
    },
    [closeRadialMenu, runAction, updateRadialGestureSelection],
  );

  return {
    radialItems,
    radialMenu,
    radialAnim,
    openRadialMenuAt,
    closeRadialMenu,
    handleRadialSelect,
    handleRadialGestureMove,
    handleRadialGestureEnd,
    runAction,
  };
}

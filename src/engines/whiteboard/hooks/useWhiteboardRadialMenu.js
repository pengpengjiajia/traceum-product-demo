/**
 * useWhiteboardRadialMenu — 白板新增动作源 + 径向菜单状态
 *
 * 职责拆分：
 * - `runAction()` 仍然是唯一的业务动作入口
 * - 长按空白区只负责打开同一组动作的径向呈现，不另起第二套业务逻辑
 */

import { useRef, useEffect, useCallback, useMemo, useState } from "react";
import { Alert, Animated, Dimensions } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { persistImageUri } from "@shared/utils/persistImageUris";
import { prompt } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";
import {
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
};

const MENU_SAFE_RADIUS = 124;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const THOUGHT_RADIAL_ITEMS = [
  { key: "card", icon: "add-circle-outline", label: "卡片", angle: 0 },
  { key: "note", icon: "document-text-outline", label: "便签", angle: 60 },
  { key: "photo", icon: "image-outline", label: "照片", angle: 120 },
  { key: "camera", icon: "camera-outline", label: "拍照", angle: 180 },
  { key: "import", icon: "search-outline", label: "导入", angle: 240 },
];

const WAREHOUSE_RADIAL_ITEMS = [
  { key: "import_entity", icon: "cube-outline", label: "导入实体", angle: 30 },
  { key: "note", icon: "document-text-outline", label: "便签", angle: 150 },
];

const PANORAMA_RADIAL_ITEMS = [
  { key: "import_plan", icon: "albums-outline", label: "导入规划卡", angle: 30 },
  { key: "note", icon: "document-text-outline", label: "便签", angle: 150 },
];

const getRadialItems = (boardType) => {
  if (boardType === "warehouse") {
    return WAREHOUSE_RADIAL_ITEMS;
  }
  if (boardType !== "thought") {
    return PANORAMA_RADIAL_ITEMS;
  }
  return THOUGHT_RADIAL_ITEMS;
};

export default function useWhiteboardRadialMenu({
  boardId,
  boardType,
  notesCount,
  editMode,
  loadCards,
  loadNotes,
  setScrollEnabled,
  setImportVisible,
  setImportInitialTab,
}) {
  const boardIdRef = useRef(boardId);
  const notesCountRef = useRef(notesCount);
  const loadCardsRef = useRef(loadCards);
  const loadNotesRef = useRef(loadNotes);
  const setScrollEnabledRef = useRef(setScrollEnabled);
  const setImportVisibleRef = useRef(setImportVisible);
  const setImportInitialTabRef = useRef(setImportInitialTab);
  const editModeRef = useRef(editMode);
  const radialMenuRef = useRef(CLOSED_MENU);

  const [radialMenu, setRadialMenu] = useState(CLOSED_MENU);
  const radialAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    boardIdRef.current = boardId;
  }, [boardId]);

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
    setScrollEnabledRef.current = setScrollEnabled;
  }, [setScrollEnabled]);

  useEffect(() => {
    setImportVisibleRef.current = setImportVisible;
  }, [setImportVisible]);

  useEffect(() => {
    setImportInitialTabRef.current = setImportInitialTab;
  }, [setImportInitialTab]);

  useEffect(() => {
    editModeRef.current = editMode;
  }, [editMode]);

  const radialItems = useMemo(() => getRadialItems(boardType), [boardType]);

  const insertImageCard = useCallback(async (imageUri, x, y) => {
    const now = getTodayDate();
    const id = await insertThought(
      "",
      "",
      now,
      [imageUri],
      "seed",
      "thought",
      boardIdRef.current,
    );
    await updateBoardPosition(id, x, y);
    loadCardsRef.current?.();
  }, []);

  const closeRadialMenu = useCallback(() => {
    setScrollEnabledRef.current?.(true);
    Animated.timing(radialAnim, {
      toValue: 0,
      duration: 140,
      useNativeDriver: true,
    }).start(() => {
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
            "新建卡片",
            "输入标题",
            [
              { text: "取消", style: "cancel" },
              {
                text: "添加",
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
            "新建便签",
            "输入内容",
            [
              { text: "取消", style: "cancel" },
              {
                text: "添加",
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
          setImportInitialTabRef.current?.("thought");
          setImportVisibleRef.current?.(true);
        },
        import_entity: () => {
          setImportInitialTabRef.current?.("entity");
          setImportVisibleRef.current?.(true);
        },
        import_plan: () => {
          setImportInitialTabRef.current?.("project");
          setImportVisibleRef.current?.(true);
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
              Alert.alert("需要相机权限", "请在设置中允许访问相机");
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
    [insertImageCard],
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
      };

      radialMenuRef.current = nextMenu;
      setRadialMenu(nextMenu);
      setScrollEnabledRef.current?.(false);
      radialAnim.setValue(0);
      Animated.spring(radialAnim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 15,
        stiffness: 180,
        mass: 0.72,
      }).start();
    },
    [radialAnim],
  );

  const handleRadialSelect = useCallback(
    (key) => {
      const { canvasX, canvasY } = radialMenuRef.current;
      closeRadialMenu();
      requestAnimationFrame(() => {
        runAction(key, canvasX, canvasY);
      });
    },
    [closeRadialMenu, runAction],
  );

  return {
    radialItems,
    radialMenu,
    radialAnim,
    openRadialMenuAt,
    closeRadialMenu,
    handleRadialSelect,
    runAction,
  };
}

import React, { useEffect, useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  InteractionManager,
  Keyboard,
  KeyboardAvoidingView,
} from "react-native";
import { useFocusEffect, usePreventRemove } from "@react-navigation/native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import styles, { BIO_DETAIL_TOP_BAR_ICON_SIZE } from "./BioDetailScreen.styles";
import useBioEditor from "@engines/thought-template/useBioEditor";
import BioDetailBody from "../components/bio-detail/BioDetailBody";
import BioDetailModals from "../components/bio-detail/BioDetailModals";
import useSafeTimeout from "@shared/hooks/useSafeTimeout";
import GlassIconButton from "@shared/components/ui/GlassAddButton";
import { useLanguage } from "@shared/i18n";
import { openWhiteboard } from "@shared/navigation/openWhiteboard";
import { showActionSheetWithOptions } from "@shared/services/platformDialogs";
import { screenKeyboardAvoidBehavior } from "@shared/platform/platformCapabilities";
import {
  getActionCapturesByDate,
  getDiaryCategoryIds,
  getItem,
  getOrCreateCategoryBoard,
  getOrCreateUncategorizedBoard,
  getPlanById,
  getStageById,
  getThought,
  updateItem as updateItemDB,
} from "@shared/database";

const INLINE_IMAGE_REGEX = /!\[[^\]]*\]\(([^)]+)\)/g;
const INLINE_IMAGE_DELETE_ALERT_DELAY_MS = 160;
const DIARY_ROOT_CATEGORY_ID = "cat_thought_diary";
const DATE_TITLE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MORE_ACTION_IDS = {
  date: "date",
  iterate: "iterate",
  plant: "plant",
  tag: "tag",
  graph: "graph",
  delete: "delete",
};

function cleanupAfterImageRemoval(text) {
  const nextText = text || "";
  if (!nextText.trim()) return "";
  return nextText.replace(/\n{3,}/g, "\n\n");
}

function removeInlineImageFromContent(text, previewImage) {
  const source = text || "";
  if (!source || !previewImage?.uri) return source;

  const { raw, globalStart, globalEnd, uri, imageIndex } = previewImage;

  if (
    raw &&
    Number.isInteger(globalStart) &&
    Number.isInteger(globalEnd) &&
    source.slice(globalStart, globalEnd) === raw
  ) {
    return cleanupAfterImageRemoval(
      source.slice(0, globalStart) + source.slice(globalEnd),
    );
  }

  const regex = new RegExp(INLINE_IMAGE_REGEX.source, "g");
  let match;
  let currentImageIndex = 0;
  while ((match = regex.exec(source)) !== null) {
    if (
      Number.isInteger(imageIndex) &&
      currentImageIndex === imageIndex &&
      match[1] === uri
    ) {
      return cleanupAfterImageRemoval(
        source.slice(0, match.index) + source.slice(match.index + match[0].length),
      );
    }
    currentImageIndex += 1;
  }

  if (raw) {
    const rawIndex = source.indexOf(raw);
    if (rawIndex >= 0) {
      return cleanupAfterImageRemoval(
        source.slice(0, rawIndex) + source.slice(rawIndex + raw.length),
      );
    }
  }

  regex.lastIndex = 0;
  while ((match = regex.exec(source)) !== null) {
    if (match[1] === uri) {
      return cleanupAfterImageRemoval(
        source.slice(0, match.index) + source.slice(match.index + match[0].length),
      );
    }
  }

  return source;
}

function getBioItemParentId(item) {
  const parentId = item?.parent_id ?? item?.parentId ?? null;
  return parentId == null ? null : String(parentId);
}

function resolveBioItemDiaryDate(item) {
  const explicitDate = typeof item?.date === "string" ? item.date.trim() : "";
  if (explicitDate) return explicitDate;

  const titleDate = typeof item?.title === "string" ? item.title.trim() : "";
  if (DATE_TITLE_REGEX.test(titleDate)) return titleDate;

  return null;
}

export default function BioDetailScreen({ route, navigation }) {
  const setSafeTimeout = useSafeTimeout();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const topBarVisibility = useRef(new Animated.Value(1)).current;
  const topBarVisibleRef = useRef(true);
  const lastScrollYRef = useRef(0);
  const [topBarInteractive, setTopBarInteractive] = useState(true);
  const {
    bioItem,
    onSave,
    onEmptySave,
    onDelete,
    linkedEntity,
    defaultTitle,
    defaultContent,
    defaultParentId,
    readOnly = false,
  } = route.params || {};

  const {
    // State
    date,
    setDate,
    title,
    setTitle,
    content,
    images,
    backlinks,
    iterationLogs,
    plantedPlans,
    showPlantMenu,
    setShowPlantMenu,
    thoughtColor,
    setThoughtColor,
    thoughtTagLabel,
    setThoughtTagLabel,
    showColorPicker,
    setShowColorPicker,
    mentionState,
    setMentionState,
    keyboardVisible,
    setKeyboardVisible,
    contentSelection,
    setContentSelection,
    isEditMode,
    setIsEditMode,
    methodsRef,
    previewImage,
    setPreviewImage,
    isCalendarVisible,
    setIsCalendarVisible,
    isMiniGraphVisible,
    setIsMiniGraphVisible,
    miniGraphData,
    selectedIterationLog,
    setSelectedIterationLog,
    toolbarContent,
    // Handlers
    handleTextChange,
    handleUndo,
    handleRedo,
    canUndo,
    canRedo,
    handleIterate,
    plantAs,
    handleDeleteLog,
    saveNowRef,
    skipBeforeRemoveSaveRef,
    pickImages,
    pickInlineImage,
    removeImage,
    handleDelete,
    handleChangeDate,
    handleJumpToEntity,
    handleCreateNewThought,
    handleCreateNewEntity,
    handleSelectSuggestion,
    handleOpenMiniGraph,
    setContextMentionNodes,
  } = useBioEditor({
    bioItem,
    onSave,
    onEmptySave,
    onDelete,
    linkedEntity,
    defaultTitle,
    defaultContent,
    defaultParentId,
    navigation,
    readOnly,
  });

  // ── Diary action moments ──
  const [diaryCategoryIds, setDiaryCategoryIds] = useState([
    DIARY_ROOT_CATEGORY_ID,
  ]);
  const [resolvedDiaryCandidate, setResolvedDiaryCandidate] = useState(null);
  const [actionMoments, setActionMoments] = useState([]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const ids = await getDiaryCategoryIds();
        if (cancelled) return;
        setDiaryCategoryIds(
          ids.length ? ids.map((id) => String(id)) : [DIARY_ROOT_CATEGORY_ID],
        );
      } catch (error) {
        console.error("loadDiaryCategoryIds failed:", error);
        if (!cancelled) {
          setDiaryCategoryIds([DIARY_ROOT_CATEGORY_ID]);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setResolvedDiaryCandidate(null);
    if (!bioItem?.id) return;
    if (getBioItemParentId(bioItem)) return;
    if (bioItem?.source === "diary" || bioItem?.type === "diary") return;
    if (bioItem?.type && bioItem.type !== "thought") return;

    let cancelled = false;

    (async () => {
      try {
        const row = await getThought(String(bioItem.id));
        if (!cancelled) {
          setResolvedDiaryCandidate(row || null);
        }
      } catch (error) {
        console.error("resolveDiaryCandidate failed:", error);
        if (!cancelled) {
          setResolvedDiaryCandidate(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [bioItem]);

  const diaryCategoryIdSet = useMemo(
    () => new Set(diaryCategoryIds),
    [diaryCategoryIds],
  );
  const diaryCandidate = resolvedDiaryCandidate || bioItem;
  const diaryParentId = getBioItemParentId(diaryCandidate);
  const isDiary = Boolean(
    diaryCandidate &&
      (diaryCandidate.source === "diary" ||
        diaryCandidate.type === "diary" ||
        (diaryParentId && diaryCategoryIdSet.has(diaryParentId))),
  );
  const diaryDate = isDiary ? resolveBioItemDiaryDate(diaryCandidate) : null;

  useFocusEffect(
    useCallback(() => {
      if (!diaryDate) {
        setActionMoments([]);
        return undefined;
      }
      let cancelled = false;

      (async () => {
        try {
          const map = await getActionCapturesByDate(diaryDate);
          // Flatten: map is { [actionId]: [momentObj, ...] }
          const flat = Object.values(map)
            .flat()
            .sort((a, b) => (a.created_at || 0) - (b.created_at || 0));
          if (!cancelled) {
            setActionMoments(flat);
          }
        } catch (e) {
          console.error("loadActionMoments failed:", e);
          if (!cancelled) {
            setActionMoments([]);
          }
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [diaryDate]),
  );

  // 监听键盘显示/隐藏
  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboardVisible(true),
    );
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [setKeyboardVisible]);

  // ── native-stack 移除拦截：先保存，再放行原返回 action ──
  const isHandlingBeforeRemoveRef = useRef(false);
  const pendingBioDetailRemoveActionRef = useRef(null);
  const [isBioDetailRemoveAllowed, setIsBioDetailRemoveAllowed] = useState(false);

  usePreventRemove(!readOnly && !isBioDetailRemoveAllowed, ({ data }) => {
    if (isHandlingBeforeRemoveRef.current) return;
    isHandlingBeforeRemoveRef.current = true;

    const allowRemove = () => {
      pendingBioDetailRemoveActionRef.current = data.action;
      setIsBioDetailRemoveAllowed(true);
    };

    if (skipBeforeRemoveSaveRef.current) {
      allowRemove();
      return;
    }

    Promise.resolve(saveNowRef.current())
      .catch((error) => {
        console.error("[BioDetailScreen] save before remove failed:", error);
      })
      .finally(allowRemove);
  });

  useEffect(() => {
    if (!isBioDetailRemoveAllowed || !pendingBioDetailRemoveActionRef.current) {
      return;
    }

    const action = pendingBioDetailRemoveActionRef.current;
    pendingBioDetailRemoveActionRef.current = null;
    navigation.dispatch(action);
  }, [isBioDetailRemoveAllowed, navigation]);

  const handleOpenPlantMenu = useCallback(() => {
    InteractionManager.runAfterInteractions(() => {
      setShowPlantMenu(true);
    });
  }, [setShowPlantMenu]);

  const moreActions = useMemo(
    () =>
      [
        {
          id: MORE_ACTION_IDS.date,
          label: t("thoughts.editor.dateAction", "日期"),
          onPress: handleChangeDate,
        },
        bioItem?.id
          ? {
              id: MORE_ACTION_IDS.iterate,
              label: t("thoughts.editor.iterate", "迭代"),
              onPress: handleIterate,
            }
          : null,
        bioItem?.id
          ? {
              id: MORE_ACTION_IDS.plant,
              label: t("thoughts.editor.plantMenuTitle", "建立规划"),
              onPress: handleOpenPlantMenu,
            }
          : null,
        {
          id: MORE_ACTION_IDS.tag,
          label: thoughtTagLabel
            ? t("thoughts.editor.setTag", "设置标签")
            : t("thoughts.editor.addTag", "添加标签"),
          onPress: () => setShowColorPicker(true),
        },
        {
          id: MORE_ACTION_IDS.graph,
          label: t("thoughts.editor.viewGraph", "查看关系图谱"),
          onPress: handleOpenMiniGraph,
        },
        bioItem?.id
          ? {
              id: MORE_ACTION_IDS.delete,
              label: t("thoughts.editor.deleteCurrentThought", "删除当前想法"),
              onPress: handleDelete,
              destructive: true,
            }
          : null,
      ].filter(Boolean),
    [
      bioItem?.id,
      handleChangeDate,
      handleDelete,
      handleIterate,
      handleOpenPlantMenu,
      handleOpenMiniGraph,
      setShowColorPicker,
      t,
      thoughtTagLabel,
    ],
  );

  const effectiveMoreActions = useMemo(
    () => (readOnly
      ? moreActions.filter((action) => action.id === MORE_ACTION_IDS.graph)
      : moreActions),
    [moreActions, readOnly],
  );

  const handleOpenMoreMenu = useCallback(() => {
    if (!effectiveMoreActions.length) return;

    const cancelButtonIndex = effectiveMoreActions.length;
    const destructiveButtonIndex = effectiveMoreActions.findIndex(
      (action) => action.destructive,
    );

    showActionSheetWithOptions(
      {
        options: [
          ...effectiveMoreActions.map((action) => action.label),
          t("common.cancel", "取消"),
        ],
        cancelButtonIndex,
        destructiveButtonIndex:
          destructiveButtonIndex >= 0 ? destructiveButtonIndex : undefined,
      },
      (buttonIndex) => {
        if (buttonIndex === cancelButtonIndex) return;
        effectiveMoreActions[buttonIndex]?.onPress?.();
      },
    );
  }, [effectiveMoreActions, t]);

  const handleMiniGraphNodePress = useCallback((node) => {
    if (!node?.id) return;

    const nodeId = String(node.id);
    const nodeType = node.type;
    setIsMiniGraphVisible(false);

    if (nodeType === "thought" || nodeType === "diary") {
      (async () => {
        try {
          const row = await getThought(nodeId);
          navigation.push("BioDetail", {
            bioItem: row
              ? { ...row, type: row.type || nodeType }
              : { id: nodeId, title: node.title, type: nodeType },
            onSave: null,
            onDelete: null,
          });
        } catch (error) {
          console.error("[MiniGraphNodePress] getThought failed:", error);
          navigation.push("BioDetail", {
            bioItem: { id: nodeId, title: node.title, type: nodeType },
            onSave: null,
            onDelete: null,
          });
        }
      })();
      return;
    }

    if (nodeType === "item") {
      (async () => {
        try {
          let fullItem = await getItem(nodeId);
          if (!fullItem && !Number.isNaN(Number(nodeId))) {
            fullItem = await getItem(Number(nodeId));
          }
          if (!fullItem) return;
          navigation.navigate("AddItem", {
            item: fullItem,
            categoryTitle: t("warehouse.detail.entityDetail", "实体详情"),
            onSave: async (updatedItem) => {
              await updateItemDB(updatedItem);
              return updatedItem.id;
            },
          });
        } catch (error) {
          console.error("[MiniGraphNodePress] getItem failed:", error);
        }
      })();
      return;
    }

    if (nodeType === "habit" || nodeType === "goal" || nodeType === "project") {
      (async () => {
        try {
          const planRow = await getPlanById(nodeId);
          if (!planRow) return;
          navigation.navigate("Main", {
            screen: "Schedule",
            params: { openPlan: planRow, openType: planRow.type },
          });
        } catch (error) {
          console.error("[MiniGraphNodePress] getPlan failed:", error);
        }
      })();
      return;
    }

    if (nodeType === "stage") {
      (async () => {
        try {
          const stageRow = await getStageById(nodeId);
          const parentPlanId = stageRow?.plan_id || node.parent_id;
          if (!parentPlanId) return;
          const parentPlan = await getPlanById(parentPlanId);
          if (!parentPlan) return;
          navigation.navigate("Main", {
            screen: "Schedule",
            params: { openPlan: parentPlan, openType: parentPlan.type },
          });
        } catch (error) {
          console.error("[MiniGraphNodePress] getStage failed:", error);
        }
      })();
      return;
    }

    if (nodeType === "category") {
      (async () => {
        try {
          if (nodeId === "__all__" || nodeId === "__uncategorized__") {
            const board = await getOrCreateUncategorizedBoard();
            if (board) {
              openWhiteboard(navigation, { board, categoryId: "__uncategorized__" });
            }
            return;
          }

          const board = await getOrCreateCategoryBoard(nodeId, node.title);
          if (board) {
            openWhiteboard(navigation, { board, categoryId: nodeId });
          }
        } catch (error) {
          console.error("[MiniGraphNodePress] getCategoryBoard failed:", error);
        }
      })();
      return;
    }

    console.warn("[MiniGraphNodePress] unsupported graph node type:", nodeType);
  }, [navigation, setIsMiniGraphVisible, t]);

  const handleDeletePreviewImage = useCallback(() => {
    if (readOnly) return;
    if (!previewImage || typeof previewImage === "string") return;

    if (previewImage.kind === "inline") {
      const nextContent = removeInlineImageFromContent(content, previewImage);
      if (nextContent !== content) {
        handleTextChange(nextContent);
      }
      setPreviewImage(null);
      return;
    }

    if (previewImage.kind === "bottom") {
      const currentImages = Array.isArray(images) ? images : [];
      const previewIndex = previewImage.index;
      const indexToRemove =
        Number.isInteger(previewIndex) && currentImages[previewIndex] === previewImage.uri
          ? previewIndex
          : currentImages.findIndex((uri) => uri === previewImage.uri);

      if (indexToRemove >= 0) {
        removeImage(indexToRemove);
      }
      setPreviewImage(null);
    }
  }, [
    content,
    handleTextChange,
    images,
    previewImage,
    readOnly,
    removeImage,
    setPreviewImage,
  ]);

  const dismissEditorKeyboardForModal = useCallback(() => {
    methodsRef.current?.blur?.();
    Keyboard.dismiss();
    setKeyboardVisible(false);
  }, [methodsRef, setKeyboardVisible]);

  const handleRequestDeleteInlineImage = useCallback(
    (uri, imageMeta = {}) => {
      if (readOnly) return;
      if (!uri) return;
      const inlineImage = {
        uri,
        ...(imageMeta || {}),
        kind: "inline",
        deletable: true,
      };

      dismissEditorKeyboardForModal();
      setSafeTimeout(() => {
        Alert.alert(
          t("thoughts.editor.deleteImageTitle", "删除图片"),
          t("thoughts.editor.deleteImageMessage", "确定删除这张图片？"),
          [
            { text: t("common.cancel", "取消"), style: "cancel" },
            {
              text: t("common.delete", "删除"),
              style: "destructive",
              onPress: () => {
                const nextContent = removeInlineImageFromContent(content, inlineImage);
                if (nextContent !== content) {
                  handleTextChange(nextContent);
                }
              },
            },
          ],
        );
      }, INLINE_IMAGE_DELETE_ALERT_DELAY_MS);
    },
    [
      content,
      dismissEditorKeyboardForModal,
      handleTextChange,
      readOnly,
      setSafeTimeout,
      t,
    ],
  );

  const handleRequestDeleteBottomImage = useCallback(
    (uri, index) => {
      if (readOnly) return;
      if (!uri) return;
      const currentImages = Array.isArray(images) ? images : [];
      const indexToRemove =
        Number.isInteger(index) && currentImages[index] === uri
          ? index
          : currentImages.findIndex((imageUri) => imageUri === uri);
      if (indexToRemove < 0) return;

      dismissEditorKeyboardForModal();
      setSafeTimeout(() => {
        Alert.alert(
          t("thoughts.editor.deleteImageTitle", "删除图片"),
          t("thoughts.editor.deleteImageMessage", "确定删除这张图片？"),
          [
            { text: t("common.cancel", "取消"), style: "cancel" },
            {
              text: t("common.delete", "删除"),
              style: "destructive",
              onPress: () => removeImage(indexToRemove),
            },
          ],
        );
      }, INLINE_IMAGE_DELETE_ALERT_DELAY_MS);
    },
    [
      dismissEditorKeyboardForModal,
      images,
      readOnly,
      removeImage,
      setSafeTimeout,
      t,
    ],
  );

  const animateTopBar = useCallback(
    (nextVisible) => {
      if (topBarVisibleRef.current === nextVisible) {
        return;
      }

      topBarVisibleRef.current = nextVisible;
      if (nextVisible) {
        setTopBarInteractive(true);
      }

      Animated.timing(topBarVisibility, {
        toValue: nextVisible ? 1 : 0,
        duration: nextVisible ? 110 : 180,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && !topBarVisibleRef.current) {
          setTopBarInteractive(false);
        }
      });
    },
    [topBarVisibility],
  );

  const handleBodyScroll = useCallback(
    (event) => {
      const y = Math.max(0, event.nativeEvent.contentOffset?.y || 0);
      const delta = y - lastScrollYRef.current;
      lastScrollYRef.current = y;

      if (y <= 12) {
        animateTopBar(true);
        return;
      }

      if (delta > 8 && y > 32) {
        animateTopBar(false);
        return;
      }

      if (delta < -4) {
        animateTopBar(true);
      }
    },
    [animateTopBar],
  );

  const topBarAnimatedStyle = useMemo(
    () => ({
      opacity: topBarVisibility,
      transform: [
        {
          translateY: topBarVisibility.interpolate({
            inputRange: [0, 1],
            outputRange: [-6, 0],
          }),
        },
      ],
    }),
    [topBarVisibility],
  );

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <KeyboardAvoidingView
        style={[styles.flex1, { paddingTop: insets.top }]}
        behavior={screenKeyboardAvoidBehavior}
        keyboardVerticalOffset={0}
      >
        <BioDetailBody
          navigation={navigation}
          readOnly={readOnly}
          title={title}
          setTitle={setTitle}
          thoughtColor={thoughtColor}
          thoughtTagLabel={thoughtTagLabel}
          setShowColorPicker={setShowColorPicker}
          content={content}
          images={images}
          isEditMode={isEditMode}
          setIsEditMode={setIsEditMode}
          handleTextChange={handleTextChange}
          setMentionState={setMentionState}
          contentSelection={contentSelection}
          setContentSelection={setContentSelection}
          methodsRef={methodsRef}
          setPreviewImage={setPreviewImage}
          onRequestDeleteInlineImage={handleRequestDeleteInlineImage}
          onRequestDeleteBottomImage={handleRequestDeleteBottomImage}
          iterationLogs={iterationLogs}
          setSelectedIterationLog={setSelectedIterationLog}
          plantedPlans={plantedPlans}
          backlinks={backlinks}
          mentionState={mentionState}
          handleSelectSuggestion={handleSelectSuggestion}
          toolbarContent={toolbarContent}
          handleCreateNewThought={handleCreateNewThought}
          handleCreateNewEntity={handleCreateNewEntity}
          handleJumpToEntity={handleJumpToEntity}
          keyboardVisible={keyboardVisible}
          handleUndo={handleUndo}
          handleRedo={handleRedo}
          canUndo={canUndo}
          canRedo={canRedo}
          pickImages={pickImages}
          pickInlineImage={pickInlineImage}
          removeImage={removeImage}
          onScroll={handleBodyScroll}
          actionMoments={actionMoments}
          momentDate={diaryDate}
          currentNodeId={bioItem?.id}
          onContextMentionNodesChange={setContextMentionNodes}
        />
      </KeyboardAvoidingView>

      <Animated.View
        pointerEvents={topBarInteractive ? "box-none" : "none"}
        style={[
          styles.detailTopBar,
          { top: Math.max(insets.top, 12) },
          topBarAnimatedStyle,
        ]}
      >
        <GlassIconButton
          onPress={() => navigation.goBack()}
          icon="chevron-back"
          size={40}
          iconSize={BIO_DETAIL_TOP_BAR_ICON_SIZE}
          materialVariant="overlay"
          iconStyle={styles.detailTopBarBackIcon}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        />
        <GlassIconButton
          onPress={handleOpenMoreMenu}
          icon="ellipsis-horizontal"
          size={40}
          iconSize={BIO_DETAIL_TOP_BAR_ICON_SIZE}
          materialVariant="overlay"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        />
      </Animated.View>

      <BioDetailModals
        previewImage={previewImage}
        setPreviewImage={setPreviewImage}
        onDeletePreviewImage={handleDeletePreviewImage}
        isCalendarVisible={isCalendarVisible}
        setIsCalendarVisible={setIsCalendarVisible}
        date={date}
        setDate={setDate}
        isMiniGraphVisible={isMiniGraphVisible}
        setIsMiniGraphVisible={setIsMiniGraphVisible}
        miniGraphData={miniGraphData}
        onMiniGraphNodePress={handleMiniGraphNodePress}
        selectedIterationLog={selectedIterationLog}
        setSelectedIterationLog={setSelectedIterationLog}
        handleDeleteLog={handleDeleteLog}
        showColorPicker={showColorPicker}
        setShowColorPicker={setShowColorPicker}
        thoughtColor={thoughtColor}
        setThoughtColor={setThoughtColor}
        thoughtTagLabel={thoughtTagLabel}
        setThoughtTagLabel={setThoughtTagLabel}
        showPlantMenu={showPlantMenu}
        setShowPlantMenu={setShowPlantMenu}
        plantAs={plantAs}
      />
    </SafeAreaView>
  );
}

import React, { useEffect, useCallback, useMemo, useRef, useState } from "react";
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import styles, { BIO_DETAIL_TOP_BAR_ICON_SIZE } from "./BioDetailScreen.styles";
import useBioEditor from "@engines/thought-template/useBioEditor";
import BioDetailBody from "../components/bio-detail/BioDetailBody";
import BioDetailModals from "../components/bio-detail/BioDetailModals";
import GlassIconButton from "@shared/components/ui/GlassAddButton";
import { showActionSheetWithOptions } from "@shared/services/platformDialogs";
import { screenKeyboardAvoidBehavior } from "@shared/platform/platformCapabilities";

const INLINE_IMAGE_REGEX = /!\[[^\]]*\]\(([^)]+)\)/g;

function cleanupAfterImageRemoval(text) {
  const nextText = text || "";
  if (!nextText.trim()) return "";
  return nextText.replace(/\n{3,}/g, "\n\n");
}

function removeInlineImageFromContent(text, previewImage) {
  const source = text || "";
  if (!source || !previewImage?.uri) return source;

  const { raw, globalStart, globalEnd, uri } = previewImage;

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

  if (raw) {
    const rawIndex = source.indexOf(raw);
    if (rawIndex >= 0) {
      return cleanupAfterImageRemoval(
        source.slice(0, rawIndex) + source.slice(rawIndex + raw.length),
      );
    }
  }

  const regex = new RegExp(INLINE_IMAGE_REGEX.source, "g");
  let match;
  while ((match = regex.exec(source)) !== null) {
    if (match[1] === uri) {
      return cleanupAfterImageRemoval(
        source.slice(0, match.index) + source.slice(match.index + match[0].length),
      );
    }
  }

  return source;
}

export default function BioDetailScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const topBarVisibility = useRef(new Animated.Value(1)).current;
  const topBarVisibleRef = useRef(true);
  const lastScrollYRef = useRef(0);
  const [topBarInteractive, setTopBarInteractive] = useState(true);
  const {
    bioItem,
    onSave,
    onDelete,
    linkedEntity,
    defaultTitle,
    defaultContent,
    defaultParentId,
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
  } = useBioEditor({
    bioItem,
    onSave,
    onDelete,
    linkedEntity,
    defaultTitle,
    defaultContent,
    defaultParentId,
    navigation,
  });

  // 监听键盘显示/隐藏
  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboardVisible(true),
    );
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
      setIsEditMode(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [setIsEditMode, setKeyboardVisible]);

  // ── beforeRemove：页面被移除时自动保存（覆盖右滑返回、goBack 等所有场景）──
  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", () => {
      // 立即保存（取消 debounce timer）
      saveNowRef.current();
    });
    return unsubscribe;
  }, [navigation, saveNowRef]);

  const moreActions = useMemo(
    () =>
      [
        { label: "修改日期", onPress: handleChangeDate },
        bioItem?.id ? { label: "生成迭代", onPress: handleIterate } : null,
        bioItem?.id
          ? { label: "种植为...", onPress: () => setShowPlantMenu(true) }
          : null,
        {
          label: thoughtTagLabel ? "设置标签" : "添加标签",
          onPress: () => setShowColorPicker(true),
        },
        { label: "查看关系图谱", onPress: handleOpenMiniGraph },
        bioItem?.id
          ? { label: "删除想法", onPress: handleDelete, destructive: true }
          : null,
      ].filter(Boolean),
    [
      bioItem?.id,
      handleChangeDate,
      handleDelete,
      handleIterate,
      handleOpenMiniGraph,
      setShowColorPicker,
      setShowPlantMenu,
      thoughtTagLabel,
    ],
  );

  const handleOpenMoreMenu = useCallback(() => {
    if (!moreActions.length) return;

    const cancelButtonIndex = moreActions.length;
    const destructiveButtonIndex = moreActions.findIndex(
      (action) => action.destructive,
    );

    showActionSheetWithOptions(
      {
        options: [...moreActions.map((action) => action.label), "取消"],
        cancelButtonIndex,
        destructiveButtonIndex:
          destructiveButtonIndex >= 0 ? destructiveButtonIndex : undefined,
      },
      (buttonIndex) => {
        if (buttonIndex === cancelButtonIndex) return;
        moreActions[buttonIndex]?.onPress?.();
      },
    );
  }, [moreActions]);

  const handleDeletePreviewImage = useCallback(() => {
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
    removeImage,
    setPreviewImage,
  ]);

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
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={screenKeyboardAvoidBehavior}
        keyboardVerticalOffset={0}
      >
        <BioDetailBody
          navigation={navigation}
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
          iterationLogs={iterationLogs}
          setSelectedIterationLog={setSelectedIterationLog}
          plantedPlans={plantedPlans}
          backlinks={backlinks}
          onSave={onSave}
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

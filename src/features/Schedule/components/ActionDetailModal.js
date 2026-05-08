import React, { useCallback, useMemo, useRef } from "react";
import { View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { syncMentionLinks, updatePlanDetails } from "@shared/database";
import { getTodayDate } from "@shared/utils/date";
import { getStyles } from "./ActionDetailModal.styles";
import useActionDetail from "../hooks/useActionDetail";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import ActionDetailHeader from "./action-detail/ActionDetailHeader";
import ActionDetailContent from "./action-detail/ActionDetailContent";
import ActionDetailAuxModals from "./action-detail/ActionDetailAuxModals";
import ScheduleHorizontalDetailModal from "./ScheduleHorizontalDetailModal";

const parseImages = (rawImages) => {
  if (Array.isArray(rawImages)) {
    return rawImages;
  }
  if (!rawImages || typeof rawImages !== "string") {
    return [];
  }
  try {
    const parsed = JSON.parse(rawImages);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const ActionDetailModal = ({
  visible,
  onClose,
  habit,
  parentPlan,
  habitLogs,
  linkedItems = [],
  onCheckIn,
  onUpdate,
  onDelete,
  onUpdateParent,
  onUpdateItems,
  isCreateMode = false,
  onCreate,
  initialTime,
  initialDate,
  initialTitle,
  initialContent,
  initialImages,
  nativeStack = false,
}) => {
  const navigation = useNavigation();
  const closeRef = useRef(onClose);
  const closeWithTransition = useCallback((afterClose) => {
    closeRef.current?.(afterClose);
  }, []);
  const detail = useActionDetail({
    visible,
    onClose: closeWithTransition,
    habit,
    parentPlan,
    habitLogs,
    linkedItems,
    onCheckIn,
    onUpdate,
    onDelete,
    onUpdateParent,
    onUpdateItems,
    isCreateMode,
    onCreate,
    initialTime,
    initialDate,
    initialTitle,
    initialContent,
    initialImages,
  });

  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getStyles(ac), [ac]);

  const handleOpenThoughtTemplate = useCallback(() => {
    if (!isCreateMode && !habit) {
      return;
    }

    const sourceHabit = detail.localHabit || habit || {};
    const bioItem = {
      id: isCreateMode ? null : habit.id,
      title: isCreateMode
        ? detail.titleInput || ""
        : sourceHabit.title || habit.title || "",
      content: isCreateMode
        ? detail.createNote || ""
        : detail.content || sourceHabit.content || "",
      date: isCreateMode
        ? detail.createStartDate || getTodayDate()
        : sourceHabit.start_date || habit.start_date || getTodayDate(),
      images: isCreateMode
        ? detail.images || []
        : parseImages(sourceHabit.images || habit.images),
      type: sourceHabit.type || habit?.type || "habit",
      source: isCreateMode ? "auto" : undefined,
    };

    const openEditor = () => {
      navigation.navigate("BioDetail", {
        bioItem,
        onSave: async (updatedItem) => {
          if (isCreateMode) {
            const nextTitle = updatedItem.title || "";
            const nextContent = updatedItem.content || "";
            const nextImages = Array.isArray(updatedItem.images) ? updatedItem.images : [];
            if (nextTitle.trim()) {
              detail.setTitleInput(nextTitle);
            }
            detail.setCreateNote(nextContent);
            detail.setContent(nextContent);
            detail.setImages(nextImages);
            detail.setLocalHabit((previous) => ({
              ...(previous || sourceHabit),
              title: nextTitle.trim() || previous?.title || sourceHabit.title || "",
              content: nextContent,
              start_date: updatedItem.date || detail.createStartDate || null,
              images: nextImages.length > 0 ? JSON.stringify(nextImages) : null,
            }));
            return null;
          }

          await updatePlanDetails(
            habit.id,
            updatedItem.title,
            updatedItem.content,
            updatedItem.date,
            sourceHabit.end_date || habit.end_date || null,
            updatedItem.images,
          );
          await syncMentionLinks(
            habit.id,
            sourceHabit.type || habit.type || "habit",
            updatedItem.content || "",
          );
          detail.setTitleInput(updatedItem.title);
          detail.setContent(updatedItem.content || "");
          detail.setImages(Array.isArray(updatedItem.images) ? updatedItem.images : []);
          detail.setLocalHabit((previous) => ({
            ...(previous || sourceHabit || habit),
            title: updatedItem.title,
            content: updatedItem.content || "",
            start_date: updatedItem.date || null,
            images: updatedItem.images ? JSON.stringify(updatedItem.images) : null,
          }));
          onUpdate?.();
          return habit.id;
        },
      });
    };

    if (nativeStack) {
      openEditor();
      return;
    }

    closeWithTransition(openEditor);
  }, [closeWithTransition, detail, habit, isCreateMode, nativeStack, navigation, onUpdate]);

  if (!visible) {
    return null;
  }

  if (!isCreateMode && !habit) {
    return null;
  }

  const modalState = {
    ...detail,
    ac,
    styles,
    habit,
    linkedItems,
    onClose: closeWithTransition,
    onUpdate,
    onUpdateParent,
    onUpdateItems,
    isCreateMode,
    handleOpenThoughtTemplate,
  };

  return (
    <ScheduleHorizontalDetailModal
      visible={visible}
      onClose={onClose}
      nativeStack={nativeStack}
    >
      {({ requestClose }) => {
        closeRef.current = requestClose;

        return (
          <View style={[styles.container, { backgroundColor: ac.pageBg }]}>
            <ActionDetailContent detail={modalState} />
            <View pointerEvents="box-none" style={styles.headerOverlay}>
              <ActionDetailHeader detail={modalState} />
            </View>
            <ActionDetailAuxModals detail={modalState} />
          </View>
        );
      }}
    </ScheduleHorizontalDetailModal>
  );
};

export default React.memo(ActionDetailModal);

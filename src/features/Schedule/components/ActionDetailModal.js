import React, { useCallback, useMemo } from "react";
import { View, Modal } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { syncMentionLinks, updatePlanDetails } from "@shared/database";
import { getTodayDate } from "@shared/utils/date";
import { getStyles } from "./ActionDetailModal.styles";
import useActionDetail from "../hooks/useActionDetail";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import ActionDetailHeader from "./action-detail/ActionDetailHeader";
import ActionDetailContent from "./action-detail/ActionDetailContent";
import ActionDetailAuxModals from "./action-detail/ActionDetailAuxModals";
import ScheduleSwipeDismissView from "./ScheduleSwipeDismissView";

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
}) => {
  const navigation = useNavigation();
  const detail = useActionDetail({
    visible,
    onClose,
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
  });

  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getStyles(ac), [ac]);

  const handleOpenThoughtTemplate = useCallback(() => {
    const source = detail.localHabit || habit;
    if (isCreateMode || !source?.id) {
      return;
    }

    const bioItem = {
      id: source.id,
      title: detail.titleInput || source.title || "",
      content: detail.content || source.content || "",
      date: source.start_date || getTodayDate(),
      images: parseImages(source.images),
      type: source.type || "habit",
    };

    onClose && onClose();
    setTimeout(() => {
      navigation.navigate("BioDetail", {
        bioItem,
        onSave: async (updatedItem) => {
          await updatePlanDetails(
            source.id,
            updatedItem.title,
            updatedItem.content,
            updatedItem.date,
            source.end_date || null,
            updatedItem.images,
          );
          await syncMentionLinks(
            source.id,
            source.type || "habit",
            updatedItem.content || "",
          );
          onUpdate && onUpdate();
          return source.id;
        },
      });
    }, 350);
  }, [
    detail.content,
    detail.localHabit,
    detail.titleInput,
    habit,
    isCreateMode,
    navigation,
    onClose,
    onUpdate,
  ]);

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
    onClose,
    onUpdate,
    onUpdateParent,
    onUpdateItems,
    isCreateMode,
    handleOpenThoughtTemplate,
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <ScheduleSwipeDismissView onDismiss={onClose} resetKey={visible}>
        <View style={[styles.container, { backgroundColor: ac.pageBg }]}>
          <ActionDetailContent detail={modalState} />
          <View pointerEvents="box-none" style={styles.headerOverlay}>
            <ActionDetailHeader detail={modalState} />
          </View>
          <ActionDetailAuxModals detail={modalState} />
        </View>
      </ScheduleSwipeDismissView>
    </Modal>
  );
};

export default React.memo(ActionDetailModal);

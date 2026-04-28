import React, { useCallback, useMemo, useRef } from "react";
import { View } from "react-native";
import { getStyles } from "./ActionDetailModal.styles";
import useActionDetail from "../hooks/useActionDetail";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import ActionDetailHeader from "./action-detail/ActionDetailHeader";
import ActionDetailContent from "./action-detail/ActionDetailContent";
import ActionDetailAuxModals from "./action-detail/ActionDetailAuxModals";
import ScheduleHorizontalDetailModal from "./ScheduleHorizontalDetailModal";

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
  });

  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getStyles(ac), [ac]);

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
  };

  return (
    <ScheduleHorizontalDetailModal visible={visible} onClose={onClose}>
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

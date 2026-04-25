import React, { useMemo } from "react";
import { View, Modal } from "react-native";
import { getStyles } from "./ActionDetailModal.styles";
import useActionDetail from "../hooks/useActionDetail";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import ActionDetailHeader from "./action-detail/ActionDetailHeader";
import ActionDetailContent from "./action-detail/ActionDetailContent";
import ActionDetailAuxModals from "./action-detail/ActionDetailAuxModals";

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
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: ac.modalBg }]}>
        <ActionDetailHeader detail={modalState} />
        <ActionDetailContent detail={modalState} />
        <ActionDetailAuxModals detail={modalState} />
      </View>
    </Modal>
  );
};

export default React.memo(ActionDetailModal);

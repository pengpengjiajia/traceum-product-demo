/**
 * useItemModalPicker
 *
 * 管理 AddItemScreen 中所有瞬态 Modal / 选择器状态：
 *   - 系统选择器 / 系统输入框（platformDialogs）
 *   - CustomCalendarModal（日期选择）
 *   - ImageCropModal（图片裁剪）
 *
 * 任何需要打开这些 Modal 的逻辑都通过此 hook 的 API 操作，
 * 不再直接 setState 在 AddItemScreen 主体中散落。
 */

import { useState, useCallback } from 'react';
import {
  prompt,
  showActionSheetWithOptions,
} from "@shared/services/platformDialogs";
import { useLanguage } from "@shared/i18n";

export function useItemModalPicker({
  basicProperties,
  setBasicProperties,
  onBasicPropertiesValueChange,
}) {
  const { t } = useLanguage();

  /**
   * openPicker(config) — 打开系统级选择器或输入框。
   * iOS 走 Alert.prompt / ActionSheetIOS；其它平台走 platformDialogs fallback。
   */
  const openPicker = useCallback((config = {}) => {
    if (config.showInput) {
      prompt(
        config.title || t("warehouse.detail.input", "输入"),
        config.subtitle || config.inputPlaceholder || "",
        [
          { text: t("common.cancel", "取消"), style: "cancel" },
          {
            text: config.inputSubmitLabel || t("common.confirm", "确定"),
            onPress: (text) => {
              const value = (text || "").trim();
              if (value) {
                config.onInputSubmit?.(value);
              }
            },
          },
        ],
        "plain-text",
        "",
      );
      return;
    }

    const options = config.options || [];
    if (options.length === 0) return;

    const labels = options.map((option) =>
      `${option.icon ? `${option.icon} ` : ""}${option.label}`,
    );
    const cancelButtonIndex = labels.length;
    showActionSheetWithOptions(
      {
        title: config.title,
        message: config.subtitle,
        options: [...labels, t("common.cancel", "取消")],
        cancelButtonIndex,
      },
      (buttonIndex) => {
        if (buttonIndex === cancelButtonIndex) return;
        options[buttonIndex]?.onPress?.();
      },
    );
  }, [t]);

  // ── CustomCalendarModal ──
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [editingDatePropIndex, setEditingDatePropIndex] = useState(null);

  const openCalendar = useCallback((propIndex) => {
    setEditingDatePropIndex(propIndex);
    setIsCalendarVisible(true);
  }, []);

  const handleDateSelect = useCallback((selectedDate) => {
    if (editingDatePropIndex !== null) {
      setBasicProperties(prev => {
        const arr = [...prev];
        arr[editingDatePropIndex] = { ...arr[editingDatePropIndex], value: selectedDate };
        return arr;
      });
      onBasicPropertiesValueChange?.();
    }
    setIsCalendarVisible(false);
    setEditingDatePropIndex(null);
  }, [editingDatePropIndex, onBasicPropertiesValueChange, setBasicProperties]);

  const closeCalendar = useCallback(() => {
    setIsCalendarVisible(false);
    setEditingDatePropIndex(null);
  }, []);

  // ── ImageCropModal ──
  const [isCropModalVisible, setIsCropModalVisible] = useState(false);
  const [tempImageUri, setTempImageUri] = useState(null);

  const openCropModal = useCallback((uri) => {
    setTempImageUri(uri);
    setIsCropModalVisible(true);
  }, []);

  const closeCropModal = useCallback(() => setIsCropModalVisible(false), []);

  return {
    // 系统选择器 / 输入框
    openPicker,
    // CustomCalendarModal
    isCalendarVisible,
    editingDatePropIndex,
    openCalendar,
    handleDateSelect,
    closeCalendar,
    selectedDateValue: editingDatePropIndex !== null
      ? basicProperties[editingDatePropIndex]?.value || ''
      : '',
    // ImageCropModal
    isCropModalVisible,
    tempImageUri,
    openCropModal,
    closeCropModal,
  };
}

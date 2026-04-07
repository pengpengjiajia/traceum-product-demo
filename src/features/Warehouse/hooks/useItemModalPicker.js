/**
 * useItemModalPicker
 *
 * 管理 AddItemScreen 中所有瞬态 Modal / 选择器状态：
 *   - OptionPickerModal（通用多选/输入选择器）
 *   - CustomCalendarModal（日期选择）
 *   - ImageCropModal（图片裁剪）
 *
 * 任何需要打开这些 Modal 的逻辑都通过此 hook 的 API 操作，
 * 不再直接 setState 在 AddItemScreen 主体中散落。
 */

import { useState, useCallback } from 'react';

export function useItemModalPicker({ basicProperties, setBasicProperties }) {
  // ── OptionPickerModal ──
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerConfig, setPickerConfig] = useState({
    title: '', subtitle: '', options: [], showInput: false,
    inputPlaceholder: '', inputSubmitLabel: '确认', onInputSubmit: null,
  });
  const [pickerInputValue, setPickerInputValue] = useState('');

  /**
   * openPicker(config) — 一次性配置并打开选择器
   * config 字段同 pickerConfig，传入后自动 reset inputValue
   */
  const openPicker = useCallback((config) => {
    setPickerConfig(prev => ({ ...prev, ...config }));
    setPickerInputValue('');
    setPickerVisible(true);
  }, []);

  const closePicker = useCallback(() => setPickerVisible(false), []);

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
    }
    setIsCalendarVisible(false);
    setEditingDatePropIndex(null);
  }, [editingDatePropIndex, setBasicProperties]);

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
    // OptionPickerModal
    pickerVisible,
    pickerConfig,
    setPickerConfig,
    pickerInputValue,
    setPickerInputValue,
    openPicker,
    closePicker,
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

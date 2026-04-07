/**
 * useItemTemplate
 *
 * 管理实体模板系统的完整状态与 CRUD：
 *   - customFields（自定义区块列表）
 *   - fieldTemplates（区块标题模板库）
 *   - detailTemplates（整体详情模板库）
 *   - activeTemplateName（当前激活模板名）
 *
 * 同时负责「添加自定义区块」的 pickerConfig 构建，
 * 所以需要接收 openPicker（来自 useItemModalPicker）以触发选择器。
 */

import { useState, useEffect, useCallback } from 'react';
import {
  getFieldTemplates,
  insertFieldTemplate,
  updateFieldTemplate,
  getDetailTemplates,
  insertDetailTemplate,
  deleteDetailTemplate,
} from '@shared/database';

export function useItemTemplate({ item, openPicker }) {
  // ── 状态 ──
  const [customFields, setCustomFields] = useState(() => {
    if (item?.customFields && item.customFields.length > 0) return item.customFields;
    return [];
  });
  const [fieldTemplates, setFieldTemplates] = useState([]);
  const [detailTemplates, setDetailTemplates] = useState([]);
  const [activeTemplateName, setActiveTemplateName] = useState('当前模板');

  // ── 初始化：从 DB 加载模板库 ──
  useEffect(() => {
    getFieldTemplates().then(tpls => setFieldTemplates(tpls));
    getDetailTemplates().then(tpls => setDetailTemplates(tpls));
  }, []);

  // ── 更新单个区块 ──
  const handleUpdateField = useCallback((fieldIndex, updated) => {
    setCustomFields(prev => {
      const arr = [...prev];
      arr[fieldIndex] = updated;
      return arr;
    });
  }, []);

  // ── 删除单个区块 ──
  const handleDeleteField = useCallback((fieldIndex) => {
    setCustomFields(prev => prev.filter((_, i) => i !== fieldIndex));
  }, []);

  // ── 删除区块内的某个 Tag，并同步更新模板库 ──
  const handleDeleteTag = useCallback((fieldIndex, deletedTag, fieldTemplatesSnapshot) => {
    setCustomFields(prev => {
      const arr = [...prev];
      arr[fieldIndex] = { ...arr[fieldIndex], tags: arr[fieldIndex].tags.filter(t => t !== deletedTag) };
      return arr;
    });
    const matchedTemplate = fieldTemplatesSnapshot.find(t => t.title === fieldTemplatesSnapshot[fieldIndex]?.title);
    if (matchedTemplate && matchedTemplate.presetTags.includes(deletedTag)) {
      const newPresetTags = matchedTemplate.presetTags.filter(t => t !== deletedTag);
      updateFieldTemplate(matchedTemplate.id, matchedTemplate.title, newPresetTags).then(() => {
        getFieldTemplates().then(tpls => setFieldTemplates(tpls));
      });
    }
  }, []);

  // ── 打开「添加自定义区块」选择器 ──
  const handleOpenAddBlock = useCallback(() => {
    const commonBlocks = ['购买动机', '阅读动机', '核心收获', '搭配场景'];
    openPicker({
      title: '添加区块',
      subtitle: '选择一个模板或新建',
      showInput: false,
      options: [
        ...commonBlocks.map(blockTitle => ({
          label: blockTitle,
          onPress: () => {
            setCustomFields(prev => [
              ...prev,
              { id: 'field_' + Date.now(), title: blockTitle, content: '', tags: [] },
            ]);
          },
        })),
        {
          icon: '✨',
          label: '新建自定义区块',
          onPress: () => {
            openPicker({
              title: '新建区块',
              subtitle: '请输入区块标题',
              showInput: true,
              options: [],
              inputPlaceholder: '输入区块标题',
              inputSubmitLabel: '创建',
              onInputSubmit: (title) => {
                setCustomFields(prev => [
                  ...prev,
                  { id: 'field_' + Date.now(), title, content: '', tags: [] },
                ]);
                insertFieldTemplate(title, []).then(() => {
                  getFieldTemplates().then(tpls => setFieldTemplates(tpls));
                });
              },
            });
          },
        },
      ],
    });
  }, [openPicker]);

  return {
    // 状态
    customFields,
    setCustomFields,
    fieldTemplates,
    setFieldTemplates,
    detailTemplates,
    setDetailTemplates,
    activeTemplateName,
    setActiveTemplateName,
    // 操作
    handleUpdateField,
    handleDeleteField,
    handleDeleteTag,
    handleOpenAddBlock,
    // DB helpers（TemplateSwitcher 需要直接调用）
    getDetailTemplates,
    insertDetailTemplate,
    deleteDetailTemplate,
    insertFieldTemplate,
    getFieldTemplates,
  };
}

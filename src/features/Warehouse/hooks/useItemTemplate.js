/**
 * useItemTemplate
 *
 * 管理实体模板系统的完整状态与 CRUD：
 *   - customFields（自定义区块列表）
 *   - fieldTemplates（区块标题模板库）
 *   - detailTemplates（整体详情模板库）
 *   - activeTemplateName（当前激活模板名）
 *
 * 同时负责「添加自定义区块」的系统选择器配置，
 * 所以需要接收 openPicker（来自 useItemModalPicker）以触发系统 ActionSheet / prompt。
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  getFieldTemplates,
  insertFieldTemplate,
  updateFieldTemplate,
  getDetailTemplates,
  insertDetailTemplate,
  updateDetailTemplate,
  deleteDetailTemplate,
} from '@shared/database';

const CURRENT_TEMPLATE_NAME = "当前模板";
const START_DATE_LABEL = "开始日期";
const LEGACY_START_DATE_LABEL = "开始使用";

const normalizeInfoLabel = (label, type) => {
  const trimmedLabel = typeof label === "string" ? label.trim() : "";
  if (type === "date" && trimmedLabel === LEGACY_START_DATE_LABEL) {
    return START_DATE_LABEL;
  }
  return trimmedLabel;
};

const normalizeInfoFields = (properties = []) =>
  properties
    .map((property) => {
      const type = property.type || "text";
      return {
        label: normalizeInfoLabel(property.label, type),
        type,
      };
    })
    .filter((property) => property.label);

export function useItemTemplate({ item, openPicker }) {
  // ── 状态 ──
  const [customFields, setCustomFields] = useState(() => {
    if (item?.customFields && item.customFields.length > 0) return item.customFields;
    return [];
  });
  const [fieldTemplates, setFieldTemplates] = useState([]);
  const [detailTemplates, setDetailTemplatesState] = useState([]);
  const [activeTemplateName, setActiveTemplateNameState] = useState(CURRENT_TEMPLATE_NAME);
  const detailTemplatesRef = useRef(detailTemplates);
  const activeTemplateNameRef = useRef(activeTemplateName);

  const setDetailTemplates = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(detailTemplatesRef.current) : nextValue;
    detailTemplatesRef.current = resolvedValue;
    setDetailTemplatesState(resolvedValue);
  }, []);

  const setActiveTemplateName = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(activeTemplateNameRef.current) : nextValue;
    activeTemplateNameRef.current = resolvedValue;
    setActiveTemplateNameState(resolvedValue);
  }, []);

  // ── 初始化：从 DB 加载模板库 ──
  useEffect(() => {
    getFieldTemplates().then(tpls => setFieldTemplates(tpls));
    getDetailTemplates().then(tpls => setDetailTemplates(tpls));
  }, [setDetailTemplates]);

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

  const syncActiveTemplateInfoFields = useCallback(
    async (nextBasicProperties) => {
      const currentTemplateName = activeTemplateNameRef.current;
      if (currentTemplateName === CURRENT_TEMPLATE_NAME) return;

      const activeTemplate = detailTemplatesRef.current.find(
        (template) => template.name === currentTemplateName,
      );
      if (!activeTemplate) return;

      const nextInfoFields = normalizeInfoFields(nextBasicProperties);
      const nextTemplate = {
        ...activeTemplate,
        infoFields: nextInfoFields,
      };

      setDetailTemplates((prev) =>
        prev.map((template) =>
          template.id === activeTemplate.id ? nextTemplate : template,
        ),
      );

      try {
        await updateDetailTemplate(
          activeTemplate.id,
          nextInfoFields,
          activeTemplate.customBlocks || [],
        );
      } catch (error) {
        console.error("syncActiveTemplateInfoFields failed", error);
        setDetailTemplates((prev) =>
          prev.map((template) =>
            template.id === activeTemplate.id ? activeTemplate : template,
          ),
        );
      }
    },
    [setDetailTemplates],
  );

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
    syncActiveTemplateInfoFields,
    // DB helpers（TemplateSwitcher 需要直接调用）
    getDetailTemplates,
    insertDetailTemplate,
    updateDetailTemplate,
    deleteDetailTemplate,
    insertFieldTemplate,
    getFieldTemplates,
  };
}

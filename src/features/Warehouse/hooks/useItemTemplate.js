/**
 * useItemTemplate
 *
 * 管理实体模板系统的完整状态与 CRUD：
 *   - customFields（自定义区块列表）
 *   - fieldTemplates（区块标题模板库）
 *   - detailTemplates（整体详情模板库）
 *   - activeTemplateId（当前绑定模板 id；自定义模式不是模板）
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
import { useLanguage } from "@shared/i18n";
import { CUSTOM_DETAIL_MODE } from "../constants/detailTemplate";
import { getWarehouseDetailLabel } from "../utils/displayLabels";

const DATE_LABEL = "日期";
const PRICE_LABEL = "价格";
const HISTORICAL_DATE_LABEL = "历史日期";
const HISTORICAL_PRICE_LABEL = "历史价格";
const LEGACY_DATE_LABELS = new Set(["开始日期", "开始使用"]);
const LIFECYCLE_INFO_LABELS = new Set(["开始落灰", "告别日期"]);

const normalizeInfoLabel = (label, type) => {
  const trimmedLabel = typeof label === "string" ? label.trim() : "";
  if (type === "date" && LEGACY_DATE_LABELS.has(trimmedLabel)) {
    return DATE_LABEL;
  }
  return trimmedLabel;
};

const isLifecycleInfoField = (property) =>
  LIFECYCLE_INFO_LABELS.has(
    normalizeInfoLabel(property?.label, property?.type || "text"),
  );

const getHistoricalTextLabel = (label, type) => {
  if (type === "date" && (label === DATE_LABEL || LEGACY_DATE_LABELS.has(label))) {
    return HISTORICAL_DATE_LABEL;
  }
  if (type === "price" && label === PRICE_LABEL) {
    return HISTORICAL_PRICE_LABEL;
  }
  return label;
};

const normalizeInfoFields = (properties = []) => {
  let hasCoreDate = false;
  let hasPrice = false;

  return properties
    .filter((property) => !isLifecycleInfoField(property))
    .map((property) => {
      const originalType = property.type || "text";
      const originalLabel = normalizeInfoLabel(property.label, originalType);
      let type = originalType;
      let label = originalLabel;

      if (originalType === "date") {
        if (!hasCoreDate) {
          hasCoreDate = true;
          label = DATE_LABEL;
        } else {
          type = "text";
          label = getHistoricalTextLabel(originalLabel, originalType);
        }
      }

      if (originalType === "price") {
        if (!hasPrice) {
          hasPrice = true;
          label = PRICE_LABEL;
        } else {
          type = "text";
          label = getHistoricalTextLabel(originalLabel, originalType);
        }
      }

      return { label, type };
    })
    .filter((property) => property.label);
};

const normalizeCustomBlocks = (fields = [], fieldTemplates = [], existingBlocks = []) =>
  fields
    .map((field) => {
      const title = typeof field?.title === "string" ? field.title.trim() : "";
      if (!title) return null;

      const fieldTemplate = fieldTemplates.find((template) => template.title === title);
      const existingBlock = existingBlocks.find((block) => block.title === title);

      return {
        title,
        presetTags:
          fieldTemplate?.presetTags ||
          existingBlock?.presetTags ||
          [],
      };
    })
    .filter(Boolean);

const areTemplatePartsEqual = (left, right) =>
  JSON.stringify(left || []) === JSON.stringify(right || []);

const safeParseJsonArray = (value) => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_error) {
    return [];
  }
};

const getInitialCustomFields = (item) => {
  if (Array.isArray(item?.customFields) && item.customFields.length > 0) {
    return item.customFields;
  }
  return safeParseJsonArray(item?.custom_fields);
};

const getInitialDetailTemplateId = (item) =>
  item?.detailTemplateId || item?.detail_template_id || CUSTOM_DETAIL_MODE;

export function useItemTemplate({ item, openPicker, onCustomFieldsChange }) {
  const { t } = useLanguage();

  // ── 状态 ──
  const [customFields, setCustomFieldsState] = useState(() => {
    return getInitialCustomFields(item);
  });
  const [fieldTemplates, setFieldTemplatesState] = useState([]);
  const [detailTemplates, setDetailTemplatesState] = useState([]);
  const [activeTemplateId, setActiveTemplateIdState] = useState(
    getInitialDetailTemplateId(item),
  );
  const customFieldsRef = useRef(customFields);
  const fieldTemplatesRef = useRef(fieldTemplates);
  const detailTemplatesRef = useRef(detailTemplates);
  const activeTemplateIdRef = useRef(activeTemplateId);
  const templatePersistQueueRef = useRef(Promise.resolve());

  const persistTemplateSnapshot = useCallback((templateId) => {
    templatePersistQueueRef.current = templatePersistQueueRef.current
      .catch(() => {})
      .then(async () => {
        const latestTemplate = detailTemplatesRef.current.find(
          (template) => template.id === templateId,
        );
        if (!latestTemplate) return;

        await updateDetailTemplate(
          latestTemplate.id,
          latestTemplate.infoFields || [],
          latestTemplate.customBlocks || [],
        );
      })
      .catch((error) => {
        console.error("persistTemplateSnapshot failed", error);
      });

    return templatePersistQueueRef.current;
  }, []);

  const flushTemplateStructureSync = useCallback(async () => {
    await templatePersistQueueRef.current.catch((error) => {
      console.error("flushTemplateStructureSync failed", error);
    });
  }, []);

  const setFieldTemplates = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(fieldTemplatesRef.current) : nextValue;
    fieldTemplatesRef.current = resolvedValue;
    setFieldTemplatesState(resolvedValue);
  }, []);

  const setDetailTemplates = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(detailTemplatesRef.current) : nextValue;
    detailTemplatesRef.current = resolvedValue;
    setDetailTemplatesState(resolvedValue);
  }, []);

  const setActiveTemplateId = useCallback((nextValue) => {
    const resolvedValue =
      typeof nextValue === "function" ? nextValue(activeTemplateIdRef.current) : nextValue;
    activeTemplateIdRef.current = resolvedValue || CUSTOM_DETAIL_MODE;
    setActiveTemplateIdState(resolvedValue || CUSTOM_DETAIL_MODE);
  }, []);

  const syncActiveTemplateCustomBlocks = useCallback(
    async (nextCustomFields) => {
      const currentTemplateId = activeTemplateIdRef.current;
      if (currentTemplateId === CUSTOM_DETAIL_MODE) return;

      const activeTemplate = detailTemplatesRef.current.find(
        (template) => template.id === currentTemplateId,
      );
      if (!activeTemplate) return;

      const nextCustomBlocks = normalizeCustomBlocks(
        nextCustomFields,
        fieldTemplatesRef.current,
        activeTemplate.customBlocks || [],
      );
      if (areTemplatePartsEqual(nextCustomBlocks, activeTemplate.customBlocks || [])) {
        return;
      }

      const nextTemplate = {
        ...activeTemplate,
        customBlocks: nextCustomBlocks,
      };

      setDetailTemplates((prev) =>
        prev.map((template) =>
          template.id === activeTemplate.id ? nextTemplate : template,
        ),
      );
      await persistTemplateSnapshot(activeTemplate.id);
    },
    [persistTemplateSnapshot, setDetailTemplates],
  );

  const setCustomFields = useCallback(
    (nextValue) => {
      const resolvedValue =
        typeof nextValue === "function" ? nextValue(customFieldsRef.current) : nextValue;
      customFieldsRef.current = resolvedValue;
      setCustomFieldsState(resolvedValue);
      onCustomFieldsChange?.(resolvedValue);
      void syncActiveTemplateCustomBlocks(resolvedValue);
    },
    [onCustomFieldsChange, syncActiveTemplateCustomBlocks],
  );

  // ── 初始化：从 DB 加载模板库 ──
  useEffect(() => {
    getFieldTemplates().then(tpls => setFieldTemplates(tpls));
    getDetailTemplates().then((tpls) => {
      setDetailTemplates(tpls);
      const currentTemplateId = activeTemplateIdRef.current;
      if (
        currentTemplateId !== CUSTOM_DETAIL_MODE &&
        !tpls.some((template) => template.id === currentTemplateId)
      ) {
        setActiveTemplateId(CUSTOM_DETAIL_MODE);
      }
    });
  }, [setActiveTemplateId, setDetailTemplates, setFieldTemplates]);

  // ── 更新单个区块 ──
  const handleUpdateField = useCallback((fieldIndex, updated) => {
    setCustomFields(prev => {
      const arr = [...prev];
      arr[fieldIndex] = updated;
      return arr;
    });
  }, [setCustomFields]);

  // ── 删除单个区块 ──
  const handleDeleteField = useCallback((fieldIndex) => {
    setCustomFields(prev => prev.filter((_, i) => i !== fieldIndex));
  }, [setCustomFields]);

  // ── 删除区块内的某个 Tag，并同步更新模板库 ──
  const handleDeleteTag = useCallback((fieldIndex, deletedTag, fieldTemplatesSnapshot) => {
    const targetTitle = customFieldsRef.current[fieldIndex]?.title;
    setCustomFields(prev => {
      if (!prev[fieldIndex]) return prev;
      const arr = [...prev];
      arr[fieldIndex] = { ...arr[fieldIndex], tags: arr[fieldIndex].tags.filter(t => t !== deletedTag) };
      return arr;
    });
    const matchedTemplate = fieldTemplatesSnapshot.find(t => t.title === targetTitle);
    if (matchedTemplate && matchedTemplate.presetTags.includes(deletedTag)) {
      const newPresetTags = matchedTemplate.presetTags.filter(t => t !== deletedTag);
      updateFieldTemplate(matchedTemplate.id, matchedTemplate.title, newPresetTags).then(() => {
        getFieldTemplates().then((tpls) => {
          setFieldTemplates(tpls);
          void syncActiveTemplateCustomBlocks(customFieldsRef.current);
        });
      });
    }
  }, [setCustomFields, setFieldTemplates, syncActiveTemplateCustomBlocks]);

  // ── 打开「添加自定义区块」选择器 ──
  const handleOpenAddBlock = useCallback(() => {
    const commonBlocks = ['购买动机', '阅读动机', '核心收获', '搭配场景'];
    openPicker({
      title: t("warehouse.detail.addBlock", "添加区块"),
      subtitle: t("warehouse.detail.chooseTemplateOrNew", "选择一个模板或新建"),
      showInput: false,
      options: [
        ...commonBlocks.map(blockTitle => ({
          label: getWarehouseDetailLabel(blockTitle, t),
          onPress: () => {
            setCustomFields(prev => [
              ...prev,
              { id: 'field_' + Date.now(), title: blockTitle, content: '', tags: [] },
            ]);
          },
        })),
        {
          icon: '✨',
          label: t("warehouse.detail.newCustomBlock", "新建自定义区块"),
          onPress: () => {
            openPicker({
              title: t("warehouse.detail.newBlock", "新建区块"),
              subtitle: t("warehouse.detail.enterBlockTitle", "请输入区块标题"),
              showInput: true,
              options: [],
              inputPlaceholder: t("warehouse.detail.blockTitlePlaceholder", "输入区块标题"),
              inputSubmitLabel: t("common.create", "创建"),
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
  }, [openPicker, setCustomFields, setFieldTemplates, t]);

  const syncActiveTemplateInfoFields = useCallback(
    async (nextBasicProperties) => {
      const currentTemplateId = activeTemplateIdRef.current;
      if (currentTemplateId === CUSTOM_DETAIL_MODE) return;

      const activeTemplate = detailTemplatesRef.current.find(
        (template) => template.id === currentTemplateId,
      );
      if (!activeTemplate) return;

      const nextInfoFields = normalizeInfoFields(nextBasicProperties);
      if (areTemplatePartsEqual(nextInfoFields, activeTemplate.infoFields || [])) {
        return;
      }

      const nextTemplate = {
        ...activeTemplate,
        infoFields: nextInfoFields,
      };

      setDetailTemplates((prev) =>
        prev.map((template) =>
          template.id === activeTemplate.id ? nextTemplate : template,
        ),
      );

      await persistTemplateSnapshot(activeTemplate.id);
    },
    [persistTemplateSnapshot, setDetailTemplates],
  );

  return {
    // 状态
    customFields,
    setCustomFields,
    customFieldsRef,
    fieldTemplates,
    setFieldTemplates,
    detailTemplates,
    setDetailTemplates,
    activeTemplateId,
    setActiveTemplateId,
    activeTemplateIdRef,
    // 操作
    handleUpdateField,
    handleDeleteField,
    handleDeleteTag,
    handleOpenAddBlock,
    syncActiveTemplateInfoFields,
    syncActiveTemplateCustomBlocks,
    flushTemplateStructureSync,
    // DB helpers（TemplateSwitcher 需要直接调用）
    getDetailTemplates,
    insertDetailTemplate,
    updateDetailTemplate,
    deleteDetailTemplate,
    insertFieldTemplate,
    getFieldTemplates,
  };
}

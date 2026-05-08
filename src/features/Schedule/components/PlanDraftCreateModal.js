import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, StyleSheet, Text, TextInput, View } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useLanguage } from "@shared/i18n";
import { getPlanTypeLabel } from "@shared/i18n/domainLabels";
import { getTodayDate } from "@shared/utils/date";
import ScheduleCenteredDetailCard from "./ScheduleCenteredDetailCard";
import ScheduleDetailContextBadge from "./ScheduleDetailContextBadge";
import ScheduleHorizontalDetailModal from "./ScheduleHorizontalDetailModal";
import SchedulePlanPeriodSection from "./SchedulePlanPeriodSection";

const normalizeImages = (value) => {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }
  if (!value || typeof value !== "string") {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
};

const PlanDraftCreateModal = ({
  visible,
  nativeStack = false,
  createType,
  draft,
  onClose,
  onCreate,
}) => {
  const ac = useAdaptiveColors("schedule");
  const { t } = useLanguage();
  const styles = useMemo(() => getStyles(), []);
  const typeLabel = getPlanTypeLabel(createType, t) || t("planning.create.plan", "规划");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [startDate, setStartDate] = useState(getTodayDate());
  const [endDate, setEndDate] = useState("");
  const [colorType, setColorType] = useState("pure");
  const [showDateSection, setShowDateSection] = useState(false);
  const [targetDateField, setTargetDateField] = useState(null);
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }

    setTitle((draft?.title || "").trim());
    setContent(draft?.content || "");
    setStartDate(draft?.startDate || getTodayDate());
    setEndDate(draft?.endDate || "");
    setColorType(draft?.colorType || "pure");
    setShowDateSection(false);
    setTargetDateField(null);
    setIsCalendarVisible(false);
    setShowColorPicker(false);
    setIsSubmitting(false);
  }, [draft, visible]);

  const openCalendar = useCallback((field) => {
    setTargetDateField(field);
    setIsCalendarVisible(true);
  }, []);

  const handleDateSelect = useCallback(
    (dateStr) => {
      if (targetDateField === "end") {
        setEndDate(dateStr);
      } else {
        setStartDate(dateStr);
      }
      return true;
    },
    [targetDateField],
  );

  const handleCreate = useCallback(async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      Alert.alert(
        t("common.notice", "提示"),
        t("planning.create.missingName", "请输入{{type}}名称", { type: typeLabel }),
      );
      return;
    }
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreate?.({
        type: createType,
        title: trimmedTitle,
        content,
        startDate,
        endDate: endDate || null,
        colorType,
        sourceThoughtId: draft?.sourceThoughtId || null,
        images: normalizeImages(draft?.images),
      });
      onClose?.();
    } catch (error) {
      console.error("[PlanDraftCreateModal] create failed:", error);
      Alert.alert(
        t("planning.create.failedTitle", "建立失败"),
        t("planning.create.failedMessage", "请稍后重试。"),
      );
      setIsSubmitting(false);
    }
  }, [
    colorType,
    content,
    createType,
    draft?.images,
    draft?.sourceThoughtId,
    endDate,
    isSubmitting,
    onClose,
    onCreate,
    startDate,
    title,
    typeLabel,
    t,
  ]);

  if (!visible) {
    return null;
  }

  return (
    <ScheduleHorizontalDetailModal
      visible={visible}
      onClose={onClose}
      nativeStack={nativeStack}
    >
      {({ requestClose }) => (
        <View style={[styles.container, { backgroundColor: ac.pageBg }]}>
          <ScheduleCenteredDetailCard
            cardStyle={[styles.card, { backgroundColor: ac.cardBg, borderColor: ac.cardBorder }]}
            contentContainerStyle={styles.cardContent}
          >
            <TextInput
              style={[styles.titleInput, { color: ac.text1 }]}
              value={title}
              onChangeText={setTitle}
              autoFocus
              returnKeyType="done"
              placeholder={t("planning.create.titlePlaceholder", "输入{{type}}名称...", {
                type: typeLabel,
              })}
              placeholderTextColor={ac.text3}
            />

            <SchedulePlanPeriodSection
              ac={ac}
              startDate={startDate}
              endDate={endDate}
              expanded={showDateSection}
              onToggle={() => setShowDateSection((value) => !value)}
              onPressStart={() => openCalendar("start")}
              onPressEnd={() => openCalendar("end")}
              withBottomBorder={false}
            />

            <View style={[styles.divider, { backgroundColor: ac.divider }]} />

            <TextInput
              style={[styles.contentInput, { color: ac.text1 }]}
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
              placeholder={t("planning.create.notePlaceholder", "补充备注...")}
              placeholderTextColor={ac.text3}
            />

            <Bounceable
              style={[styles.createButton, { backgroundColor: ac.text1 }]}
              onPress={handleCreate}
              disabled={isSubmitting}
            >
              <Text style={[styles.createButtonText, { color: ac.pageBg }]}>
                {isSubmitting
                  ? t("planning.create.submitting", "建立中...")
                  : t("planning.create.submit", "建立{{type}}", { type: typeLabel })}
              </Text>
            </Bounceable>
          </ScheduleCenteredDetailCard>

          <View pointerEvents="box-none" style={styles.headerOverlay}>
            <PageSheetHeader
              onClose={requestClose}
              closeIcon="chevron-back"
              backgroundColor={ac.pageBg}
              borderColor="none"
              center={
                <ScheduleDetailContextBadge
                  onPress={() => setShowColorPicker(true)}
                  colorType={colorType}
                  typeLabel={typeLabel}
                />
              }
              right={
                <ToolbarIconButton
                  onPress={handleCreate}
                  icon="checkmark"
                  color={ac.text2}
                />
              }
            />
          </View>

          <CustomCalendarModal
            visible={isCalendarVisible}
            onClose={() => setIsCalendarVisible(false)}
            onDateSelect={handleDateSelect}
            selectedDate={targetDateField === "end" ? endDate : startDate}
            title={
              targetDateField === "end"
                ? t("planning.create.endDateTitle", "选择截止日期")
                : t("planning.create.startDateTitle", "选择开始日期")
            }
          />

          <ColorLabelPicker
            visible={showColorPicker}
            onClose={() => setShowColorPicker(false)}
            currentColorType={colorType}
            onSelect={setColorType}
          />
        </View>
      )}
    </ScheduleHorizontalDetailModal>
  );
};

const getStyles = () => StyleSheet.create({
  container: {
    flex: 1,
  },
  headerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  card: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardContent: {
    padding: 24,
  },
  titleInput: {
    minHeight: 48,
    fontSize: 28,
    lineHeight: 36,
    fontWeight: "600",
    textAlign: "center",
    padding: 0,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 18,
  },
  contentInput: {
    minHeight: 132,
    fontSize: 17,
    lineHeight: 26,
    padding: 0,
  },
  createButton: {
    minHeight: 52,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 22,
  },
  createButtonText: {
    fontSize: 17,
    fontWeight: "600",
  },
});

export default React.memo(PlanDraftCreateModal);

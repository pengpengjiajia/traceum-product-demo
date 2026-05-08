import React, { useCallback } from "react";
import { Alert, Modal, View, Text, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";

import Bounceable from "@shared/components/ui/Bounceable";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import GraphView from "@shared/components/charts/GraphView";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import ZoomableImagePreviewModal from "@shared/components/ui/ZoomableImagePreviewModal";
import { useLanguage } from "@shared/i18n";
import {
  normalizeThoughtTagColor,
  normalizeThoughtTagLabel,
} from "@shared/theme/constants";

import styles, { COLORS } from "../../screens/BioDetailScreen.styles";

export default function BioDetailModals({
  previewImage,
  setPreviewImage,
  onDeletePreviewImage,
  isCalendarVisible,
  setIsCalendarVisible,
  date,
  setDate,
  isMiniGraphVisible,
  setIsMiniGraphVisible,
  miniGraphData,
  onMiniGraphNodePress,
  selectedIterationLog,
  setSelectedIterationLog,
  handleDeleteLog,
  showColorPicker,
  setShowColorPicker,
  thoughtColor,
  setThoughtColor,
  thoughtTagLabel,
  setThoughtTagLabel,
  showPlantMenu,
  setShowPlantMenu,
  plantAs,
}) {
  const { t } = useLanguage();
  const previewImageUri =
    typeof previewImage === "string"
      ? previewImage
      : previewImage?.displayUri || previewImage?.uri;
  const canDeletePreviewImage =
    !!previewImageUri &&
    typeof previewImage === "object" &&
    previewImage?.deletable &&
    typeof onDeletePreviewImage === "function";

  const handleClosePreviewImage = useCallback(() => {
    setPreviewImage(null);
  }, [setPreviewImage]);

  const handleRequestDeletePreviewImage = useCallback(() => {
    if (!canDeletePreviewImage) return;
    Alert.alert(
      t("thoughts.editor.deleteImageTitle", "删除图片"),
      t("thoughts.editor.deleteImageMessage", "确定删除这张图片？"),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        {
          text: t("common.delete", "删除"),
          style: "destructive",
          onPress: onDeletePreviewImage,
        },
      ],
    );
  }, [canDeletePreviewImage, onDeletePreviewImage, t]);

  return (
    <>
      <ZoomableImagePreviewModal
        visible={!!previewImageUri}
        uri={previewImageUri}
        onClose={handleClosePreviewImage}
        onDelete={canDeletePreviewImage ? handleRequestDeletePreviewImage : null}
        showCloseButton
      />

      <CustomCalendarModal
        visible={isCalendarVisible}
        onClose={() => setIsCalendarVisible(false)}
        selectedDate={date}
        onDateSelect={(day) => {
          setDate(day);
          setIsCalendarVisible(false);
        }}
        title={t("warehouse.detail.selectDate", "选择日期")}
      />

      <Modal
        visible={isMiniGraphVisible}
        animationType="slide"
        onRequestClose={() => setIsMiniGraphVisible(false)}
      >
        <SafeAreaView style={styles.miniGraphContainer}>
          <View style={styles.miniGraphHeader}>
            <Text style={styles.miniGraphTitle}>
              {t("thoughts.editor.relationshipGraph", "关系图谱")}
            </Text>
            <ToolbarIconButton
              onPress={() => setIsMiniGraphVisible(false)}
              icon="close"
              color={COLORS.primaryText}
            />
          </View>
          <View style={styles.flex1}>
            {miniGraphData.nodes.length > 0 ? (
              <GraphView
                nodes={miniGraphData.nodes}
                links={miniGraphData.links}
                onNodePress={onMiniGraphNodePress}
              />
            ) : (
              <View style={styles.emptyGraphContainer}>
                <Ionicons name="git-network-outline" size={48} color="#CCC" />
                <Text style={styles.emptyGraphText}>
                  {t("thoughts.editor.noRelatedNodes", "暂无关联节点")}
                </Text>
                <Text style={styles.emptyGraphHint}>
                  {t(
                    "thoughts.editor.emptyGraphHint",
                    "使用 @ 关联其他想法或实体",
                  )}
                </Text>
              </View>
            )}
          </View>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={!!selectedIterationLog}
        animationType="slide"
        onRequestClose={() => setSelectedIterationLog(null)}
      >
        <SafeAreaView style={styles.iterationDetailContainer}>
          <View style={styles.iterationDetailHeader}>
            <ToolbarIconButton
              onPress={() => setSelectedIterationLog(null)}
              icon="chevron-back"
              color={COLORS.primaryText}
              iconStyle={{ marginLeft: -2 }}
            />
            <View style={styles.iterationDetailBadge}>
              <Text style={styles.iterationDetailBadgeText}>
                {selectedIterationLog?.date || ""}
              </Text>
            </View>
            <ToolbarIconButton
              onPress={handleDeleteLog}
              icon="trash-outline"
              color="#FF3B30"
            />
          </View>

          <ScrollView
            style={styles.iterationDetailScroll}
            showsVerticalScrollIndicator={false}
          >
            {selectedIterationLog?.title ? (
              <Text style={styles.iterationDetailTitle}>
                {selectedIterationLog.title}
              </Text>
            ) : null}

            {selectedIterationLog?.content ? (
              <Text style={styles.iterationDetailText}>
                {selectedIterationLog.content}
              </Text>
            ) : (
              <Text style={styles.iterationDetailEmpty}>
                {t("thoughts.editor.emptyIterationVersion", "（此版本无文字内容）")}
              </Text>
            )}

            {Array.isArray(selectedIterationLog?.images) &&
              selectedIterationLog.images.length > 0 && (
                <View style={styles.iterationDetailImages}>
                  {selectedIterationLog.images.map((uri, imgIdx) => (
                    <Bounceable
                      key={imgIdx}
                      onPress={() => setPreviewImage(uri)}
                      style={styles.iterationDetailImageWrap}
                    >
                      <Image
                        source={uri}
                        style={styles.iterationDetailImage}
                        contentFit="cover"
                      />
                    </Bounceable>
                  ))}
                </View>
              )}

            <View style={styles.heightSpacer40} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <ColorLabelPicker
        visible={showColorPicker}
        onClose={() => setShowColorPicker(false)}
        currentColorType={thoughtColor}
        currentLabel={thoughtTagLabel}
        mode="thoughtTag"
        isCreateMode={true}
        showClear={true}
        onSelect={(newType, selection) => {
          const nextColor = selection?.color || normalizeThoughtTagColor(newType);
          const nextLabel = selection?.label || normalizeThoughtTagLabel(null, newType);
          setThoughtColor(nextColor);
          setThoughtTagLabel(nextLabel);
        }}
        onClear={() => {
          setThoughtColor(null);
          setThoughtTagLabel(null);
        }}
      />

      <Modal
        visible={showPlantMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPlantMenu(false)}
      >
        <View style={styles.cpOverlay}>
          <Pressable
            style={styles.cpOverlayDismiss}
            onPress={() => setShowPlantMenu(false)}
          />
          <View style={styles.cpSheet}>
            <Text style={styles.pmTitle}>
              {t("thoughts.editor.plantMenuTitle", "建立规划")}
            </Text>
            <Bounceable style={styles.pmRow} onPress={() => plantAs("habit")}>
              <Text style={styles.pmLabel}>{t("domain.planTypes.habit", "行动")}</Text>
              <Text style={styles.pmHint}>
                {t("thoughts.editor.plantHabitHint", "每日可打卡的习惯")}
              </Text>
            </Bounceable>
            <Bounceable style={styles.pmRow} onPress={() => plantAs("project")}>
              <Text style={styles.pmLabel}>{t("domain.planTypes.project", "项目")}</Text>
              <Text style={styles.pmHint}>
                {t("thoughts.editor.plantProjectHint", "有明确目标的任务")}
              </Text>
            </Bounceable>
            <Bounceable style={styles.pmRowLast} onPress={() => plantAs("goal")}>
              <Text style={styles.pmLabel}>{t("domain.planTypes.goal", "长期目标")}</Text>
              <Text style={styles.pmHint}>
                {t("thoughts.editor.plantGoalHint", "长期愿景")}
              </Text>
            </Bounceable>
            <Bounceable
              style={styles.pmCancelBtn}
              onPress={() => setShowPlantMenu(false)}
            >
              <Text style={styles.pmCancelText}>{t("common.cancel", "取消")}</Text>
            </Bounceable>
          </View>
        </View>
      </Modal>
    </>
  );
}

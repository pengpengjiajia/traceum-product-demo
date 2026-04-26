import React, { useCallback } from "react";
import { Alert, Modal, View, Text, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";

import Bounceable from "@shared/components/ui/Bounceable";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import GlassIconButton from "@shared/components/ui/GlassAddButton";
import GraphView from "@shared/components/charts/GraphView";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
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
  const previewImageUri =
    typeof previewImage === "string" ? previewImage : previewImage?.uri;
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
    Alert.alert("删除图片", "确定删除这张图片？", [
      { text: "取消", style: "cancel" },
      {
        text: "删除",
        style: "destructive",
        onPress: onDeletePreviewImage,
      },
    ]);
  }, [canDeletePreviewImage, onDeletePreviewImage]);

  return (
    <>
      <Modal
        visible={!!previewImageUri}
        transparent={true}
        animationType="fade"
        onRequestClose={handleClosePreviewImage}
      >
        <View style={styles.imageModalContainer}>
          <Bounceable
            style={styles.imageModalCloseArea}
            onPress={handleClosePreviewImage}
          >
            {previewImageUri ? (
              <Image
                source={previewImageUri}
                style={styles.fullScreenImage}
                contentFit="contain"
              />
            ) : null}
          </Bounceable>
          {canDeletePreviewImage ? (
            <GlassIconButton
              style={styles.imageModalDeleteBtn}
              onPress={handleRequestDeletePreviewImage}
              icon="trash-outline"
              iconColor="#FF453A"
            />
          ) : null}
          <GlassIconButton
            style={styles.imageModalCloseBtn}
            onPress={handleClosePreviewImage}
            icon="close"
            iconColor="#FFF"
          />
        </View>
      </Modal>

      <CustomCalendarModal
        visible={isCalendarVisible}
        onClose={() => setIsCalendarVisible(false)}
        selectedDate={date}
        onDateSelect={(day) => {
          setDate(day);
          setIsCalendarVisible(false);
        }}
        title="选择日期"
      />

      <Modal
        visible={isMiniGraphVisible}
        animationType="slide"
        onRequestClose={() => setIsMiniGraphVisible(false)}
      >
        <SafeAreaView style={styles.miniGraphContainer}>
          <View style={styles.miniGraphHeader}>
            <Text style={styles.miniGraphTitle}>关系图谱</Text>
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
                <Text style={styles.emptyGraphText}>暂无关联节点</Text>
                <Text style={styles.emptyGraphHint}>使用 @ 关联其他想法或实体</Text>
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
              <Text style={styles.iterationDetailEmpty}>（此版本无文字内容）</Text>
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
        <Bounceable style={styles.cpOverlay} onPress={() => setShowPlantMenu(false)}>
          <View style={styles.cpSheet}>
            <Text style={styles.pmTitle}>🌱 种植为...</Text>
            <Bounceable style={styles.pmRow} onPress={() => plantAs("habit")}>
              <Ionicons name="flash-outline" size={22} color="#FF9800" />
              <Text style={styles.pmLabel}>⚡ 行动</Text>
              <Text style={styles.pmHint}>每日可打卡的习惯</Text>
            </Bounceable>
            <Bounceable style={styles.pmRow} onPress={() => plantAs("project")}>
              <Ionicons name="briefcase-outline" size={22} color="#2196F3" />
              <Text style={styles.pmLabel}>📋 项目</Text>
              <Text style={styles.pmHint}>有明确目标的任务</Text>
            </Bounceable>
            <Bounceable style={styles.pmRowLast} onPress={() => plantAs("goal")}>
              <Ionicons name="flag-outline" size={22} color="#9C27B0" />
              <Text style={styles.pmLabel}>🎯 目标</Text>
              <Text style={styles.pmHint}>长期愿景</Text>
            </Bounceable>
            <Bounceable
              style={styles.pmCancelBtn}
              onPress={() => setShowPlantMenu(false)}
            >
              <Text style={styles.pmCancelText}>取消</Text>
            </Bounceable>
          </View>
        </Bounceable>
      </Modal>
    </>
  );
}

import React, { useState, useLayoutEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  SafeAreaView,
  Alert,
} from "react-native";
import { Image } from 'expo-image';
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import Bounceable from '@shared/components/ui/Bounceable';
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { updateItem } from '@shared/database';
import { useLanguage } from "@shared/i18n";

const CARD_SIZE = 100;
const IMAGE_RADIUS = 16;

export default function StackDetailScreen({ route, navigation }) {
  const { stackItem, onSave } = route.params || {};
  const { t } = useLanguage();

  const [name, setName] = useState(stackItem?.title || t("warehouse.detail.newStack", "新堆叠"));
  const [children, setChildren] = useState(stackItem?.children || []);
  const [deletedChildIds, setDeletedChildIds] = useState([]);

  const nameRef = useRef(name);
  const childrenRef = useRef(children);

  React.useEffect(() => { nameRef.current = name; }, [name]);
  React.useEffect(() => { childrenRef.current = children; }, [children]);

  // --- Header ---
  const HeaderTitleInput = ({ initialName, onNameChange, placeholder }) => (
    <TextInput
      style={{
        fontSize: 17, fontWeight: "600",
        color: '#1C1C1E', minWidth: 150, textAlign: "center",
      }}
      placeholder={placeholder}
      defaultValue={initialName}
      onChangeText={onNameChange}
      returnKeyType="done"
    />
  );

  const handleSave = useCallback(() => {
    const updatedStack = {
      ...stackItem,
      title: nameRef.current,
      children: childrenRef.current,
    };
    if (onSave) onSave(updatedStack, deletedChildIds);
    navigation.goBack();
  }, [stackItem, onSave, deletedChildIds, navigation]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <HeaderTitleInput
          initialName={stackItem?.title || t("warehouse.detail.newStack", "新堆叠")}
          placeholder={t("warehouse.detail.stackName", "堆叠名称")}
          onNameChange={(text) => {
            nameRef.current = text;
            setName(text);
          }}
        />
      ),
      headerRight: () => (
        <ToolbarIconButton
          onPress={handleSave}
          icon="checkmark"
          color="#1C1C1E"
          style={{ marginRight: 4 }}
        />
      ),
    });
  }, [handleSave, navigation, stackItem?.title, t]);

  // --- Child Handlers ---
  const handleUpdateChild = useCallback(async (updatedChild) => {
    // 如果实体已告别，将其从 Stack 的可见列表中移除（它会出现在博物馆）
    if (updatedChild.status === '告别') {
      setChildren(prev => prev.filter(c => c.id !== updatedChild.id));
    } else {
      // 同步更新本地状态
      setChildren(prev => prev.map(c => c.id === updatedChild.id ? updatedChild : c));
    }
    // 持久化到 DB
    try {
      await updateItem(updatedChild);
    } catch (e) {
      console.error('[StackDetail] updateItem child failed:', e);
    }
    // 🔴 关键：返回 ID，否则 saveData() 拿不到 savedId → 导航守卫失败
    return updatedChild.id;
  }, []);

  const handleDeleteChild = useCallback(async (childId) => {
    setChildren(prev => prev.filter(c => c.id !== childId));
    setDeletedChildIds(prev => [...prev, childId]);
  }, []);

  // --- Render Horizontal Card ---
  const renderChildCard = useCallback(({ item }) => (
    <Bounceable
      key={item.id}
      scaleTo={0.93}
      haptic={true}
      style={styles.cardOuter}
      onPress={() => {
        navigation.navigate("AddItem", {
          item,
          categoryTitle: t("warehouse.detail.entityDetail", "实体详情"),
          onSave: handleUpdateChild,
          onDelete: () => handleDeleteChild(item.id),
        });
      }}
      onLongPress={() => {
        Alert.alert(
          t("warehouse.detail.removeEntity", "移除实体"),
          t("warehouse.detail.removeFromStackMessage", "将「{{name}}」从堆叠中移除？", {
            name: item.title,
          }),
          [
            { text: t("common.cancel", "取消"), style: 'cancel' },
            {
              text: t("warehouse.detail.remove", "移除"),
              style: 'destructive',
              onPress: () => handleDeleteChild(item.id),
            },
          ],
        );
      }}
    >
      {/* 三层弥散阴影 */}
      <View style={styles.shadow3}>
        <View style={styles.shadow2}>
          <View style={styles.shadow1}>
            <View style={styles.imageContainer}>
              {item.image ? (
                <Image
                  source={item.image}
                  style={styles.image}
                  contentFit="cover"
                />
              ) : (
                <LinearGradient
                  colors={['#F4F5F9', '#E5E5EA']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                  style={styles.placeholder}
                >
                  <Ionicons name="cube-outline" size={28} color="#C4C8CC" />
                </LinearGradient>
              )}
            </View>
          </View>
        </View>
      </View>

      {/* Title */}
      <Text numberOfLines={1} style={styles.cardTitle}>{item.title}</Text>
      {!!item.subtitle && (
        <Text numberOfLines={1} style={styles.cardSubtitle}>{item.subtitle}</Text>
      )}
    </Bounceable>
  ), [navigation, handleUpdateChild, handleDeleteChild, t]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Centered Content */}
      <View style={styles.centerArea}>
        {children.length > 0 ? (
          <>
            <Text style={styles.countLabel}>
              {t("warehouse.detail.entitiesCount", "{{count}} 个实体", {
                count: children.length,
              })}
            </Text>
            <FlatList
              data={children}
              renderItem={renderChildCard}
              keyExtractor={(item) => String(item.id)}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.carouselContent}
              ItemSeparatorComponent={() => <View style={{ width: 16 }} />}
              snapToInterval={CARD_SIZE + 16}
              decelerationRate="fast"
            />
          </>
        ) : (
          <EmptyStateBlock
            icon="layers-outline"
            iconSize={48}
            iconColor="#C4C8CC"
            title={t("warehouse.detail.emptyStack", "堆叠中暂无实体")}
            style={styles.emptyContainer}
            titleStyle={[styles.emptyText, { marginTop: 12 }]}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F5F9',
  },
  centerArea: {
    flex: 1,
    justifyContent: 'center',
  },
  countLabel: {
    fontSize: 13,
    color: '#8E8E93',
    letterSpacing: 0.3,
    textAlign: 'center',
    marginBottom: 20,
  },
  carouselContent: {
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  cardOuter: {
    width: CARD_SIZE,
    alignItems: 'center',
  },
  shadow3: {
    width: CARD_SIZE, height: CARD_SIZE,
    borderRadius: IMAGE_RADIUS, borderCurve: 'continuous',
    shadowColor: '#000000', shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06 * 0.3, shadowRadius: 3 * 2.5,
  },
  shadow2: {
    width: '100%', height: '100%',
    borderRadius: IMAGE_RADIUS, borderCurve: 'continuous',
    shadowColor: '#000000', shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06 * 0.4, shadowRadius: 3 * 1.2,
  },
  shadow1: {
    width: '100%', height: '100%',
    borderRadius: IMAGE_RADIUS, borderCurve: 'continuous',
    shadowColor: '#000000', shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06, shadowRadius: 3, elevation: 3,
  },
  imageContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
    borderRadius: IMAGE_RADIUS, borderCurve: 'continuous',
    overflow: 'hidden', justifyContent: 'center', alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(150,150,150,0.12)',
    borderBottomColor: 'rgba(0,0,0,0.04)',
  },
  image: {
    width: '100%', height: '100%', backgroundColor: '#F4F5F9',
  },
  placeholder: {
    width: '100%', height: '100%',
    justifyContent: 'center', alignItems: 'center',
  },
  cardTitle: {
    marginTop: 8,
    fontSize: 13,
    color: '#1C1C1E',
        letterSpacing: 0.2,
    textAlign: 'center',
  },
  cardSubtitle: {
    fontSize: 10, color: '#8E8E93',
    textAlign: 'center', letterSpacing: 0.2,
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center', gap: 12,
  },
  emptyText: {
    fontSize: 15, color: '#8E8E93', letterSpacing: 0.3,
  },
});

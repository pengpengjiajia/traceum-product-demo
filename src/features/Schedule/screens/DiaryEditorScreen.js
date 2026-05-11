/**
 * DiaryEditorScreen — 跨平台 modal 详情页中的轻量日记编辑器
 *
 * 复用引擎层：useBioEditor + LiveMarkdownEditor + MarkdownToolbar
 * 通过共享 KeyboardMarkdownAccessory 收口双端键盘工具栏
 */

import React, { useEffect } from 'react';
import {
  View, Text, TextInput, ScrollView, StyleSheet,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LiveMarkdownEditor from '@engines/thought-template/LiveMarkdownEditor';
import { TYPE_CONFIG } from '@engines/thought-template/AutocompleteInput';
import useBioEditor from '@engines/thought-template/useBioEditor';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from '@shared/components/ui/Bounceable';
import KeyboardMarkdownAccessory from '@shared/components/ui/KeyboardMarkdownAccessory';
import { useLanguage } from '@shared/i18n';
import { supportsKeyboardAccessory } from '@shared/platform/platformCapabilities';
import ActionMomentList from '../components/ActionMomentList';

const ACCESSORY_ID = 'diaryEditorAccessory';

export default function DiaryEditorScreen({ route, navigation }) {
  const { t } = useLanguage();
  const {
    bioItem, onSave, onDelete,
    defaultTitle, defaultContent,
    showDayMoments, momentDate,
  } = route.params || {};

  const {
    title, setTitle, content,
    mentionState, setMentionState,
    keyboardVisible,
    setKeyboardVisible,
    contentSelection, setContentSelection,
    methodsRef,
    handleTextChange, handleUndo, handleRedo,
    canUndo, canRedo,
    handleSelectSuggestion,
    handleCreateNewThought, handleCreateNewEntity,
    handleJumpToEntity,
    pickInlineImage,
    saveNowRef,
    toolbarContent,
  } = useBioEditor({
    bioItem, onSave, onDelete,
    defaultTitle, defaultContent, navigation,
  });

  // 监听键盘
  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { showSub.remove(); hideSub.remove(); };
  }, [setKeyboardVisible]);

  // 页面离开时保存
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', () => {
      saveNowRef.current();
    });
    return unsubscribe;
  }, [navigation, saveNowRef]);

  return (
    <SafeAreaView style={s.container} edges={['bottom']}>
      {/* ── 主体内容 ── */}
      <ScrollView
        style={s.scrollContainer}
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* 标题 */}
        <TextInput
          style={s.titleInput}
          placeholder={t("thoughts.editor.titlePlaceholder", "标题")}
          placeholderTextColor="#C7C7CC"
          value={title}
          onChangeText={setTitle}
          inputAccessoryViewID={supportsKeyboardAccessory ? ACCESSORY_ID : undefined}
        />

        {/* 编辑器 */}
        <View style={s.editorContainer}>
          <LiveMarkdownEditor
            style={s.editorInput}
            value={content}
            onChangeText={handleTextChange}
            onMentionStateChange={setMentionState}
            onSelectionStateChange={setContentSelection}
            methodsRef={methodsRef}
            placeholder={t("thoughts.editor.bodyPlaceholder", "点击此处开始编写...")}
            placeholderTextColor="#C7C7CC"
            autoFocus={true}
            inputAccessoryViewID={supportsKeyboardAccessory ? ACCESSORY_ID : undefined}
          />
        </View>

        {/* 今日行动记录聚合（仅日记模式） */}
        {showDayMoments && momentDate ? (
          <ActionMomentList momentDate={momentDate} />
        ) : null}
      </ScrollView>

      {/* ── @提及建议列表（内联在键盘上方）── */}
      {mentionState?.showSuggestions && (
        <View style={s.suggestionsContainer}>
          <ScrollView
            style={s.suggestionsScroll}
            keyboardShouldPersistTaps="always"
          >
            {Object.entries(mentionState.groupedSuggestions || {}).map(
              ([type, items]) => {
                const config = TYPE_CONFIG[type] || {
                  icon: 'help-circle-outline', label: type, color: '#666',
                };
                const groupLabel = config.labelKey
                  ? t(config.labelKey, config.label || type)
                  : config.label;
                return (
                  <View key={type}>
                    <View style={s.groupHeader}>
                      <Ionicons name={config.icon} size={14} color={config.color} />
                      <Text style={[s.groupTitle, { color: config.color }]}>
                        {groupLabel}
                      </Text>
                    </View>
                    {items.map((item) => (
                      <Bounceable
                        key={item.id}
                        style={s.suggestionItem}
                        onPress={() => handleSelectSuggestion(item)}
                      >
                        <Text style={s.suggestionText}>{item.title}</Text>
                      </Bounceable>
                    ))}
                  </View>
                );
              },
            )}

          </ScrollView>
        </View>
      )}

      {/* ── @提及工具栏（新建/跳转）── */}
      {toolbarContent && (
        <View style={s.toolbarContentRow}>
          {toolbarContent.type === 'create' ? (
            <View style={s.createRow}>
              <Bounceable style={[s.toolbarBtn, { flex: 1, marginRight: 8 }]} onPress={handleCreateNewThought}>
                <Ionicons name="add-circle" size={20} color="#1C1C1E" />
                <Text style={[s.toolbarBtnText, { color: '#1C1C1E' }]} numberOfLines={1}>
                  {t("thoughts.editor.createThought", '新建想法: "{{query}}"', {
                    query: toolbarContent.query,
                  })}
                </Text>
              </Bounceable>
              <Bounceable style={[s.toolbarBtn, { flex: 1 }]} onPress={handleCreateNewEntity}>
                <Ionicons name="add-circle" size={20} color="#5856D6" />
                <Text style={[s.toolbarBtnText, { color: '#5856D6' }]} numberOfLines={1}>
                  {t("thoughts.editor.createEntity", '新建实体: "{{query}}"', {
                    query: toolbarContent.query,
                  })}
                </Text>
              </Bounceable>
            </View>
          ) : toolbarContent.type === 'jump' ? (
            <Bounceable style={s.toolbarBtn} onPress={() => handleJumpToEntity(toolbarContent.query)}>
              <Ionicons name="arrow-forward-circle" size={22} color="#3C3C43" />
              <Text style={[s.toolbarBtnText, { color: '#3C3C43' }]}>
                {t("thoughts.editor.jumpTo", '跳转到: "{{query}}"', {
                  query: toolbarContent.query,
                })}
              </Text>
            </Bounceable>
          ) : null}
        </View>
      )}

      <KeyboardMarkdownAccessory
        enabled={true}
        keyboardVisible={keyboardVisible}
        iosAccessoryId={ACCESSORY_ID}
        value={content}
        selection={contentSelection}
        onChangeText={handleTextChange}
        onSelectionUpdate={(newSel) => {
          setContentSelection(newSel);
          if (methodsRef.current?.setSelection) {
            methodsRef.current.setSelection(newSel);
          }
          if (methodsRef.current?.focus) {
            methodsRef.current.focus();
          }
        }}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={canUndo}
        canRedo={canRedo}
        onPickImage={pickInlineImage}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  titleInput: {
    fontSize: 25,
    fontWeight: '600',
    color: '#1C1C1E',
    paddingVertical: 10,
    marginBottom: 5,
  },
  editorContainer: {
    flex: 1,
    minHeight: 120,
  },
  editorInput: {
    fontSize: 17,
    lineHeight: 24,
    color: '#1C1C1E',
    flex: 1,
    minHeight: 100,
  },
  // @提及建议列表
  suggestionsContainer: {
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
  },
  suggestionsScroll: {
    maxHeight: 180,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F9F9FB',
    borderBottomWidth: 1,
    borderBottomColor: '#F4F5F9',
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 6,
  },
  suggestionItem: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F4F5F9',
  },
  suggestionText: {
    fontSize: 15,
    color: '#333',
  },

  // @提及工具栏
  toolbarContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#E8F4FD',
    borderTopWidth: 1,
    borderTopColor: '#D0E8F7',
  },
  createRow: {
    flexDirection: 'row',
    flex: 1,
  },
  toolbarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  toolbarBtnText: {
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 8,
  },
});

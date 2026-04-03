/**
 * DiaryEditorScreen — 专为 formSheet 设计的轻量日记编辑器
 *
 * 复用引擎层：useBioEditor + LiveMarkdownEditor + MarkdownToolbar
 * 不使用 KeyboardAvoidingView（formSheet 自带键盘避让）
 * 使用 iOS 原生 InputAccessoryView 将工具栏贴在键盘顶部
 */

import React, { useEffect, useRef } from 'react';
import {
  View, Text, TextInput, ScrollView, StyleSheet,
  Keyboard, Platform, InputAccessoryView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LiveMarkdownEditor from '@engines/thought-template/LiveMarkdownEditor';
import MarkdownToolbar from '@engines/thought-template/MarkdownToolbar';
import { TYPE_CONFIG } from '@engines/thought-template/AutocompleteInput';
import useBioEditor from '@engines/thought-template/useBioEditor';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from '@shared/components/ui/Bounceable';

const ACCESSORY_ID = 'diaryEditorAccessory';

export default function DiaryEditorScreen({ route, navigation }) {
  const {
    bioItem, onSave, onDelete,
    defaultTitle, defaultContent,
  } = route.params || {};

  const {
    title, setTitle, content, setContent,
    mentionState, setMentionState,
    keyboardVisible, setKeyboardVisible,
    contentSelection, setContentSelection,
    isEditMode, setIsEditMode,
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
  }, []);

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
          placeholder="标题"
          placeholderTextColor="#C7C7CC"
          value={title}
          onChangeText={setTitle}
          inputAccessoryViewID={ACCESSORY_ID}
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
            placeholder="点击此处开始编写..."
            placeholderTextColor="#C7C7CC"
            autoFocus={true}
            inputAccessoryViewID={ACCESSORY_ID}
          />
        </View>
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
                return (
                  <View key={type}>
                    <View style={s.groupHeader}>
                      <Ionicons name={config.icon} size={14} color={config.color} />
                      <Text style={[s.groupTitle, { color: config.color }]}>
                        {config.label}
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
            {mentionState.suggestions?.length === 0 &&
              mentionState.query?.length > 0 && (
                <View style={s.emptyHint}>
                  <Text style={s.emptyText}>没有找到匹配的内容</Text>
                </View>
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
                <Ionicons name="add-circle" size={20} color="#FF9500" />
                <Text style={[s.toolbarBtnText, { color: '#FF9500' }]} numberOfLines={1}>
                  新建想法: "{toolbarContent.query}"
                </Text>
              </Bounceable>
              <Bounceable style={[s.toolbarBtn, { flex: 1 }]} onPress={handleCreateNewEntity}>
                <Ionicons name="add-circle" size={20} color="#5856D6" />
                <Text style={[s.toolbarBtnText, { color: '#5856D6' }]} numberOfLines={1}>
                  新建实体: "{toolbarContent.query}"
                </Text>
              </Bounceable>
            </View>
          ) : toolbarContent.type === 'jump' ? (
            <Bounceable style={s.toolbarBtn} onPress={() => handleJumpToEntity(toolbarContent.query)}>
              <Ionicons name="arrow-forward-circle" size={22} color="#34C759" />
              <Text style={[s.toolbarBtnText, { color: '#34C759' }]}>
                跳转到: "{toolbarContent.query}"
              </Text>
            </Bounceable>
          ) : null}
        </View>
      )}

      {/* ━━ iOS InputAccessoryView：MarkdownToolbar 原生贴在键盘顶部 ━━ */}
      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={ACCESSORY_ID}>
          <MarkdownToolbar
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
        </InputAccessoryView>
      )}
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
    fontSize: 24,
    fontWeight: '700',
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
    color: '#4A4A4A',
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
    borderBottomColor: '#F0F0F0',
  },
  groupTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  suggestionItem: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F0F0F0',
  },
  suggestionText: {
    fontSize: 15,
    color: '#333',
  },
  emptyHint: {
    padding: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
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

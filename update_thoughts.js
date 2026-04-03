const fs = require('fs');

let code = fs.readFileSync('src/features/Thought/screens/ThoughtsScreen.js', 'utf8');

// 1. Remove BatchOpsMenu import
code = code.replace("import BatchOpsMenu from \"../components/BatchOpsMenu\";\n", "");

// 2. Define EDIT_BAR_STYLE at the top
const editBarStyles = `
// --- 底部浮动编辑栏样式 (对齐仓库) ---
const EDIT_BAR_STYLE = {
  position: 'absolute', bottom: 30, left: 16, right: 16,
  flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
  backgroundColor: '#FFF', paddingVertical: 14,
  borderRadius: 20,
  shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
  shadowOpacity: 0.08, shadowRadius: 16, elevation: 8,
};
const EDIT_BAR_BTN = { alignItems: 'center', paddingHorizontal: 20 };
const EDIT_BAR_DIVIDER = { width: 1, height: 28, backgroundColor: '#E5E5EA' };
const EDIT_BAR_TEXT = { fontSize: 12, fontWeight: '600', marginTop: 2 };
`;

code = code.replace("export default function ThoughtsScreen", editBarStyles + "\nexport default function ThoughtsScreen");

// 3. Remove ellipsis button and BatchOpsMenu, leaving just "取消"
const headerOriginal = `{isSelectionMode ? (
                    <View style={s.batchMenuWrap}>
                      <Bounceable
                        onPress={() => setBatchMenuVisible(!isBatchMenuVisible)}
                        style={{ padding: 4, backgroundColor: isBatchMenuVisible ? '#F0F0F0' : COLORS.card, borderRadius: 20, width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.line }}
                      >
                        <Ionicons name="ellipsis-horizontal" size={20} color={COLORS.primaryText} />
                      </Bounceable>
                      <BatchOpsMenu
                        isBatchMenuVisible={isBatchMenuVisible}
                        setBatchMenuVisible={setBatchMenuVisible}
                        selectedThoughtIds={selectedThoughtIds}
                        thoughts={thoughts}
                        COLORS={COLORS}
                        onCreatePile={handleCreatePile}
                        onMoveToModal={() => setMoveModalVisible(true)}
                        onBatchPin={handleBatchPin}
                        onBatchDelete={handleBatchDelete}
                      />
                    </View>
                  ) : currentPile ? (`;
const headerReplacement = `{isSelectionMode ? null : currentPile ? (`;
if (code.includes('isBatchMenuVisible}')) {
   code = code.replace(headerOriginal, headerReplacement);
}

// 4. Inject Bottom Edit Bar
const bottomBarHtml = `
      {/* ╢╢ 底部编辑聚合栏 (对齐仓库页) ╢╢ */}
      {isSelectionMode && selectedThoughtIds.size > 0 && (() => {
          const selectedItems = Array.from(selectedThoughtIds)
              .map((id) => thoughts.find((t) => t.id === id))
              .filter(Boolean);
          const isAllPinned =
              selectedItems.length > 0 &&
              selectedItems.every((t) => t.is_pinned === 1);
          return (
            <View style={EDIT_BAR_STYLE}>
              <Bounceable onPress={() => onBatchPin(!isAllPinned)} scaleTo={0.9} contentStyle={EDIT_BAR_BTN}>
                <Ionicons name="pin" size={22} color={COLORS.primaryText} />
                <Text style={[EDIT_BAR_TEXT, { color: COLORS.primaryText }]}>{isAllPinned ? '取消置顶' : '置顶'}</Text>
              </Bounceable>

              <View style={EDIT_BAR_DIVIDER} />

              <Bounceable onPress={() => setMoveModalVisible(true)} scaleTo={0.9} contentStyle={EDIT_BAR_BTN}>
                <Ionicons name="folder-open-outline" size={21} color={COLORS.primaryText} />
                <Text style={[EDIT_BAR_TEXT, { color: COLORS.primaryText }]}>移动到</Text>
              </Bounceable>

              <View style={EDIT_BAR_DIVIDER} />

              <Bounceable onPress={handleCreatePile} scaleTo={0.9} contentStyle={EDIT_BAR_BTN}>
                <Ionicons name="layers-outline" size={22} color={COLORS.primaryText} />
                <Text style={[EDIT_BAR_TEXT, { color: COLORS.primaryText }]}>组合</Text>
              </Bounceable>

              <View style={EDIT_BAR_DIVIDER} />

              <Bounceable onPress={handleBatchDelete} scaleTo={0.9} contentStyle={EDIT_BAR_BTN}>
                <Ionicons name="trash-outline" size={22} color={COLORS.delete} />
                <Text style={[EDIT_BAR_TEXT, { color: COLORS.delete }]}>删除</Text>
              </Bounceable>
            </View>
          );
      })()}

    </SafeAreaView>`;

const injectTarget = `</SafeAreaView>`;
code = code.replace(injectTarget, bottomBarHtml);

// 5. Delete isBatchMenuVisible state entirely.
code = code.replace("const [isBatchMenuVisible, setBatchMenuVisible] = useState(false);\n", "");
code = code.replace("setBatchMenuVisible(false); ", "");
code = code.replace("setBatchMenuVisible(false);", "");

// Ensure handleBatchPin is called with the boolean
// wait, existing BatchOpsMenu passes onBatchPin as a prop... wait, in ThoughtsScreen it was passed as `handleBatchPin`. Does handleBatchPin expecting an argument? Let's check.
// In editBar we call `onBatchPin(!isAllPinned)` but the function is named `handleBatchPin` in ThoughtsScreen.js.
code = code.replace("onBatchPin(!isAllPinned)", "handleBatchPin(!isAllPinned)");

fs.writeFileSync('src/features/Thought/screens/ThoughtsScreen.js', code);
console.log('Update applied');

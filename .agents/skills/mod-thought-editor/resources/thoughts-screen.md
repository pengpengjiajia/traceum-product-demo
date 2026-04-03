# 沉思主页 (ThoughtsScreen)

> 文件：`src/features/Thought/screens/ThoughtsScreen.js`
> 相关：`src/features/Thought/components/ThoughtCard.js` · `BookOpenOverlay.js` · `ThoughtsModals.js` · `ThoughtTreeView.js`

## 组件树

```
<SafeAreaView style={root}>

  <壁纸背景层>                                                ← thoughtsWallpaperUri ? Image+BlurView : Gradient+BlurView

  <ScrollView>
    <WarehouseHeader                                          ← 根视图 Header（复用仓库组件）
      title="想法"  [✏编辑]  [🔍搜索]
    />

    <DraggablePillRow                                         ← 顶层胶囊（系统标签 + 自定义分类）
      pills={pillsData}           ← useThoughtBooklets 提供
      activeId={activeDrawerTab}
      isEditing={isEditing}
      onPress={handlePillPress}
    />                                                        ← 参见 eng-shared-components

    <DraggablePillRow (subPillRows × N)>                      ← N 级子胶囊行（选中后展开）

    {viewMode === 'tree' && <ThoughtTreeView />}              ← 树状视图（可选）

    {viewMode === 'card' && <View Masonry>}                   ← 瀑布流（默认）
      <View col flex=1>   ← 左列 (index 偶数)
        {leftItems}.map → <ThoughtCard 点击→BioDetail 长按→选择模式 />
                       或 <PileCard 点击→measureInWindow→BookOpenOverlay→push ThoughtPile />
      </View>
      <View col flex=1>...</View>   ← 右列 (index 奇数)
    </View>

    {currentPile && pileLinkedPlans.length > 0 &&             ← 堆关联目标行（堆内页面专属）
      <View row> [🎯目标][📋项目] (长按取消关联) </View>
    }
  </ScrollView>

  <ThoughtsModals />                                          ← 所有 Modal 聚合
  <PilePlanPickerModal />                                     ← 堆关联目标选择器
  <BookOpenOverlay />                                         ← 翻书动画（浮动层）

  {!isSelectionMode && !isEditing && isLeafTabSelected &&
    <GlassIconButton onPress={handleAddThought} />}           ← 添加按钮（仅叶子分类可见）

  <GlassEditBar isVisible={isSelectionMode}>                  ← 选择模式底栏（4按钮）
    [📌置顶] | [📂移动] | [📑组合] | [🗑删除]
  </GlassEditBar>

</SafeAreaView>
```

## 操作逻辑

### 浏览模式（默认）

| 交互 | 行为 |
|------|------|
| 点击胶囊标题 | 选中 → 展开子标题行、显示该分类内容；再点 → 取消选中 |
| 点击子标题 | 同上，支持逐级导航，再点取消 |
| 点击想法卡片 | 进入编辑器 |
| 点击堆/册卡片 | 翻书动画 → 进入堆内页面 |
| 长按想法卡片 | 进入选择模式 |
| 右下角添加按钮 | 新建想法，自动归属到当前选中的分类 |
| 搜索按钮 | 打开搜索弹窗 |

### 编辑模式（✏ 按钮触发）

**顶层胶囊标题：**

| 交互 | 行为 |
|------|------|
| 行尾 [+] | 弹窗输入名称 → 新增一级标题 |
| 胶囊 [×] | 删除该标题及其所有内容（日记本不可删） |
| 胶囊拖拽 | 调整排序 |
| 胶囊重命名 | 弹窗输入新名称 |

**子标题行（选中某个顶层后展开）：**

| 交互 | 行为 |
|------|------|
| 子行 [+] | 弹窗输入名称 → 添加子标题；**若该标题下是首次添加子标题，原有内容自动转移到新子标题中** |
| 子标题 [×] | 删除该子标题及其内容 |
| 子标题拖拽 | 调整排序 |
| 子标题重命名 | 弹窗输入新名称 |

### 选择模式（长按卡片触发）

| 按钮 | 行为 | 条件 |
|------|------|------|
| 📌 置顶 | 置顶/取消置顶；日记跳过并提示 | ≥1 项 |
| 📂 移动 | 打开移动弹窗，选择目标分类 | ≥1 项 |
| 📑 组合 | 输入堆名，将选中内容合并为一个堆 | ≥2 项 |
| 🗑 删除 | 确认后删除 | ≥1 项 |

### 堆内页面（翻书进入）

| 交互 | 行为 |
|------|------|
| 返回 | 系统返回上一页 |
| 白板按钮 | 进入该堆的白板视图 |
| 菜单按钮 | 升级为册 / 降级为堆 / 关联目标 |
| 关联目标行 | 显示已关联的目标/项目，长按可取消关联 |

### 胶囊标题

| 标题 | 来源 | 可删 |
|------|------|------|
| 未分类 | 添加按钮 | ✅ |
| 自定义分类 | 添加按钮 | ✅ |
| 日记本 | 添加按钮 | ❌ |

> 三者地位完全平等，均支持多级子标题。区别只有一个：日记本不可删除。

### 叶子规则

**有子标题 = 不显示内容 = 添加按钮隐藏。所有标题统一适用。**

- 分类层级规范见 `mod-warehouse/resources/category-hierarchy.md`

## TreeView 模式

- `viewMode: 'card' | 'tree'`，默认 `'card'`（瀑布流）
- 切换后渲染 `<ThoughtTreeView>`，支持选择模式和长按
- 树视图仅在根页面（`!currentPile`）时启用

## 铁律（ThoughtsScreen 专属）

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **focus 回调双刷新** | `navigation.addListener("focus")` 回调必须同时调用 `loadThoughts()` 和 `loadTabContent(activeDrawerTabRef.current)`（当标签是自定义分类时）。`activeDrawerTab` 必须 Ref-Sync 传入回调避免闭包捕获旧值 |
| 🔴 P0 | **孤儿修复 SQL 保护 categories** | 所有孤儿修复 SQL（`UPDATE thoughts SET parent_id = NULL WHERE ...`）必须同时排除 `thoughts` 和 `categories` 两张表的 id，否则分类下的想法会在重启后被强制清空 |
| 🔴 P0 | **GlassEditBar isVisible 仅绑定 isSelectionMode** | 参见 `eng-shared-components` |
| 🔴 P0 | **置顶图标样式** | 参见 `sys-ui-design` / `eng-shared-components` |
| 🔴 P0 | **「返回书架」靠 navigation.goBack** | 册子/堆的打开通过 `navigation.push('ThoughtPile')` 进入新 Screen，返回靠系统返回。不存在「selectedBook 切换当前页内容」的逻辑。BookOpenOverlay 仅是动画过渡层，不控制内容渲染 |
| 🟡 P1 | **壁纸独立** | 沉思页有独立壁纸 (`thoughtsWallpaperUri`)，不共享 Schedule 壁纸 |
| 🟡 P1 | **翻书动画** | 必须先 `measureInWindow` 获取布局，再展开 BookOpenOverlay，禁止直接 navigate |
| 🟡 P1 | **添加按钮可见条件** | `!isSelectionMode && !isEditing && isLeafTabSelected`，三条件同时满足才显示 |
| 🟡 P1 | **堆关联目标行** | `currentPile` 存在时显示关联目标/项目标签行（`pileLinkedPlans`），长按触发 Alert 确认后调用 `deleteLink` |
| 🟢 P2 | **Masonry 布局** | 双列等宽，按 index 奇偶分配左右列 |
| 🟢 P2 | **系统标签顺序持久化** | 通过 AsyncStorage `thoughts_system_tabs_order` 持久化排序，编辑模式下可拖拽 |

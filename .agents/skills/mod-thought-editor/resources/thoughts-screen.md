# 沉思主页 (ThoughtsScreen)

> 文件：`src/features/Thought/screens/ThoughtsScreen.js`
> 相关：`src/features/Thought/components/ThoughtCard.js` · `BookOpenOverlay.js` · `ThoughtsModals.js` · `ThoughtTreeView.js`

## 组件树

```
<SafeAreaView style={root}>

  <全局壁纸背景层>                                            ← 使用 WallpaperContext 全局壁纸 + useAdaptiveColors('thoughts') 派生明暗；不再维护 thoughtsWallpaperUri

  <ScrollView>
    <WarehouseHeader                                          ← 根视图 Header（复用仓库组件）
      title="想法"  [✏编辑/✓退出]  [🔍搜索]
    />

    <DraggablePillRow                                         ← 顶层胶囊（系统标签 + 自定义分类）
      pills={pillsData}           ← useThoughtCategories 提供
      activeId={activeDrawerTab}
      isEditing={isEditing}
      onPress={handlePillPress}
    />                                                        ← 参见 eng-shared-components

    <DraggablePillRow (subPillRows × N)>                      ← N 级子胶囊行（选中后展开）

    {viewMode === 'tree' && <ThoughtTreeView />}              ← 树状视图（可选）

    {viewMode === 'card' && <View Masonry>}                   ← 瀑布流（默认）
      <View col flex=1>   ← 左列 (index 偶数)
        {leftItems}.map → <ThoughtCard 点击→BioDetail 长按→选择模式 />
                       或 <FolderCard 点击→measureInWindow→BookOpenOverlay→push ThoughtPile />
      </View>
      <View col flex=1>...</View>   ← 右列 (index 奇数)
    </View>

    {currentPile && pileLinkedPlans.length > 0 &&             ← 文件夹关联目标行（文件夹内页面专属）
      <View row> [🎯目标][📋项目] (长按取消关联) </View>
    }
  </ScrollView>

  <ThoughtsModals />                                          ← 所有 Modal 聚合
  <PilePlanPickerModal />                                     ← 文件夹关联目标选择器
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
| 点击想法文件夹 | 翻书动画 → 进入文件夹内页面 |
| 长按想法卡片 | 进入选择模式 |
| 右下角添加按钮 | 新建想法，自动归属到当前选中的分类 |
| 搜索按钮 | 打开最简搜索页：只保留搜索框、取消和结果列表，不显示筛选胶囊或结果统计 |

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
| 顶部 ✓ | 退出选择/编辑模式并清空选中项 | 选择模式中 |
| 📌 置顶 | 置顶/取消置顶；日记跳过并提示 | ≥1 项 |
| 📂 移动 | 打开移动弹窗，选择目标分类 | ≥1 项 |
| 📑 组合 | 输入文件夹名，将选中内容合并为一个想法文件夹 | ≥2 项 |
| 🗑 删除 | 确认后删除 | ≥1 项 |

### 文件夹内页面（翻书进入）

| 交互 | 行为 |
|------|------|
| 返回 | 系统返回上一页 |
| 白板按钮 | 进入该文件夹的白板视图 |
| 菜单按钮 | 关联目标 / 当前文件夹相关操作（不得再引入“升级为册”旧语义） |
| 关联目标行 | 显示已关联的目标/项目，长按可取消关联 |

### 胶囊标题

| 标题 | 来源 | 可删 |
|------|------|------|
| 未分类 | 系统注入 | ❌（外部注入：规划页快速记录想法） |
| 自定义分类 | 添加按钮 | ✅ |
| 日记本 | 系统注入 | ❌（外部注入：规划页日记） |

> 三者地位完全平等，均支持多级子标题。**可删除性由是否有外部注入源决定**：有外部注入的分类（未分类、日记本）不可删除，无外部注入的自定义分类可删除。
> 视觉合同：想法页分类胶囊与仓库页同一套 `DraggablePillRow` 合同；未选中态必须有极淡体块和柔和结构边界，普通选中态必须是与实体状态按钮同源的白色软浮卡 + 三层黑色弥散阴影，禁止灰色染色选中块或发平弱阴影。
> 胶囊切换反馈由共享 `DraggablePill` 负责：普通选中态做 `120-180ms` 软点亮，新选中项点亮、旧选中项灰下去；实现上用 inactive / selected 两层 token surface 交叉淡入淡出，并配合轻微上浮/缩放/阴影淡入淡出，不直接插值颜色值，不升级成 spotlight。
> 想法卡片正文预览保留卡片级 `13/20/400`，字重/颜色/字间距跟随 `READING.body`（`#2C2C2E`，opacity 1），禁止通过 `opacity`、`secondaryText` 或浅灰色把正文做虚。只有日期、计数、标签这类 meta 信息允许使用灰色。
> 想法文件夹视觉合同：`ThoughtCard` 的 `type='pile'` 必须渲染为固定 viewBox 的 SVG「半透明合拢文件夹」图标：后方只露出 1-3 层纸页的窄轮廓，纸页必须按固定宽度逐层向右下递进，禁止中间层突兀外跳；前景文件夹口袋承担主体且口沿必须上提，整体高度不得做成扁平纸条；文件夹标题必须居中写在前景口袋上，项数放在口袋右下角，置顶图标放在口袋右上角但不得贴住标题。文件夹色彩只能使用黑白灰中性阶，禁止蓝色/彩色高光和斜向彩色光斑。禁止恢复成普通白卡、底部纸张堆叠、左下角小纸片符号、内部卡片架、标题写在内部插卡上、或大面积空白前挡片。结构边界必须继续读取共享 `GLASS` token。

### 叶子规则

**有子标题 = 不显示内容 = 添加按钮隐藏。所有标题统一适用。**

- 分类层级规范见 `../../mod-warehouse/resources/category-hierarchy.md`

## TreeView 模式

- `viewMode: 'card' | 'tree'`，默认 `'card'`（瀑布流）
- 切换后渲染 `<ThoughtTreeView>`，支持选择模式和长按
- 树视图仅在根页面（`!currentPile`）时启用

## 铁律（ThoughtsScreen 专属）

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **focus 回调双刷新** | `navigation.addListener("focus")` 回调必须同时调用 `loadThoughts()` 和 `loadTabContent(activeDrawerTabRef.current)`（当标签是自定义分类时）。`activeDrawerTab` 必须 Ref-Sync 传入回调避免闭包捕获旧值；跨页面同步入口禁止做时间节流，否则当下记录保存后快速返回想法页会漏刷新 |
| 🔴 P0 | **孤儿修复 SQL 保护 categories** | 所有孤儿修复 SQL（`UPDATE thoughts SET parent_id = NULL WHERE ...`）必须同时排除 `thoughts` 和 `categories` 两张表的 id，否则分类下的想法会在重启后被强制清空 |
| 🔴 P0 | **GlassEditBar isVisible 仅绑定 isSelectionMode** | 参见 `eng-shared-components` |
| 🔴 P0 | **选择态头部必须显示 ✓** | 长按卡片进入 `isSelectionMode` 后，首页右上编辑入口必须从 `create-outline` 变为 `checkmark`；点击 ✓ 必须退出 `isSelectionMode` / `isEditing` 并清空选中项，禁止继续显示铅笔或进入另一层编辑状态 |
| 🔴 P0 | **正文预览不可灰化** | `ThoughtCard` 的正文预览保留卡片级 `13/20/400`，字重/颜色/字间距跟随 `READING.body`；禁止给正文加 `opacity < 1`、`secondaryText` 或其他弱化灰。只有日期/计数/tag 等 meta 可灰 |
| 🔴 P0 | **搜索只做搜索** | 想法首页搜索禁止增加状态/类型/分类筛选胶囊；空搜索词不展示全量想法 |
| 🔴 P0 | **置顶图标样式** | 参见 `sys-ui-design` / `eng-shared-components` |
| 🔴 P0 | **「返回上一级」靠 navigation.goBack** | 想法文件夹 / 分类入口的打开通过 `navigation.push('ThoughtPile')` 进入新 Screen，返回靠系统返回。不存在「selectedBook 切换当前页内容」的逻辑。BookOpenOverlay 仅是动画过渡层，不控制内容渲染 |
| 🟡 P1 | **页面不维护独立壁纸** | 沉思页背景统一来自 `WallpaperContext`；页面级图片壁纸 `thoughtsWallpaperUri` 已移除，禁止恢复双轨 |
| 🟡 P1 | **翻书动画** | 必须先 `measureInWindow` 获取布局，再展开 BookOpenOverlay，禁止直接 navigate |
| 🟡 P1 | **添加按钮可见条件** | `!isSelectionMode && !isEditing && isLeafTabSelected`，三条件同时满足才显示 |
| 🟡 P1 | **文件夹关联目标行** | `currentPile` 存在时显示关联目标/项目标签行（`pileLinkedPlans`），长按触发 Alert 确认后调用 `deleteLink` |
| 🟢 P2 | **Masonry 布局** | 双列等宽，按 index 奇偶分配左右列 |
| 🟢 P2 | **系统标签顺序持久化** | 通过 AsyncStorage `thoughts_system_tabs_order` 持久化排序，编辑模式下可拖拽 |

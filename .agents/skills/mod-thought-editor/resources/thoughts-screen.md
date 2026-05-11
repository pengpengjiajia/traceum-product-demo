# 沉思主页 (ThoughtsScreen)

> 文件：`src/features/Thought/screens/ThoughtsScreen.js`
> 相关：`src/features/Thought/components/ThoughtCard.js` · `ThoughtsModals.js` · `ThoughtTreeView.js`

## 组件树

```
<SafeAreaView style={root}>

  <全局壁纸背景层>                                            ← 使用 WallpaperContext 全局壁纸 + useAdaptiveColors('thoughts') 派生明暗；不再维护 thoughtsWallpaperUri

  <FlashList masonry numColumns={2} optimizeItemArrangement={false}>
    ListHeaderComponent:
      <WarehouseHeader                                        ← 根视图 Header（复用仓库组件）
        title="想法"  [✏编辑/✓退出]  [🔍搜索]
      />

      <DraggablePillRow                                       ← 顶层胶囊（系统标签 + 自定义分类）
        pills={pillsData}           ← useThoughtCategories 提供
        activeId={selectionPath[0]}  ← 一级高亮只认路径根节点；叶子由子行 selectedId 高亮
        isEditing={isEditing}
        onPress={handlePillPress}
      />                                                      ← 参见 eng-shared-components

      <DraggablePillRow (subPillRows × N)>                    ← N 级子胶囊行（选中后展开）

      {currentPile && pileLinkedPlans.length > 0 &&           ← 想法堆关联目标行（堆内页面专属）
        <View row> [🎯目标][📋项目] (长按取消关联) </View>
      }

    renderItem(index 原始顺序):
      <ThoughtCard 点击→BioDetail 长按→选择模式 />
      或 <PileCard 点击→measureInWindow→push ThoughtPile(pilePosition) />
  </FlashList>

  {viewMode === 'tree' && <ThoughtTreeView />}                ← 树状视图（可选）

  <ThoughtsModals />                                          ← 所有 Modal 聚合
  <PilePlanPickerModal />                                     ← 想法堆关联目标选择器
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
| 点击想法堆 | `measureInWindow` 获取源卡片位置（首帧失败必须短帧重试）→ `push ThoughtPile(pilePosition)`；堆内卡片同步滑入，`pilePosition` 只消费一次 |
| 长按想法卡片 | 进入选择模式 |
| 右下角添加按钮 | 新建想法，自动归属到当前选中的分类 |
| 搜索按钮 | 打开最简搜索页：只保留搜索框、取消和结果列表，不显示筛选胶囊或结果统计 |
| 点击搜索结果 | 先关闭 `SearchOverlay`，再进入 BioDetail / ThoughtPile / Whiteboard；返回必须回到想法首页或来源页，禁止回到残留搜索页 |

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
| 📂 移动 | 根首页和想法堆内页都进入统一移动模式，禁止再弹出“移动到...”底部弹窗 | ≥1 项 |
| 📑 组合 | 输入想法堆名，将选中内容合并为一个想法堆 | ≥2 项 |
| 🗑 删除 | 确认后删除 | ≥1 项 |

选择源互斥：普通想法/日记/白板卡片属于 `content`，想法堆属于 `pile`。一次选择批次只能包含同一种源类型；长按普通想法后，想法堆不能再作为选中源出现，只能在移动模式中作为目标进入；长按想法堆后，普通想法卡片不能再加入同一批次。`组合` 只允许 `content` 批次，禁止把想法堆本体组合进新的想法堆。

#### 根首页移动模式（与仓库首页统一）

统一状态机见 `../../mod-warehouse/resources/category-hierarchy.md` 的「统一移动模式（仓库首页 + 想法根首页）」；这里仅记录想法页差异：

| 维度 | 想法根首页实现 |
|------|----------------|
| 选择集合 | `selectedThoughtIds` |
| 源归属字段 | `thought.parent_id`，兼容 `parentId`，未分类归一为 `THOUGHT_UNCATEGORIZED_ID` |
| 当前叶子候选 | 根首页为 `activeDrawerTab` 且 `isLeafTabSelected`；想法堆内页为 `currentPile.id` |
| 候选目标 state | `moveTargetCategoryId`（历史命名，实际可承载叶子分类 id 或目标想法堆 id） |
| 写库 | `updateThoughtsParent(ids, targetId)`，目标可以是叶子分类 id，也可以是想法堆 id |
| 想法卡片移动 | 长按普通想法卡片 → 移动 → 可返回根首页选叶子分类，或点击某个想法堆进入后按「确定」移动到该想法堆 |
| 想法堆移动 | 长按想法堆本体 → 移动 → 只能选择叶子分类作为目标；想法堆是容器，不允许作为另一个想法堆的子堆目标 |
| 跨页移动草稿 | 想法堆内页点移动后返回根首页，必须保留选中源集合和源 parent 快照；进入目标想法堆后也必须保留草稿，底栏继续显示 checkmark +「确定」 |
| 动画边界 | 任意层级正常浏览打开想法堆都必须 `measureInWindow → pilePosition` 展开；想法堆允许无限嵌套，不能只让根首页第一层有动画。源想法堆测量首帧失败或宽高为 0 时必须短帧重试，不能直接降级成无动画。只有移动模式下点击目标想法堆只做 `navigation.push('ThoughtPile', { pile })`，不得传 `pilePosition`，避免复用/破坏正常展开动画 |
| 禁止路径 | `MoveThoughtModal` / “移动到...”底部弹窗已废弃，根首页和堆内页都不得恢复 |

必须保持：底栏点「移动」后立即显示 checkmark +「确定」；目标等于原 parent_id 时灰显禁用；`useThoughtsScreenActions` 禁止自建第二套源归属快照或目标校验逻辑，必须调用 `src/shared/hooks/useSelectionMoveTarget.js`。跨 Screen 只允许用轻量 move draft 携带选中源对象，真正的“源归属快照 / 同源禁用 / 可移动 id 过滤”仍由 `useSelectionMoveTarget` 完成。

### 想法堆内页面

| 交互 | 行为 |
|------|------|
| 返回 | 若本页由 `pilePosition` 展开进入，使用 `usePreventRemove` 先拦截 native-stack / Android 系统返回移除动作；顶部返回、Android 边缘返回、Android 返回键都先调用同一个 `startPileExit()`，把堆内卡片按入场路径反向收回源想法堆，再放行原返回 action；无 `pilePosition` 的普通进入仍直接系统返回 |
| 点击顶部想法堆标题 | 弹出重命名输入框，确认后只更新当前想法堆 `thoughts.title/updated_at`，并同步当前 route params；禁止复用 `updateThought` 覆盖 content/date/images |
| 移动模式下返回 | 保留当前选中项为 move draft，返回想法根首页继续选择目标叶子分类；不得退出移动模式或弹“移动到...” |
| 白板按钮 | 进入该想法堆的白板视图 |
| 长按想法卡片 | 进入选择模式，右上白板按钮切换为 ✓ |
| 菜单按钮 | 关联目标 / 当前想法堆相关操作（不得再引入“升级为册”旧语义） |
| 关联目标行 | 显示已关联的目标/项目，长按可取消关联 |

### 胶囊标题

| 标题 | 来源 | 可删 |
|------|------|------|
| 未分类 | 系统注入 | ❌（外部注入：规划页快速记录想法） |
| 自定义分类 | 添加按钮 | ✅ |
| 日记本 | 系统注入 | ❌（外部注入：规划页日记） |

> 三者地位完全平等，均支持多级子标题。**可删除性由是否有外部注入源决定**：有外部注入的分类（未分类、日记本）不可删除，无外部注入的自定义分类可删除。
> 路径高亮合同：顶层 `DraggablePillRow.activeId` 必须绑定 `selectionPath[0]`，不能绑定 `activeDrawerTab`；`activeDrawerTab` 只代表当前内容/移动候选叶子。选中深层叶子时，路径上的一级胶囊和叶子胶囊必须同时点亮，和仓库首页 `activePillId + subPillRows.selectedId` 的逻辑保持一致。
> 视觉合同：想法页分类胶囊与仓库页同一套 `DraggablePillRow` 合同；未选中态必须有极淡体块和柔和结构边界，普通选中态必须是与实体状态按钮同源的白色软浮卡 + 连续极轻灰色 rim + 三层黑色弥散阴影，禁止顶部边界断圈、灰色染色选中块或发平弱阴影。
> 胶囊切换反馈由共享 `DraggablePill` 负责：普通选中态做 `120-180ms` 软点亮，新选中项点亮、旧选中项灰下去；实现上用 inactive / selected 两层 token surface 交叉淡入淡出，并配合轻微上浮/缩放/阴影淡入淡出，不直接插值颜色值，不升级成 spotlight。
> 想法卡片正文预览保留卡片级 `13/20/400`，字重/颜色/字间距跟随 `READING.body`（`#2C2C2E`，opacity 1），禁止通过 `opacity`、`secondaryText` 或浅灰色把正文做虚。只有日期、计数、标签这类 meta 信息允许使用灰色。想法标签只能读取 `thoughts.tag_label` 的真实标签名，`thoughts.color` 只是标签视觉属性；卡片不得显示泛化占位「标签」，也不得把标签放在标题上方，必须收在底部 meta 区。
> 想法堆视觉合同：`ThoughtCard` 的 `type='pile'` 必须委托 `ThoughtPileStackCard` 渲染为「卡片堆」，不要再把堆叠视觉写回 `ThoughtCard.styles.js` 的普通卡片样式里。想法堆与白板卡片/普通想法卡片同源，使用白色软浮卡材质、rim、L1 阴影和选择框逻辑；不再使用口袋文件夹底形、拉伸 PNG、SVG 文件夹路径或额外口袋曲线。底层纸卡必须像 Procreate stack 一样由 3 张低角度纸卡组成，整体比例接近正方形，后方纸卡从左侧、右侧、顶部和底部露出轻微错位轮廓，禁止只露一条顶部纸边、旋转角度过大、或把堆叠做成竖向大卡片。主卡必须像完整内容卡，但内部元素不得升级层级：想法堆标题必须与普通想法卡片标题同级（`15/22/600`），最多三行后省略；置顶针必须复用 `ThoughtPinMarker`，与普通想法卡片同一个图标和尺寸，在浏览模式和编辑/选择模式都不得消失；底部堆叠图标只是 `18px` 小徽标，项数走 `HOME_TEXT.micro`，禁止把 icon badge / count badge 做成主视觉。标题、项数、置顶针必须位于主卡内部；选择框只作为右上角叠层，不能替代置顶针。想法堆色彩只能使用黑白灰中性阶，禁止蓝色/彩色高光和斜向彩色光斑。

## 首页视觉骨架

想法根首页与仓库首页、当下首页共享 `src/shared/theme/homeLayout.js` 的根首页布局合同；根 Header、胶囊行、FlashList masonry 左右 padding / 列间距 / 卡片行距、内容底部留白、FAB 位置都必须从 `HOME_LAYOUT` 读取。想法堆内页属于二级阅读/堆内场景，可以保留自己的返回行和关联目标行，不强行套根首页 Header。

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
| 🔴 P0 | **根首页移动模式与仓库统一** | 点「移动」后底栏必须立即显示 checkmark +「确定」；可点性由 isMoveReady 决定，目标等于原 parent_id 时灰显禁用 |
| 🔴 P0 | **移动目标共享实现** | 想法根首页必须通过 `src/shared/hooks/useSelectionMoveTarget.js` 判定源 parent、候选目标与可移动 id，禁止复制一套只属于想法的移动目标状态机 |
| 🔴 P0 | **移动目标高亮必须是白色 selected** | 移动模式下叶子分类/目标想法堆高亮必须复用第一行普通选中胶囊的白色软浮卡视觉；`spotlightId` 只保留候选目标语义，禁止黑色实底或灵魂色高光 |
| 🔴 P0 | **想法堆移动弹窗废弃** | 根首页和想法堆内页点击「移动」都必须走统一移动模式；`MoveThoughtModal` / “移动到...”底部弹窗不得恢复。普通想法可移动到叶子分类或想法堆；想法堆本体只能移动到叶子分类 |
| 🔴 P0 | **选择源类型互斥** | `content` 与 `pile` 不能混选。普通想法批次里的想法堆点击语义是“目标容器”，不是“继续选中”；想法堆批次只能继续选想法堆，不能再选普通想法 |
| 🔴 P0 | **路径胶囊同步高亮** | 选中深层叶子时，一级胶囊用 `selectionPath[0]` 高亮，叶子胶囊用对应子行 `selectedId` 高亮；禁止用 `activeDrawerTab` 驱动一级行，否则父级不会和叶子一起亮 |
| 🔴 P0 | **选择态头部必须显示 ✓** | 长按卡片进入 `isSelectionMode` 后，想法根首页右上编辑入口必须从 `create-outline` 变为 `checkmark`，想法堆内页右上白板入口必须从 `easel-outline` 变为 `checkmark`；点击 ✓ 必须退出 `isSelectionMode` / `isEditing` 并清空选中项，禁止继续显示铅笔/白板或进入另一层编辑状态 |
| 🔴 P0 | **正文预览不可灰化** | `ThoughtCard` 的正文预览保留卡片级 `13/20/400`，字重/颜色/字间距跟随 `READING.body`；禁止给正文加 `opacity < 1`、`secondaryText` 或其他弱化灰。只有日期/计数/tag 等 meta 可灰 |
| 🔴 P0 | **想法标签底部显示** | `ThoughtCard` 只在有真实 `tag_label` / 自定义色标标签名时显示标签；禁止把 HEX 色值 fallback 成「标签」；标签必须位于底部 meta 区，与日期同级 |
| 🔴 P0 | **搜索只做搜索** | 想法首页搜索禁止增加状态/类型/分类筛选胶囊；空搜索词不展示全量想法 |
| 🔴 P0 | **首页搜索必须全局** | 想法首页搜索必须通过 `searchThoughtHomeCards(query)` 检索全库想法 + 想法堆，并排除白板私有想法；禁止用当前叶子分类/当前想法堆的 `displayItems` 做 `title.includes`，否则切到别的胶囊时会搜不到真实存在的想法 |
| 🔴 P0 | **首页搜索视觉固定** | 想法首页全屏搜索框不显示“搜索想法”等占位字；结果固定双列 `numColumns={2}`，不得退回单列列表或临时筛选背景文案 |
| 🔴 P0 | **搜索结果不留中间层** | 想法搜索结果必须从 `SearchOverlay` 接收 `closeSearch`，并通过 `ThoughtCard.onNavigateStart` 在 `startEditing`、`navigation.push("ThoughtPile")` 或白板导航前关闭搜索层；禁止 BioDetail / ThoughtPile 返回后露出上一次搜索页面 |
| 🔴 P0 | **置顶图标样式** | 参见 `sys-ui-design` / `eng-shared-components` |
| 🔴 P0 | **「返回上一级」仍靠 navigation.goBack** | 想法堆 / 分类入口的打开通过 `navigation.push('ThoughtPile')` 进入新 Screen，返回最终仍由 `navigation.goBack` / 原 `beforeRemove` action 完成。由 `pilePosition` 展开进入的想法堆可在 goBack 前播放反向收回动画，但不存在「selectedBook 切换当前页内容」的逻辑，也不存在全屏白色覆盖层或展开遮罩 |
| 🟡 P1 | **页面不维护独立壁纸** | 沉思页背景统一来自 `WallpaperContext`；页面级图片壁纸 `thoughtsWallpaperUri` 已移除，禁止恢复双轨 |
| 🟡 P1 | **想法堆打开 / 收回动画** | 任意层级的正常浏览打开都必须先 `measureInWindow` 获取源想法堆布局，再直接 `navigation.push('ThoughtPile', { pile, pilePosition })` 进入新 Screen，并通过 route option 关闭系统默认转场与原生侧滑，避免 native 返回绕过 JS 收回动画；源堆测量失败或宽高为 0 时必须短帧重试，保证嵌套想法堆仍走同一展开动画；`pilePosition` 的入场只允许作为首次进入想法堆页的一次性动画源，动画完成后必须在本地消费掉，禁止从 BioDetail 等子页面右滑返回想法堆页时重播散开动画；但原始 `pilePosition` 必须保留为返回收回目标，返回时顶部返回、Android 系统边缘返回、Android 返回键、native-stack remove action 都必须通过 `usePreventRemove` 收敛到 `startPileExit()`，让堆内卡片沿入场路径反向收回后再放行原返回 action；禁止用页面级 PanResponder 硬抢系统边缘手势，禁止全屏白色覆盖层、展开遮罩或中间复刻卡片 |
| 🟡 P1 | **移动目标不复用展开动画** | 在 `isMoveMode` 下点击想法堆只是选择目标容器并进入确认页，必须不测量源堆、不传 `pilePosition`、不触发堆内卡片同步滑入；正常浏览打开想法堆的动画路径不得被移动逻辑改写 |
| 🟡 P1 | **堆内卡片同步滑入** | `ThoughtPile` 接收 `pilePosition` 后，堆内每张 `ThoughtCard` 必须在 `onLayout` 后 `measureInWindow` 获取自己的最终卡位，并从源想法堆中心同步 `translate` 到自己的目标位置；目标测量失败或宽高为 0 时必须短帧重试，不得直接置零导致个别卡片停在半路或不飞；FlashList masonry 必须传原始数组 `entryIndex`，并显式 `optimizeItemArrangement={false}`，禁止使用 render-time 计数器或让列表为了平衡列高重排原始顺序；所有卡片同一时长、无 index stagger、无发牌式逐张延迟、无明显 scale/fade 牌面效果；只允许极短 opacity ramp 避免首帧闪现 |
| 🟡 P1 | **堆内卡片同步收回** | 由 `pilePosition` 展开进入的 `ThoughtPile` 返回时，必须复用每张卡片最终卡位到源堆中心的同一组 `translate` delta，并将动画值从 1 反向驱动到 0；期间隐藏堆内头部和悬浮操作，锁定滚动，动画结束后再 `goBack` / dispatch 原 `beforeRemove` action。无 `pilePosition` 的移动目标页或普通 push 不触发收回动画 |
| 🟡 P1 | **想法堆页头部延后显露** | 从 `pilePosition` 打开想法堆时，`ThoughtsNavigationHeader` 的返回按钮和想法堆标题先保持布局但 `opacity: 0`，延后到卡片入场窗口结束后显示（约 320-340ms），避免新页面 mount 第一帧标题突然卡到状态栏下方；禁止用全屏遮罩解决该问题 |
| 🟡 P1 | **添加按钮可见条件** | `!isSelectionMode && !isEditing && isLeafTabSelected`，三条件同时满足才显示 |
| 🟡 P1 | **想法堆关联目标行** | `currentPile` 存在时显示关联目标/项目标签行（`pileLinkedPlans`），长按触发 Alert 确认后调用 `deleteLink` |
| 🟢 P2 | **Masonry 布局** | 双列等宽，使用 FlashList masonry 虚拟化；`optimizeItemArrangement={false}` 时按原始 index 顺序顺次分配左右列，卡片区左右 padding / 列间距 / 行距读取 `HOME_LAYOUT.thoughtMasonry` |
| 🟢 P2 | **系统标签顺序持久化** | 通过 AsyncStorage `thoughts_system_tabs_order` 持久化排序，编辑模式下可拖拽 |

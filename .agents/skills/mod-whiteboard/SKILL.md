---
name: mod-whiteboard
description: 涉及白板画布或白板预览缩略图修改时必须参照
---

# 白板画布 (Whiteboard)

> **定位**：自由空间画布 — 想法卡片的二维排列、分组、连接。
>
> **哲学锚点**：`product_philosophy.md` §2.5 第二层 — 「将散落的碎片在空间中**构建成结构**」
>
> 📖 三种白板类型与模式切换见 `WhiteboardScreen.js` 文件头部 docblock。

## 模块职责

- ✅ 无限画布（3000×3000）+ ScrollView 缩放（0.3x~3x）
- ✅ 三种白板类型：thought（想法堆）/ goal（规划）/ warehouse（仓库）
- ✅ 卡片拖拽定位 + 分组框 + 连线
- ✅ 编辑模式（选中、端口连线、分组创建/删除）
- ✅ 迷你预览 (MiniWhiteboard) — 当下页堆缩略图
- ✅ Radial Menu — 长按空白处弹出径向菜单（新建卡片/便签/导入）

## 组件树 (Component Tree)

### 白板画布 (WhiteboardScreen)

```
常量:
  MIN_SCALE = 0.3    MAX_SCALE = 3.0    GRID_SNAP = 20px
  CARD_SIZE = { w: 180, h: 120 }
  GROUP_FRAME_PADDING = 20px

<GestureHandlerRootView flex=1>
  <View style={container} bg='#FAFAFA'>

    <View row>                                                 Header
      [back] {boardTitle}                       [pin] [reset] [more]
      pin=锁定画布平移  reset=重置缩放  more=ActionSheet
    </View>

    <GestureDetector gesture={Simultaneous(Pan, Pinch)}>       画布手势层
      <Animated.View                                           画布变换容器
        transform = [
          { translateX: panX },
          { translateY: panY },
          { scale: pinchScale }
        ]
      >
        === 网格背景 ===
        <SVG repeat pattern dots>                              点阵网格

        === 连线层(底层) ===
        <SVG>
          {connections}.map -> <Path                            贝塞尔曲线连线
            d = cubic bezier(fromPort -> toPort)
            stroke = sourceCard.soulColor || '#CCC'
            strokeWidth = 2
          />
        </SVG>

        === 分组框层 ===
        {groupFrames}.map -> <GroupFrame                       可拖拽分组框
          position = absolute
          x, y, w, h
          bg = groupColor + '08'
          border = groupColor + '30', borderRadius=16
          拖拽标题栏 -> 整组移动(frame + 内部卡片)
          边缘拖拽 -> 调整大小
          <Text>{groupTitle}</Text>
        />

        === 卡片层(顶层) ===
        {cards}.map -> <WhiteboardCard                         可拖拽卡片
          position = absolute
          x, y (snap to GRID_SNAP)
          w = CARD_SIZE.w, h = auto
          bg = white, borderRadius = 12
          shadow = elevation 3
          灵魂色左边条 = borderLeftWidth:3, borderLeftColor:soulColor

          <Text bold>{card.title}</Text>
          <Text gray numberOfLines=3>{card.preview}</Text>

          === 端口 ===
          <Port position=top|right|bottom|left                 连线端口 x4
            size = 12, borderRadius = 6
            拖拽 -> 创建临时连线 -> 松手检测目标端口
          />

          手势: tap=打开详情 / longPress=开始拖拽 / doubleTap=编辑标题
        />

      </Animated.View>
    </GestureDetector>

    === 底部工具栏 ===
    <View style={bottomBar} row>
      [+ 卡片]  [+ 分组]  [+ 连线模式]  [zoom 滑块]
    </View>

  </View>
</GestureHandlerRootView>
```

### 白板预览缩略图 (WhiteboardPreview)

> **渲染策略：屏幕坐标映射 + 全尺寸卡片绕左上角 scale**
> 每张卡片以全尺寸（CARD_W=170, fontSize=15, padding=14）渲染，
> 通过 transform 从左上角等比缩小，clipWrapper 负责裁剪，保证与真实白板卡片视觉一比一。

```
<Bounceable onPress={onPress}>                                外层整体点击 → 进入白板
  <clipInner overflow=hidden>                                 点阵背景容器
    <DotGrid />                                               SVG 点阵
    {vg}.map -> <groupFrame position=absolute />              分组框(屏幕坐标)
    {vc}.map ->
      <Pressable position=absolute left=sx top=sy w=sw h=sh>  ← 单卡点击 → BioDetail
        <clipWrapper w=sw h=sh overflow=hidden>               ⚠ overflow:hidden 放这里
          <fullSizeCard                                       ⚠ 全尺寸卡片：
            position=absolute top=0 left=0                   ⚠ 必须绝对定位 + top/left=0
            width=CARD_W                                      ⚠ 固定宽度
            height=origH                                      ⚠ 必须固定高度！
            transform=[
              translateX = -CARD_W/2*(1-scale),              ⚠ 抵消 RN 默认中心缩放偏移
              translateY = -origH/2*(1-scale),               ⚠ 使锚点变为左上角(0,0)
              scale
            ]
          >
            <colorBar h=4 />
            <View p=14>
              <Text fontSize=15 NotoSerifSC_700Bold>{title}</Text>
              <Text fontSize=13 gray>{preview}</Text>
              <Text fontSize=10 lightGray>{date}</Text>
            </View>
          </fullSizeCard>
        </clipWrapper>
      </Pressable>
  </clipInner>
  <badge bottomRight>N 张卡片</badge>
</Bounceable>

坐标变换公式：
  scale   = min(CONTAINER_W / contentW, PREVIEW_H / contentH, 0.6)
  sx      = (board_x - minX + pad) * scale + offsetX
  sy      = (board_y - minY + pad) * scale + offsetY
  sw      = CARD_W * scale
  sh      = estimateCardHeight(card) * scale
  origH   = estimateCardHeight(card)    ← 用于 transform 计算
  offsetX = (CONTAINER_W - contentW * scale) / 2
```

## 操作映射 (Interaction Map)

### 全局与顶部视图
- **[双指平移/缩放]**：原生 ScrollView 控制器 `0.3x~3x`，由 `zoomScaleRef` 持续追踪。
- **[ 长按空白处 ]**：弹出径向菜单 (RadialMenu) → [新建便签] / [新建想法] / [导入实体]。
- **[白板标题/分类 ▾]**：(Warehouse模式下) 点击切换当前关注的子分类，跳转视口。

### 单卡片交互 (WhiteboardCard类)
- **[短按卡片]**：普通模式下，调用 `handleCardPress` 导航到对应 BioDetail 或实体详情。编辑模式下变为选中。
- **[长按卡片]**：触发拖拽。通过 `setScrollEnabled(false)` 锁定画布。
- **[拖拽落点判定]**：
  - 如果被拖出原分组框 → 解除分组绑定 + 触觉震动 Haptics。
  - 实体跨越不同分类的分组框 → 更改实体 category_id + 触觉震动。

### 分组框交互 (BoardGroupFrame)
- **[拖拽标题栏]**：移动整个分组框。由于包含多张卡片，拖拽开始时使用 `snapshot` 记录所有内部成员相对位置实现同步移动。
- **[拖拽右下角]**：改变分组框长宽，触发 `handleGroupResize()`。
- **[长按标题栏]**：弹出动作菜单，删除分组框（默认保留内部卡片）。

### 连线与编辑模式
- **[点击编辑按钮 [⋯]]**：进入编辑模式，显示每张卡片的[连接端口(LinkEndpoint)]和底部工具栏。
- **[拖拽连接端口]**：从卡片边缘拉出一条连线，松手落点在另一张卡片上时，触发 `createLink()`。
- **[点击连线中点]**：如果连线带有标签，可编辑此关联的描述，或删除该连线。
- **[底部工具 - 创建分组]**：至少选中 2 张卡片后，点击创建分组弹出标题输入，生成一个包裹所有选中卡片的新 Group。
- **[底部工具 - 删除]**：批量删除选中的连线、卡片或分组。

### 白板缩略图 (WhiteboardPreview - 位于当下页"沉淀"区)
- 渲染组件：`engines/whiteboard/WhiteboardPreview.js`（含真实标题、内容预览、点阵背景）
- 数据来源：`getPinnedPilesWithChildren()` → `pile.recentChildren`（包含 `board_x/board_y` 白板坐标）
- **[点击整体区域]**：进入全屏 WhiteboardScreen（`handleOpenPile`）
- **[点击单张卡片]**：通过 `onCardPress` prop 深链接到 BioDetail（`handleOpenCard`）
- 数据映射：`pile.recentChildren` → `cards`，`groups=[]`（pinnedPile 无分组框数据）

## 三种白板类型

| 类型 | 数据关系 | 分组框含义 | 卡片类型 |
|------|---------|-----------|---------|
| thought | **堆 = 白板**（同一份数据的两种展示，双向同步） | 手动分组 | WhiteboardCard |
| goal | 目标层级为真相，白板为投影 | 阶段 → 自动分组 | PlanWhiteboardCard |
| warehouse | 列表为真相，白板为投影 | 子分类 → 自动分组 | EntityWhiteboardCard |

> 想法堆移到其他分类标题下时，白板不受任何影响 — 分类只是展示层面的归属。
> 仓库/规划白板跟着数据源走，数据源变则白板投影跟着变。

## 关键文件

| 文件 | 职责 |
|------|------|
| `Thought/screens/WhiteboardScreen.js` | 全屏白板主体（~1031 行） |
| `Thought/components/BoardGroupFrame.js` | 分组框组件 |
| `Schedule/components/LinkedThoughtsSection.js` | 沉淀区——使用 `WhiteboardPreview` 渲染缩略图 |
| `engines/whiteboard/cards/WhiteboardCard.js` | 想法卡片组件 |
| `engines/whiteboard/cards/EntityWhiteboardCard.js` | 实体卡片组件 |
| `engines/whiteboard/cards/PlanWhiteboardCard.js` | 规划卡片组件 |
| `engines/whiteboard/hooks/useCardDrag.js` | 卡片拖拽 hook |
| `engines/whiteboard/hooks/useWhiteboardLinks.js` | 连线计算 hook |
| `engines/whiteboard/WhiteboardPreview.js` | 缩略图预览 |

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **Ref-Tracking** | 缩放/平移/拖拽位置用 ref 追踪，只在手势结束时 setState | ← setState 导致拖拽卡顿 |
| 🔴 P0 | **视口修复四层防御** | contentOffset + onLayout + 梯度setTimeout + 1200ms健康检查 | ← iOS ScrollView mount 时 scrollTo 被吞 |
| 🔴 P0 | **连线拖拽节流** | `handleDragMove` 中的 `setLinksVersion` 必须节流 ≥60ms，禁止每帧触发 SVG 重绘 | ← iOS react-native-svg 原生层在高频 Path 更新时崩溃（2026-04-02） |
| 🔴 P0 | **连线端口固定** | 连线创建后 source_port/target_port 存入 links 表，渲染使用固定值，禁止拖拽中动态切换 | ← 动态切换 + 高频重绘 = 闪退（2026-04-02） |
| 🟡 P1 | **State 快照** | 分组框拖拽开始时 snapshot 所有成员卡片原始位置 | ← 分组拖拽子卡片位置散落 |
| 🟡 P1 | **保存时机** | 手势结束时批量写入 DB，不在拖拽过程中写 | ← 拖拽中写 DB 卡顿 |
| 🟡 P1 | **仓库白板初始化顺序** | ensureBoardPositions → ensureSubcategoryGroups → ensureItemBoardPositions → loadAll | ← 顺序错导致实体浮在框外 |
| 🟡 P1 | **导航去重** | 用 `key: wb_${pile.id}` 避免重复打开同一白板 | ← 重复 push |
| 🟢 P2 | **类型检测** | `useBoardType()` 先异步检测 boardType 再初始化数据 | ← 类型未准备好就加载 |
| 🔴 P0 | **沉淀区禁止内联骨架版缩略图** | `LinkedThoughtsSection` 中的白板缩略图**必须**使用 `WhiteboardPreview`，禁止在此文件内再写一个只显示色块骨架的内联版本 | ← 2026-03-28 曾误引入骨架版 MiniWhiteboard，导致沉淀区卡片不可见、只显示灰条 |
| 🔴 P0 | **overflow:hidden 必须是 transform-View 的直接父级** | `WhiteboardPreview` 中，裁剪用的 `clipWrapper`（overflow:hidden）必须是 `fullSizeCard`（有 transform）的**直接父级**。禁止把 overflow:hidden 放在更外层的 Animated.View（contentStyle）上 | ← RN 的 overflow:hidden 在 layout 阶段执行，早于 transform 合成阶段，若层级错误则 transform 后的内容已被提前截断，卡片不可见 |
| 🔴 P0 | **全尺寸卡片必须锁定 height + 绝对定位** | `fullSizeCard` View 必须写死 `position:absolute, top:0, left:0, height:origH`（不能靠文本流自适应高度） | ← 动态高度导致 RN 计算出的 View 中心与公式中 `origH/2` 不匹配，translateY 偏移量失效，缩放内容被推出 clipWrapper 裁剪区导致白屏 |

## ⚠️ 视口滚动修复（iOS ScrollView 缩放铁律）

> iOS ScrollView 在 `minimumZoomScale < 1` 时，mount 时的 `scrollTo` 可能被静默吞掉，导致视口停留在 (0,0) 而内容在远处。

**4 层防御体系**：

```
第 1 层：contentOffset 属性   — ScrollView prop 直接设置初始偏移
第 2 层：handleCanvasLayout    — 每次 onLayout 事件强制定位（前 5 次）
第 3 层：梯度 setTimeout 重试  — 50 / 150 / 300 / 500 / 800ms
第 4 层：1200ms 健康检查       — 比对 lastScrollOffset vs target，偏差 >100px 强制修复
```

**关键 ref**：
- `initialOffsetRef` — 目标偏移（min(cards+groups) - 40px padding）
- `lastScrollOffset` — onScroll 事件持续追踪的实际位置
- `scrollRetryCount` — handleCanvasLayout 执行计数器（限 5 次）

## ⚠️ 仓库白板初始化顺序（warehouse 类型）

> 初始化顺序错误会导致新实体浮在分组框外面。

```
1. ensureBoardPositions(boardId)          — 想法卡片坐标
2. ensureSubcategoryGroups(boardId, catId) — 为子分类创建分组框
3. ensureItemBoardPositions(catId)         — 将无坐标实体放入匹配的分组框
4. loadAll()                               — 加载全部数据
```

**`ensureItemBoardPositions` 核心逻辑**：
- 按 `category_id` 分组新实体
- 查 `board_groups` 表找 `category_id` 匹配的分组框
- 统计框内已有实体数 → 计算下一个网格位置
- 框高不足时自动 `UPDATE board_groups SET height = ?`
- 无匹配分组框 → 默认位置 `(1000, startY)`


## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改卡片组件 API / 拖拽 hook | `eng-whiteboard` |
| 涉及连线数据 (createLink/deleteLink) | `eng-relationship-graph` |
| 涉及拖拽手势原则 | `sys-gesture-principles` |

### 引擎层（源码真实位置 `engines/whiteboard/`）

| 文件 | 职责 |
|------|------|
| `engines/whiteboard/cards/WhiteboardCard.js` | 想法卡片组件 |
| `engines/whiteboard/cards/EntityWhiteboardCard.js` | 实体卡片组件 |
| `engines/whiteboard/cards/PlanWhiteboardCard.js` | 规划卡片组件 |
| `engines/whiteboard/cards/PortDot.js` | 连接端口点 |
| `engines/whiteboard/hooks/useCardDrag.js` | 卡片拖拽 hook |
| `engines/whiteboard/hooks/useWhiteboardLinks.js` | 连线计算 hook |
| `engines/whiteboard/hooks/useWhiteboardRadialMenu.js` | 径向菜单 hook |
| `engines/whiteboard/WhiteboardPreview.js` | 缩略图预览 |
| `engines/whiteboard/WhiteboardSubComponents.js` | 网格线 + 端口 + 菜单 |

> 旧路径（`Thought/components/`、`Thought/hooks/`）保留 re-export proxy，消费者无需改动。

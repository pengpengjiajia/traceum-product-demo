# 白板组件树与坐标规范

## WhiteboardScreen 组件树

```
常量:
  WHITEBOARD_CANVAS_SIZE = 12000    MIN_SCALE = 0.35    MAX_SCALE = 4.0    GRID_SNAP = 20px
  CARD_SIZE = { w: 180, h: 120 }
  GROUP_FRAME_PADDING = 20px

<StatusBar translucent backgroundColor="transparent" />

<View style={root} flex=1 fullscreen bg=pageBg>
  <LinearGradient absoluteFill pageBg→cardBg→pageBg />

  === 顶部浮层导航（绝对定位，zIndex=100，pointerEvents=box-none） ===
  <View position=absolute top=insets.top left=0 right=0
        paddingHorizontal=16 paddingTop=0>
    <GlassAddButton w=40 h=40 borderRadius=20 materialVariant=overlay>← 返回（正圆）
      <Ionicons chevron-back size=22 />
    </GlassAddButton>
    <HeaderPill h=40 borderRadius=20 continuous>     ← 白板标题（胶囊）
      <Ionicons boardIcon size=15 color=#6366F1 />
      <Text NotoSerifSC_700Bold size=14>{title}</Text>
    </HeaderPill>
    <GlassAddButton w=40 h=40 borderRadius=20 materialVariant=overlay> ← 默认编辑入口（正圆）
      <Ionicons create-outline/checkmark size=22 />       ← 只进入/退出编辑模式（显示端口/连线/选中工具）
    </GlassAddButton>
    {选中后展开 → <HeaderPill h=40 minW=40 borderRadius=20 continuous>
      <HeaderActionButton 40×40 transparent / checkmark size=22 / neutral />
      {editMode && ≥2张 → HeaderActionButton 40×40 transparent / albums-outline size=22 / neutral}
      {editMode && >0张 → HeaderActionButton 40×40 transparent / trash-outline size=22 / neutral}
    </HeaderPill>}
  </View>

  === 头部玻璃材质（BlurView 三层）===
  外层 View: borderRadius=H/2, borderCurve=continuous
             shadow 复用想法详情顶部 GlassAddButton 的三层软阴影
  内层 View: overflow=hidden, borderRadius=H/2, borderCurve=continuous
             border=hairline rgba(120,120,120,0.18)
    BlurView intensity=35 tint=light absoluteFill
    View absoluteFill bg=cardBg opacity=0.25   ← 保留轮廓感；禁止>0.5

  <PanResponder-driven ScrollView>
    <Animated/View transform=[translateX, translateY, scale]>
      <WhiteboardGridLayer />            点阵网格（双端都必须可见；按 viewportBounds 只渲染附近 tile）
      <WhiteboardLinkLayer />            连线层（per-link SVG）
      <WhiteboardCardLayer />            卡片/便签/分组层（memo；groupDragPreview 预览）
    </Animated/View>
  </PanResponder-driven ScrollView>

</View>
```

右侧普通入口必须是白色 overlay `GlassAddButton`，不得在白底玻璃上再叠灰色内圆。右侧动作胶囊展开后，确认、分组、删除是同一套 `40 × 40` 透明圆形命中面；图标统一 `22`，颜色保持黑白灰。删除不在头部常驻红色裸图标，危险语义只在删除确认弹窗里表达。

## WhiteboardPreview 缩略图组件树

> **渲染策略：屏幕坐标映射 + 全尺寸卡片绕左上角 scale**
> 每张卡片以全尺寸（CARD_W=170, fontSize=15, padding=14）渲染，
> 通过 transform 从左上角等比缩小，clipWrapper 负责裁剪。

```
<Bounceable onPress={onPress}>                                外层整体点击 → 进入白板
  <clipInner overflow=hidden>                                 点阵背景容器
    <DotGrid />                                               SVG 点阵
    {vg}.map -> <groupFrame position=absolute />              分组框(屏幕坐标)
    {vc}.map ->
      <Pressable position=absolute left=sx top=sy w=sw h=sh>  ← 整体点击(onCardPress已删除)
        <clipWrapper w=sw h=sh overflow=hidden>               ⚠ overflow:hidden 放这里（直接父级）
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
```

## 白板卡片视觉合同

白板卡片与想法首页卡片共享同一套材质语言，但不做完全等尺寸复制：首页卡片负责阅读，白板卡片负责画布节点识别。

- 外壳：`whiteboardCardChrome.js` 统一输出 `surface + wash + rim light`，rim 必须包含顶亮与底边弱暗，阴影默认回到系统 L1。
- 想法白板卡文字：标题 `15 / 22 / 600 / #1A1A1A / 0`，正文预览保留卡片级 `13 / 20`，字重/颜色/字间距跟随 `READING.body`（`400 / #2C2C2E / 0`），日期 `micro` 且数字等宽。
- 实体 / 规划白板卡的正文类预览也必须跟随 `READING.body` 的字重和正文色，不能退到辅助灰；副标题、状态、计数才使用 `micro/#8E8E93`。
- 白板卡片可保持更小宽度和更紧凑留白；不得把正文降到不可读的浅灰，也不得在单个卡片组件里自造第二套边框/阴影参数。
- 分组框统一复用普通 `BoardGroupFrame` 的中性灰虚线框与灰色标题胶囊；标题胶囊只显示标题本身，不显示“长按拖动”等说明文字。
- 规划白板不渲染 Stage 分组框；`stage_id` 只表达项目归属、阶段周期约束和默认布局 lane，历史带 `stage_id` 的 `board_groups`、无效 `stage_id` 分组和相关连线必须在布局准备阶段清理。

## 坐标变换公式

```
scale   = min(CONTAINER_W / contentW, PREVIEW_H / contentH, 0.6)
sx      = (board_x - minX + pad) * scale + offsetX
sy      = (board_y - minY + pad) * scale + offsetY
sw      = CARD_W * scale
sh      = estimateCardHeight(card) * scale
origH   = estimateCardHeight(card)    ← 用于 transform 计算
offsetX = (CONTAINER_W - contentW * scale) / 2
```

## Canvas 居中与 Pinch 公式

```js
// Canvas 坐标
WHITEBOARD_CANVAS_CENTER = WHITEBOARD_CANVAS_SIZE / 2

// Android/shared jumpTo
translateX = viewportW / 2 - canvasX * scale
translateY = viewportH / 2 - canvasY * scale

// iOS/native jumpTo
scrollX = canvasX * zoomScale - viewportW / 2
scrollY = canvasY * zoomScale - viewportH / 2

// Pinch（正确公式）
ratio = newScale / startScale
newPanX = startPanX * ratio + (focal_screen_x - W/2) * (1 - ratio)
// 注意：错误版本缺少 startPanX 项（2026-04-04 踩坑）
```

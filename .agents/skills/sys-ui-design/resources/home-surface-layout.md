# 首页视觉骨架

适用页面：当下首页、想法根首页、仓库首页。

## 目标

三类首页必须读起来像同一个 App 的同一层级：顶部标题/工具、胶囊选择器、内容区起点、卡片节奏、右下 FAB、底部 TabBar 避让保持统一。业务内容可以不同，但页面骨架不能各自手调。

## 代码真源

统一布局值放在：

- `src/shared/theme/homeLayout.js`

页面级代码禁止继续硬编码这一类值：

- 顶部 Header 的左右 padding、上下 padding、右侧工具间距、工具命中容器尺寸（想法 / 仓库）
- 胶囊行左右 padding、行间距、Header 到胶囊的收口（想法 / 仓库）
- 首页内容底部 padding
- 右下 FAB 的 bottom/right/size/iconSize
- 想法 Masonry 的左右 padding、列间距、卡片纵向节奏
- 仓库 3 列网格的左右 padding、列间距、行间距、图片圆角
- 当下页 ScrollView 左右基准、底部避让、右下 FAB

## 页面差异边界

### 当下首页

当下页可以保留周日期条、`TidalFlowHeader` 和行动时间锚点列表；它是同一骨架里的「日程/时间视图」，不是仓库/想法的 Header + 胶囊结构。它必须读取 `HOME_LAYOUT.dasein` 与 `HOME_LAYOUT.fab` 控制页面左右基准、底部避让和 FAB，禁止在 `DaseinView.styles.js` / `DaseinViewContent.js` 继续手写这些值。

### 想法首页

想法根首页继续使用双列 Masonry，文件夹和想法卡片保留自己的内容形态。文件夹卡片的置顶针、标题、项数仍由 `ThoughtCard` 控制，不允许为了统一布局把文件夹改成仓库实体卡片。

### 仓库首页

仓库实体卡片必须保持「图片浮在文字外面」：

- 图片/封面是独立上层视觉体；
- 标题和摘要在图片下方，不包进同一个白色内容卡；
- 不允许为了靠近想法卡片而把图片和文字塞进一张白卡；
- 图片加载失败必须降级为中性占位面，不能露出错误截图、堆栈文本或黑块。

## 统一规则

1. 想法 / 仓库根首页 Header 复用 `WarehouseHeader`；标题和工具图标读取 `HOME_LAYOUT.header`。
2. 想法 / 仓库分类胶囊复用 `DraggablePillRow`；左右 padding 与行距读取 `HOME_LAYOUT.selector`。
3. 根首页内容区必须给底部 TabBar 和 FAB 留足空间，读取 `HOME_LAYOUT.content.bottomPadding`。
4. 根首页 FAB 读取 `HOME_LAYOUT.fab`，不得各页面自定 bottom/right。
5. 首页卡片间距只能通过对应布局 token 调整，禁止在 JSX 行内写临时 padding/gap。

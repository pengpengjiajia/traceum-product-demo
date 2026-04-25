# 布局规范

## 圆角（只有 1 个值）

```
borderRadius: 20   ←  一切矩形容器统一
```

| 元素尺寸 | 效果 |
|---------|------|
| 大容器 (380×200) | 优雅圆角矩形（20/200 = 10%） |
| 中按钮 (100×50) | 柔软近胶囊（20/50 = 40%） |
| 小标签 (60×32) | 自动变胶囊（20/32 > 50%） |

> ✅ 引用 `RADIUS.standard` from `designTokens.js`，禁止硬编码
> ✅ `borderCurve: 'continuous'`（Apple 超椭圆）
> ✅ 详情弹层不再依赖 iOS formSheet 圆角例外

## 悬浮 3 层

| 层级 | 名称 | 阴影参数 | 材质 | 典型组件 |
|------|------|---------|------|---------|
| **L0** | 平面 | 无 | 无 | 列表行、section 分区、行内文字 |
| **L1** | 浮卡 | `shadowColor: #000, opacity: 0.06, radius: 8, offset: {0,0}` | 白底 + hairline 边框 | ItemCard、OverviewCard、区块卡片 |
| **L2** | 悬浮 | 三层弥散阴影 + BlurView + Rim Light | 毛玻璃 | 系统高光胶囊、FAB、Tab Bar、GlassEditBar |

> L2 详细实现见 `material.md`

## 间距

| 位置 | 值 |
|------|---|
| 容器水平 | `marginHorizontal: 16` |
| 列表行垂直 | `paddingVertical: ≥ 16` |
| 详情页水平 | `paddingHorizontal: 16–20` |

## 图标

- 顶部/标题栏裸图标：`size={22}`，`<Ionicons color="#3C3C43" />`，不包色块
- 圆形毛玻璃控件内图标：`size={20}`，控件直径固定 `36`
- 图标克制：删掉还能理解 → 不该有

## 铁律

| 级别 | 铁律 | 约束 |
|------|------|------|
| 🔴 | **圆角统一 20** | 矩形一律 `20`（`RADIUS.standard`），无例外 |
| 🔴 | **禁止 includeFontPadding: false** | 用于大标题时会导致 Flex 容器高度坍塌 |
| 🔴 | **overflow 分层** | 阴影溢出用 `visible`，裁切子内容用 `hidden`，两者都要 → 双层 View |

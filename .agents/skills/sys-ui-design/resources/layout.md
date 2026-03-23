# 布局规范

## 圆角 6 档（🔴 P0）

| 档 | 值 | 用在 |
|---|---|---|
| full | `height/2` | 胶囊 Pill、FAB |
| xl | **24** | GlassCard、Detail Modal |
| lg | **20** | 弹窗主体、浮层 |
| md | **16** | 菜单、Inset Grouped |
| sm | **12** | Tag、输入框、缩略图 |
| xs | **8** | Badge、色块 |

> ❌ 禁止中间值：6/9/10/11/13/14/15/18/28/32

**嵌套公式**：内层 r = 外层 r − padding（如 r:20 − p:8 = 内 r:12）

**overflow**：阴影溢出用 `visible`，裁切子内容用 `hidden`，两者都要 → 双层

## 间距

| 位置 | 值 |
|------|-----|
| 容器水平 | `marginHorizontal: 16` |
| 列表行垂直 | `paddingVertical: ≥ 16` |
| 详情页水平 | `paddingHorizontal: 16–20` |

## 页面层级

| | 一级大厅 | 二级详情 |
|---|---|---|
| 背景 | LinearGradient + 毛玻璃 | 纯色 |
| 容器 | GlassCard `r:24` | 一卡到底 `r:20` |
| 分组标题 | 卡片**外** `13px #8E8E93` | 卡片内 |

## 图标

- 裸图标：`<Ionicons color="#3C3C43" />` 不包色块（Dashboard 大入口除外）
- 图标克制：删掉还能理解 → 不该有

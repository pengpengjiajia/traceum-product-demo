# 布局规范

## 圆角 4 档（🔴 P0）

| 档 | 值 | 用在 |
|---|---|---|
| full | `height/2` | 胶囊 Pill、FAB、圆形按钮 |
| xl | **24** | GlassCard、Detail Modal、弹窗主体、浮层 |
| md | **16** | 内嵌卡片、菜单、Tag、输入框、缩略图、detailBlock |
| sm | **12** | Badge、色块、segment 内按钮、小图标容器 |

> ❌ 禁止中间值：6/8/9/10/11/13/14/15/18/20/28/32
> ✅ 比以前更圆 —— 旧的 12 档全部升至 16，旧的 8 档升至 12

**嵌套公式**：内层 r = 外层 r − padding（如 r:20 − p:8 = 内 r:12）

**overflow**：阴影溢出用 `visible`，裁切子内容用 `hidden`，两者都要 → 双层

## 间距

| 位置 | 值 |
|------|-----|
| 容器水平 | `marginHorizontal: 16` |
| 列表行垂直 | `paddingVertical: ≥ 16` |
| 详情页水平 | `paddingHorizontal: 16–20` |

### 🚨 顶部导航栏 / Header 高度防坍塌铁律
- **病征**：在进行“裸图标（Bare Icon）”重构时，去除了原有的 36px 灰色药丸底色容器。此时若为了视觉对齐给旁边的 38px 大标题加上 `includeFontPadding: false`，会导致系统字体的物理上下边界被切除，引发整个 Flex 容器高度**急剧坍塌（缩水超过 15px+）**。
- **强制规避**：
  1. **绝对禁止** 在顶部大字号标题（如 `WarehouseHeader`、`ThoughtsScreen` 的“仓库/想法”）使用 `includeFontPadding: false` 和试图消除负边距的 Hack。
  2. 必须保留 Android/iOS 系统字体的自带行高白边，依靠大字体原生的包裹高度来自然撑开顶部的呼吸感和排版比例。

## 页面层级

| | 一级大厅 | 二级详情 |
|---|---|---|
| 背景 | LinearGradient + 毛玻璃 | 纯色 |
| 容器 | GlassCard `r:24` | 一卡到底 `r:20` |
| 分组标题 | 卡片**外** `13px #8E8E93` | 卡片内 |

## 图标

- 裸图标：`<Ionicons color="#3C3C43" />` 不包色块（Dashboard 大入口除外）
- 图标克制：删掉还能理解 → 不该有

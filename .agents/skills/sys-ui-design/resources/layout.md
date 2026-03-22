# 视觉基调与布局规范

## 1. 极致排版对比 (Extreme Typographic Hierarchy)

- **英雄数据**：`28px-34px`，`fontWeight: '800' or '900'`，Tabular-nums
- **微型辅助**：`10px-11px`，`fontWeight: '500'`，颜色降级（如 `#AEAEB2`）

## 2. 方圆之境 (Squircle Dominance)

- **容器级卡片**：`borderRadius: 24`
- **列表/次级卡片 (Inset Grouped)**：`borderRadius: 16`
- **小元素 (Tag/胶囊)**：`borderRadius: 8` 或 `999` (Pill)

## 3. 内嵌式卡片范式 (Inset Grouped Pattern)

- 容器水平边距：`marginHorizontal: 16`
- **分组标题在卡片外面**：`fontSize: 13, color: #8E8E93`
- **行间分隔**：优先 `paddingVertical` 留白，分割线限 `StyleSheet.hairlineWidth`

## 4. 列表行呼吸感 (Generous Row Height)

- 列表行：`paddingVertical: 16`（最低值）
- 详情页属性行：`paddingVertical: 14~16`

## 5. 裸图标原则 (Naked Icons)

```
✅ 列表行：<Ionicons name="calendar-outline" size={18} color="#3C3C43" />
❌ 列表行：<View style={{ backgroundColor: '#007AFF15', borderRadius: 8 }}><Ionicons ... /></View>
```

- **Dashboard 大入口除外**：可使用 `28x28, borderRadius: 8` 柔和色块包裹

## 5.5. 图标克制原则 (Icon Restraint)

**判断标准**：删掉这个图标后，用户是否仍能毫无障碍地理解界面？如果是，就不该有这个图标。

## 6. 悬浮飞船式控制舱 (Floating Control Centers)

- 上浮（Bottom Margin），胶囊体 `borderRadius: 999`
- 毛玻璃 `glassIntensity` 或深色块

## 页面层级

| | 一级大厅（Dashboard） | 二级详情 |
|---|---|---|
| 背景 | LinearGradient + 光斑 | 纯色 |
| 容器 | Inset GlassCard (`radius: 24`) | 一卡到底 (`radius: 16`) |
| 间距 | paddingHorizontal 14-16 | paddingHorizontal 16-20 |

> 所有 Push 进入的详情页，正文区域使用**一整张连续白色卡片**。

## 层级与光影

| 维度 | 规范 |
|------|------|
| 背景 | `WallpaperContext` 壁纸系统 |
| 毛玻璃 | `glassIntensity`（默认 75） |
| 反光边框 | `rgba(255,255,255,0.7)` |
| 阴影 | `shadowColor: '#002B5B', shadowOpacity: 0.08, shadowRadius: 24` |

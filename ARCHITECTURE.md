# 🏗 项目架构文档

> **相关文档**：[功能说明](./docs/feature_spec.md) · [数据模型](./docs/data_model.md) · [设计规则速查](./docs/philosophy_quickref.md) · [路线图](./docs/roadmap.md)
## 技术栈
- **框架**: React Native + Expo (Managed Workflow)
- **语言**: JavaScript
- **样式**: StyleSheet
- **导航**: React Navigation (Stack + Bottom Tab)
- **路径别名**: `babel-plugin-module-resolver` + `jsconfig.json`

---

## 目录结构

```
APP/
├── App.js                          # 入口：字体加载 + ThemeProvider（~55行）
├── index.js                        # Expo 注册入口
├── babel.config.js                 # Babel 配置 (含路径别名)
├── jsconfig.json                   # IDE 路径跳转支持
├── ARCHITECTURE.md                 # 本文件
├── scripts/                        # 自动化工具脚本 (详见 scripts/README.md)
└── src/
    ├── navigation/                 # ====== 导航层 ======
    │   └── AppNavigator.js         # Stack + Tab 导航配置
    │
    ├── engines/                    # ====== 引擎层（基础设施）======
    │   ├── graph/                  # 知识图谱引擎
    │   ├── thought-template/       # Markdown 编辑器引擎
    │   └── whiteboard/             # 白板卡片引擎
    │
    ├── features/                   # ====== 业务功能域 ======
    │   ├── Home/                   # 仓库首页 (Tab: "仓库")
    │   │   ├── screens/HomeScreen.js
    │   │   └── components/
    │   │
    │   ├── Museum/                 # 实体博物馆
    │   │   ├── routes.js           # 路由注册配置
    │   │   └── screens/ (4个Screen)
    │   │
    │   ├── Schedule/               # 日程规划 (Tab: "规划")
    │   │   ├── screens/ScheduleScreen.js
    │   │   ├── components/ (10个组件)
    │   │   ├── hooks/
    │   │   ├── utils/
    │   │   └── ScheduleView.js
    │   │
    │   ├── Thought/                # 想法/笔记 (Tab: "想法")
    │   │   ├── routes.js
    │   │   ├── screens/ (3个Screen)
    │   │   └── components/
    │   │
    │   └── Profile/                # 个人中心 (Tab: "我的")
    │       ├── routes.js
    │       └── screens/ (4个Screen)
    │
    └── shared/                     # ====== 全局共享层 ======
        ├── database/               # 数据库 (SQLite)
        ├── context/                # React Context (主题)
        ├── theme/                  # 颜色常量/设计令牌
        ├── utils/                  # 工具函数
        └── components/
            ├── charts/             # 图表类
            ├── ui/                 # 基础 UI
            └── shared/             # 通用业务组件
```

---

## 路径别名

| 别名 | 实际路径 | 用途 |
|---|---|---|
| `@shared/*` | `./src/shared/*` | 引用共享层代码 |
| `@features/*` | `./src/features/*` | 跨域引用其他 feature |
| `@engines/*` | `./src/engines/*` | 引用引擎层代码 |

> **重要**：别名同时在 `babel.config.js`（编译时）和 `jsconfig.json`（IDE 支持）中配置，确保编辑器 Ctrl+Click 跳转和 IntelliSense 都能正常工作。

### Import 规则

```javascript
// ✅ 共享层 → 使用 @shared 别名
import { useTheme } from '@shared/context/ThemeContext';
import { insertPlan } from '@shared/database/database';

// ✅ 同域内 → 使用相对路径
import ActionDetailModal from '../components/ActionDetailModal';

// ✅ 跨域引用 → 使用 @features 别名
import ActionDetailModal from '@features/Schedule/components/ActionDetailModal';

// ❌ 禁止：相对路径跨越 features 边界
import Xxx from '../../../shared/database/database';
```

### 依赖方向规则（防止循环依赖）

```
shared 层  ←  engines 层  ←  features 层  ←  navigation 层  ←  App.js
   ↑              ↑              ↑
   |              |              | (尽量避免)
   |              |           feature → feature 跨域引用
   |              |
   |              不能反向引用 features
   |
   不能反向引用 features 和 engines
```

---

## 路由注册

每个 Feature 通过 `routes.js` 声明自己的路由，在 `AppNavigator.js` 中自动注入：

```javascript
// src/features/Museum/routes.js
export const museumRoutes = [
  { name: "AddItem", component: AddItemScreen, options: { title: "添加" } },
  // ...
];

// src/navigation/AppNavigator.js 自动合并
const featureRoutes = [...museumRoutes, ...thoughtRoutes, ...profileRoutes];
```

---

## 新功能开发指南

### 添加新 Feature

1. 在 `src/features/NewFeature/` 下创建 `screens/`、`components/`、`routes.js`
2. 在 `routes.js` 中导出路由数组
3. 在 `AppNavigator.js` 中 import 并合并到 `featureRoutes`

### 文件命名规范

| 类型 | 命名规则 | 示例 |
|---|---|---|
| Screen | `XxxScreen.js` | `HomeScreen.js` |
| 组件 | `PascalCase.js` | `ActionDetailModal.js` |
| Hook | `useXxx.js` | `useScheduleData.js` |
| 路由 | `routes.js` | `routes.js` |
| 工具 | `camelCase.js` | `dateHelpers.js` |

---

## 数据库

完整的表结构、字段定义、ER 关系图和服务层对照，请参阅 [data_model.md](./docs/data_model.md)。

---

## Context 体系

| Context | 职责 |
|---|---|
| `ThemeContext` | 亮/暗主题切换、颜色 Token |
| `WallpaperContext` | 壁纸管理（每个 Tab 独立壁纸 + 毛玻璃强度） |
| `TabBarVisibilityContext` | 控制底部 Tab 栏隐藏/显示 |

---

## 共用 Hooks

| Hook | 职责 |
|---|---|
| `usePlanNavigation` | 规划实体间导航跳转逻辑 |
| `usePlanActions` | 创建/编辑/删除规划实体 |
| `usePlanFormState` | 规划表单状态（标题、颜色、频率等） |
| `useHabitActions` | 习惯打卡/取消打卡 |
| `useSubmitHandler` | 想法/日记提交逻辑 |
| `useMentionPicker` | @提及选择器 |
| `usePullDownPanel` | 下拉面板手势 |
| `usePileMenuAction` | 堆/册操作菜单 |

---

## 共用 UI 组件

### 基础 UI（`src/shared/components/ui/`）

| 组件 | 职责 |
|---|---|
| `GlassCard` | 毛玻璃卡片容器 |
| `Bounceable` | 按压缩放动画包装器 |
| `ProgressRing` | 圆环进度条 |
| `GlassAddButton` | 毛玻璃按钮 |
| `GlassSlider` | 毛玻璃滑条 |
| `CustomCalendarModal` | 日历选择器 |
| `PlatformDialogHost` | 非 iOS 系统弹窗 fallback 宿主 |
| `WheelPicker` | 滚轮选择器 |
| `SearchOverlay` | 全屏搜索覆盖层 |
| `CollapsibleTextEditor` | 可折叠富文本编辑器 |
| `AutocompleteInput` | 自动补全输入框 |
| `MarkdownToolbar` | Markdown 工具条 |

### 图表（`src/shared/components/charts/`）

| 组件 | 职责 |
|---|---|
| `TimeRiver` | 时间河流（灵魂色堆叠柱 + 纹理标记） |
| `EnergyArc` | 能力弧线（EMA + 弹性区间） |
| `EnergyHeatmap` | 能量热力图 |
| `CalendarHeatmap` | 年度打卡热力图 |
| `GraphView` | 知识图谱力导向图 |
| `DailyShape` | 一日之形图标 |

### 业务组件（`src/shared/components/shared/`）

| 组件 | 职责 |
|---|---|
| `DiaryItem` | 日记条目渲染 |
| `HabitItem` | 习惯/行动条目渲染 |
| `TaskItem` | 任务条目渲染 |
| `ColorLabelPicker` | 灵魂色选择器 |
| `ContextPicker` | 上下文（归属目标/项目）选择器 |

---

## 模块依赖图

```mermaid
graph TD
    subgraph "App Entry"
        APP[App.js]
    end

    subgraph "Navigation"
        NAV[AppNavigator.js]
    end

    subgraph "Features"
        HOME[Home]
        MUSEUM[Museum]
        SCHED[Schedule]
        THOUGHT[Thought]
        PROFILE[Profile]
    end

    subgraph "Engines"
        ENG_GRAPH[graph]
        ENG_TMPL[thought-template]
        ENG_BOARD[whiteboard]
    end

    subgraph "Shared Layer"
        DB[database/]
        CTX[context/]
        THEME[theme/]
        HOOKS[hooks/]
        UTILS[utils/]
        UI[components/ui/]
        CHARTS[components/charts/]
        SHARED_BIZ[components/shared/]
        SVC[services/]
    end

    APP --> NAV
    NAV --> HOME & MUSEUM & SCHED & THOUGHT & PROFILE
    HOME & MUSEUM & SCHED & THOUGHT & PROFILE --> ENG_GRAPH & ENG_TMPL & ENG_BOARD
    HOME & MUSEUM & SCHED & THOUGHT & PROFILE --> DB & CTX & THEME & HOOKS & UTILS & UI & CHARTS & SHARED_BIZ & SVC
    ENG_GRAPH & ENG_TMPL & ENG_BOARD --> DB & CTX & THEME & UTILS & UI
```

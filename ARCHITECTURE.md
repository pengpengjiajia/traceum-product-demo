# 🏗 项目架构文档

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
shared 层  ←  features 层  ←  navigation 层  ←  App.js
   ↑              ↑
   |              | (尽量避免)
   |           feature → feature 跨域引用
   |
   不能反向引用 features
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

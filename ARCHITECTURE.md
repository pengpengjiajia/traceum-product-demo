# 🏗 项目架构文档

## 技术栈
- **框架**: React Native + Expo
- **语言**: JavaScript
- **样式**: StyleSheet
- **导航**: React Navigation (Stack + Bottom Tab)

---

## 目录结构

```
APP/
├── App.js                          # 入口文件，定义所有导航路由
├── index.js                        # Expo 注册入口
├── babel.config.js                 # Babel 配置 (含路径别名)
├── scripts/                        # 一次性工具脚本
└── src/
    ├── features/                   # ====== 业务功能域 ======
    │   ├── Home/                   # 仓库首页 (Tab: "仓库")
    │   │   ├── screens/
    │   │   │   └── HomeScreen.js
    │   │   └── components/
    │   │       ├── WishlistView.js
    │   │       └── MuseumView.js
    │   │
    │   ├── Museum/                 # 实体博物馆
    │   │   └── screens/
    │   │       ├── MuseumScreen.js
    │   │       ├── MuseumDetailScreen.js
    │   │       ├── AddItemScreen.js
    │   │       └── StackDetailScreen.js
    │   │
    │   ├── Schedule/               # 日程规划 (Tab: "规划")
    │   │   ├── screens/
    │   │   │   └── ScheduleScreen.js
    │   │   ├── components/         # Schedule 专用组件
    │   │   ├── hooks/
    │   │   ├── utils/
    │   │   └── ScheduleView.js
    │   │
    │   ├── Thought/                # 想法/笔记 (Tab: "想法")
    │   │   ├── screens/
    │   │   │   ├── ThoughtsScreen.js
    │   │   │   ├── ThoughtDetailScreen.js
    │   │   │   └── BioDetailScreen.js
    │   │   └── components/
    │   │
    │   └── Profile/                # 个人中心 (Tab: "我的")
    │       └── screens/
    │           ├── ProfileScreen.js
    │           ├── StatisticsScreen.js
    │           ├── DataManagementScreen.js
    │           └── DatabaseScreen.js
    │
    └── shared/                     # ====== 全局共享层 ======
        ├── database/               # 数据库 (SQLite)
        ├── context/                # React Context (主题)
        ├── theme/                  # 颜色常量/设计令牌
        ├── utils/                  # 工具函数
        └── components/
            ├── charts/             # 图表类 (CalendarHeatmap 等)
            ├── ui/                 # 基础 UI (Modal, Input 等)
            └── shared/             # 通用业务 (ContextPicker 等)
```

---

## 路径别名

项目通过 `babel-plugin-module-resolver` 配置了两个路径别名：

| 别名 | 实际路径 | 用途 |
|---|---|---|
| `@shared/` | `./src/shared/` | 引用共享层代码 |
| `@features/` | `./src/features/` | 跨域引用其他 feature |

### Import 规则

```javascript
// ✅ 正确：使用别名引用共享层
import { useTheme } from '@shared/context/ThemeContext';
import { insertPlan } from '@shared/database/database';
import CalendarHeatmap from '@shared/components/charts/CalendarHeatmap';

// ✅ 正确：同域内用相对路径
import ActionDetailModal from '../components/ActionDetailModal';
import { useScheduleData } from '../hooks/useScheduleData';

// ✅ 正确：跨域引用用 @features/
import ActionDetailModal from '@features/Schedule/components/ActionDetailModal';

// ❌ 禁止：相对路径跨越 features 边界
import Xxx from '../../../shared/database/database';
import Xxx from '../../Schedule/components/Xxx';
```

---

## 新功能开发指南

### 添加新的 Feature 模块

1. 在 `src/features/` 下创建文件夹：
```
src/features/NewFeature/
├── screens/
│   └── NewFeatureScreen.js
├── components/
│   └── SomeWidget.js
├── hooks/
│   └── useNewFeature.js
└── utils.js
```

2. 在 `App.js` 中注册路由：
```javascript
import NewFeatureScreen from '@features/NewFeature/screens/NewFeatureScreen';
```

### 添加新的共享组件

如果组件被 **多个 Feature** 使用，放入 `src/shared/components/`：
- 纯 UI 组件 → `shared/components/ui/`
- 图表组件 → `shared/components/charts/`
- 含业务逻辑的通用组件 → `shared/components/shared/`

### 文件命名规范

| 类型 | 命名规则 | 示例 |
|---|---|---|
| Screen | `XxxScreen.js` | `HomeScreen.js` |
| 组件 | `PascalCase.js` | `ActionDetailModal.js` |
| Hook | `useXxx.js` | `useScheduleData.js` |
| 工具 | `camelCase.js` | `dateHelpers.js` |

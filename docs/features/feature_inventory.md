# 减熵 App — 功能清单 v1.0

> **本文档是功能守护基准**。修改任何代码前，必须确认不会影响未列入修改范围的功能。

---

## 🏠 仓库模块 (Home / Museum)

### 关键文件
| 文件 | 职责 | 修改风险 |
|------|------|---------|
| `Home/screens/HomeScreen.js` | 仓库首页：分类列表 + 库存/心愿单切换 + 搜索 + 最近实体面板 | 🔴 高 |
| `Home/components/MuseumView.js` | 库存视图 | 🟡 中 |
| `Home/components/WishlistView.js` | 心愿单视图 | 🟡 中 |
| `Home/components/CategoryComponents.js` | 分类卡片渲染 | 🟡 中 |
| `Museum/screens/AddItemScreen.js` | 实体创建/编辑全部信息 | 🔴 高 |
| `Museum/screens/MuseumDetailScreen.js` | 分类详情 | 🟡 中 |
| `Museum/screens/StackDetailScreen.js` | 堆叠详情 + 迭代链 | 🟡 中 |

### 已完成功能
- [x] 实体入库/编辑（名称、分类、图片、价格）
- [x] 分类管理（多级分类 + 子列 + 拖拽排序）
- [x] 库存/心愿单双视图切换
- [x] 堆叠视图（同类实体堆叠展示）
- [x] 模块搜索（SearchOverlay）
- [x] 生命周期管理（使用中 → 蒙尘 → 告别）
- [x] 告别流程（反思 + 照片 + 状态标记）
- [x] 实体迭代（告别时关联继任实体）
- [x] 实体↔想法 @引用关联
- [x] 实体↔行动关联
- [x] 实体小记（叙事性 + @引用 + 图片）
- [x] 自定义属性（key-value 字段）
- [x] 最近实体面板（下拉呼出，两步交互）

### 数据表
`items` / `categories` / `item_logs` / `links` / `habit_items`

---

## 📋 规划模块 (Schedule)

### 关键文件
| 文件 | 职责 | 修改风险 |
|------|------|---------|
| `Schedule/screens/ScheduleScreen.js` | 规划入口 + 行动覆盖层 + 模态管理 | 🔴 高 |
| `Schedule/ScheduleView.js` | 视图分发：DaseinView / 日/周/月 子视图 | 🔴 高 |
| `Schedule/components/DaseinView.js` | 统一规划视图（日期头 + 行动 + 目标树 + 甘特图 + 日记） | 🔴 高 |
| `Schedule/components/ActionCalendarView.js` | 日视图 24h 时间轴 | 🟡 中 |
| `Schedule/components/ActionWeekView.js` | 周视图 3天列并排 | 🟡 中 |
| `Schedule/components/ActionMonthView.js` | 月视图月历网格 | 🟡 中 |
| `Schedule/components/WeekStrip.js` | 迷你周历条 | 🟢 低 |
| `Schedule/components/VisionDetailModal.js` | 目标详情 | 🟡 中 |
| `Schedule/components/ActionDetailModal.js` | 行动详情（打卡/根/告别/频率/关联实体） | 🔴 高 |
| `Schedule/components/ProjectDetailModal.js` | 项目详情 | 🟡 中 |
| `Schedule/components/FocusTimer.js` | 专注计时器 | 🟡 中 |
| `Schedule/components/ProjectGanttChart.js` | 甘特图 | 🟢 低 |
| `Schedule/hooks/useScheduleData.js` | 数据加载 + 打卡逻辑 | 🔴 高 |

### 已完成功能
- [x] 行动创建/编辑（标题、频率、时间、颜色）
- [x] 打卡系统（每日/自定义频率 + 连续天数 + 量化单位）
- [x] 行动的根（来处：想法/实体/文字/照片）
- [x] 行动告别（有尊严地放弃 + 反思）
- [x] 行动↔实体关联（独立计量单位）
- [x] 专注计时器（正计时/倒计时 + 全屏沉浸 + 完成后自动打卡）
- [x] 项目管理（下辖行动 + 一次性任务清单 + 进度）
- [x] 目标管理（长期目标 + 阶段叙事 + 项目组织）
- [x] 日视图（24h 时间轴 + 事件拖动 + Apple 日历叠加 + 缩放）
- [x] 周视图（3天列并排 + 事件拖动 + 重叠事件并排）
- [x] 月视图（月历网格 + 事件指示点）
- [x] DaseinView 日期选择显示对应行动（从 plans 直接过滤）
- [x] 打卡圈独立触摸（兄弟级 TouchableOpacity）
- [x] 日记系统
- [x] 甘特图

### 数据表
`plans` / `stages` / `habit_logs` / `plan_logs` / `habit_items` / `tasks` / `focus_sessions`

---

## 💡 想法模块 (Thought)

### 关键文件
| 文件 | 职责 | 修改风险 |
|------|------|---------|
| `Thought/screens/ThoughtsScreen.js` | 想法主页（流 + 堆叠 + @引用 + 批量操作） | 🔴 高 |
| `Thought/screens/ThoughtDetailScreen.js` | 想法详情 + 迭代 + 种植 | 🟡 中 |
| `Thought/screens/BioDetailScreen.js` | 富文本编辑 + @引用 + 种植入口 | 🟡 中 |
| `Thought/components/ThoughtCard.js` | 想法/日记/堆卡片渲染 | 🟡 中 |

### 已完成功能
- [x] 想法记录（文字 + 图片）
- [x] 堆叠管理（Pile，parent_id 层级）
- [x] 想法迭代（thought_logs 演进历史）
- [x] 想法种植（→ 行动/项目/目标）
- [x] @引用系统（在想法中 @实体/行动/目标）
- [x] 反向链接查看
- [x] 模块搜索
- [x] 置顶 + 批量操作 + 左滑删除
- [x] 想法堆/册 ↔ 个人项目/长期目标 关联（••• 菜单 → 关联项目/目标，标题旁显示关联药丸，长按取消）
- [x] 自定义颜色标签（可增删，数据库持久化，多入口同步）

### 数据表
`thoughts` / `thought_logs` / `links` / `nodes` / `color_labels`

---

## 👤 个人中心 (Profile)

### 关键文件
| 文件 | 职责 | 修改风险 |
|------|------|---------|
| `Profile/screens/ProfileScreen.js` | 灵魂色选择 + 入口 | 🟢 低 |
| `Profile/screens/StatisticsScreen.js` | 统计展示 + 趋势图 | 🟢 低 |
| `Profile/screens/DataManagementScreen.js` | 备份/恢复/重置 | 🟡 中 |

### 已完成功能
- [x] 数据统计（实体/想法/行动数量 + 月度趋势 + 消费分析）
- [x] 数据备份/恢复/重置
- [x] 灵魂六色主题

---

## 🔗 共享层 (shared)

### 关键文件
| 文件 | 职责 | ⚠️ 修改影响范围 |
|------|------|----------------|
| `database/core.js` | 数据库初始化 + 迁移 | **全局** |
| `database/plans.js` | 规划 CRUD + 打卡 | Schedule + Home |
| `database/items.js` | 实体 CRUD | Home + Museum |
| `database/thoughts.js` | 想法 CRUD | Thought |
| `database/graph.js` | 图谱/关联/反向链接 | 全局 |
| `theme/designTokens.js` | 设计令牌 | 全局 UI |
| `theme/constants.js` | 灵魂色 + 主题常量 | 全局 UI |
| `context/ThemeContext.js` | 主题 Context | 全局 |
| `components/ui/SearchOverlay.js` | 全局搜索 | Home + Schedule + Thought |
| `services/appleSync.js` | Apple 日历同步 | Schedule |

---

## 字体策略（方案B）

- **系统默认**：所有正文、按钮、时间标签
- **NotoSerifSC_700Bold**：页面大标题、分类名、堆叠标题（命名即觉知）
- **❌ 禁止 NotoSansSC**

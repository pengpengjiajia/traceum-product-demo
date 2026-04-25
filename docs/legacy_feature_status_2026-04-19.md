# 减熵 App 旧功能残留现状报告

> 复核时间：2026-04-19  
> 复核范围：`src/` + `docs/` + `.agents/skills/`  
> 目的：在本轮 legacy 清理后，重新判断“当前软件是否还残留可触发的旧功能”

---

## 1. 结论先看

本轮清理完成后，仓库状态已经和旧审计快照不同。

当前结论要分三层看：

| 层级 | 结论 |
|------|------|
| **用户可触达旧功能** | **本轮已清掉最主要残留**：`diaries / diary_mentions` 旧日记表链不再参与运行时主链路，`SedimentedItems` 页面壳也已移除 |
| **兼容层残留** | **仍有，但范围受控**：migration、backup import、`legacy_goal` 旧白板跳转、`booklet` 统计归一 |
| **文档/命名残留** | **仍有少量**：旧审计文档保留历史发现；部分代码变量仍用 `diaries` 命名，但语义已经是“日记分类 thought” |

所以，当前不能说“整个仓库已经零 legacy 痕迹”，但可以明确说：

1. **高风险的活跃双轨旧功能已经被拔掉。**
2. **现在剩下的主要是兼容层，而不是用户还能继续走进去的旧产品路径。**

---

## 2. 本轮已经清掉的旧功能

### 2.1 旧日记表运行链路

下列运行态旧表依赖已经退出主链路：

- `src/shared/database/thoughts/thoughtDiary.js`
  - 现在基于 `thoughts + categories(cat_thought_diary) + links` 取日记
- `src/shared/database/items/itemLogs.js`
  - 实体被提及记录改为从 `links` 读取，不再读 `diary_mentions`
- `src/shared/database/graphNodes.js`
  - 不再把旧 `diaries` 表拼成独立节点
- `src/shared/database/recycleBin.js`
- `src/shared/database/categories.js`
- `src/shared/database/maintenance/runRecycleCleanup.js`
  - 都不再清理 `diary_mentions`

### 2.2 旧备份输出面

- `src/shared/database/backupSchema.js`
- `src/shared/database/backup.types.ts`

新备份不再把 `diaries / diary_mentions` 当成正式持久化表输出。

### 2.3 `SedimentedItems` 死页面壳

下列残留已清掉：

- 删除 `src/features/Profile/screens/SedimentedItemsScreen.js`
- 从 `src/features/Profile/routes.js` 移除 `SedimentedItems` route
- 从 `src/shared/database/items/itemLifecycle.js` 移除
  - `getSedimentedItems`
  - `restoreSedimentedItem`

这说明它已经不是“无入口但还挂着的僵尸壳”。

---

## 3. 现在还保留的 legacy 残留，分别是什么

### 3.1 迁移兼容层：保留是合理的

以下残留仍在，但都属于**历史数据升级**，不是活跃功能：

#### A. 旧日记表 migration

文件：

- `src/shared/database/migrations/runCoreMigrations.js`

现状：

- 仍读取 `diaries`
- 迁移后写入新模型
- 最后清空旧表

判断：

- 这是**一次性升级逻辑**
- 不是当前用户路径

#### B. `booklet / 册` 旧类型归一

文件：

- `src/shared/database/migrations/runCoreMigrations.js`
- `src/shared/database/thoughts/thoughtStats.js`

现状：

- migration 仍把 `type='booklet'` 归一到 `pile`
- 统计层仍把旧 `booklet` 视为 `pile`

判断：

- 这是**低风险兼容层**
- 不代表软件里还存在“升级为册”的可用功能

#### C. `__all__` 顶层父级 / `__diary_pile__` 旧日记堆

文件：

- `src/shared/database/migrations/runCoreMigrations.js`

现状：

- 只在 migration 中做老数据搬迁

判断：

- 已退出运行时产品模型

### 3.2 兼容跳转层：仍在线，但不是新功能入口

#### `legacy_goal`

文件：

- `src/features/Thought/screens/WhiteboardScreen.js`
- `src/features/Thought/hooks/useWhiteboardData.ts`
- `src/features/Thought/hooks/useWhiteboardLifecycle.ts`
- `src/features/Thought/hooks/useBoardType.ts`
- `src/features/Thought/components/whiteboard/WhiteboardHeader.js`
- `src/features/Thought/components/whiteboard/WhiteboardCanvas.js`
- `src/shared/database/index.js`

现状：

- 旧目标白板仍通过 `legacy_goal` 做兼容判定和跳转
- 代码注释已经明确：它只是“旧目标白板的迁移占位”

判断：

- 这仍是**受控兼容层**
- 不是新的活跃产品类型

### 3.3 旧命名残留：是命名，不是旧表功能

当前仍能看到一些 `diaries` 命名，例如：

- `src/features/Thought/hooks/useThoughtsScreenData.js`
- `src/features/Schedule/screens/ScheduleScreen.js`
- `src/shared/hooks/usePlanNavigation.ts`
- `src/shared/database/thoughts/thoughtDiary.js`

但现在这些 `diaries` 数据来源已经不是旧表，而是：

- `thoughts`
- `categories.id='cat_thought_diary'`
- `links`

判断：

- 这是**语义命名残留**
- 不是“旧日记表仍在线”

---

## 4. 当前已经不存在的旧功能

按这次复核结果，下面这些内容已经不能再算作“软件仍残留的活跃旧功能”：

| 旧项 | 当前判断 |
|------|----------|
| `diaries / diary_mentions` 旧表双轨运行 | **已退出运行时主链路** |
| `SedimentedItems` 页面壳 | **已删除** |
| `getSedimentedItems / restoreSedimentedItem` 死查询 | **已删除** |
| “升级为册 / booklet” 用户入口 | **不存在，仅余兼容归一** |
| `__all__` 作为真实数据父级 | **不存在，仅 migration 修复** |
| `__diary_pile__` 作为活跃日记容器 | **不存在，仅 migration 升级** |

---

## 5. 仍需你正确理解的一点

如果你的标准是：

> “仓库里连任何 legacy token 都不能出现”

那当前答案仍然是：**还没有做到。**

因为下面这些还在：

- migration 中的旧模型升级代码
- backup import 中对旧 payload 的兼容折叠
- `legacy_goal` 兼容跳转
- 旧审计文档本身

但如果你的标准是：

> “软件是否还存在用户能继续走到的旧功能、旧页面、旧日记表双轨”

那当前答案是：

**这轮已经把最重要的一批清掉了。**

---

## 6. 当前剩余风险级别

| 类别 | 风险 | 说明 |
|------|------|------|
| 活跃旧产品路径 | 低 | 本轮核心旧链路已退出 |
| 历史数据库兼容 | 低 | migration / import 仍保留是合理的 |
| 命名误导 | 中 | `diaries` 等变量名还会让人误以为是旧表 |
| 文档过时误导 | 中 | 旧审计快照如果单独看，会高估当前残留量 |

---

## 7. 如果要进一步做到“视觉和认知上也几乎零 legacy”

建议按下面顺序继续：

1. **命名收口**
   - 把部分 `diaries` 语义变量逐步改成更明确的 `diaryThoughts` / `journalThoughts`
2. **兼容层生命周期策略**
   - 给 `legacy_goal`、legacy backup import、legacy migrations 写清“何时允许删除”
3. **文档分层**
   - 保留旧审计快照
   - 以后统一以本报告这种“当前现状报告”作为判断依据

---

## 8. 最终判断

截至 2026-04-19 这轮清理完成后：

- **软件不再存在高风险的旧日记表双轨运行残留**
- **软件不再存在 `SedimentedItems` 这种无入口僵尸页壳**
- **软件仍保留少量必要兼容层，但这些不再是活跃旧功能**

因此，更准确的话应该是：

> 代码库还不是“零 legacy token”，  
> 但已经基本脱离“旧功能仍在真实运行”的危险阶段。


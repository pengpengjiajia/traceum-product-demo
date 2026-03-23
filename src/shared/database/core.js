import * as SQLite from "expo-sqlite";

// --- 系统架构层级映射 (System Architecture Mapping) ---
// Level 1: 此生愿景 (Vision/Goal)  -> plans table { type: 'goal' }
// Level 2: 阶段规划 (Stage/Phase)  -> stages table
// Level 3: 个人项目 (Project)      -> plans table { type: 'project', parent_id: goal_id }
// Level 4: 具体行动 (Action)
//    - 日常行动 (Habit)            -> plans table { type: 'habit', parent_id: project_id }
//    - 关键行动 (Milestone)        -> goal_milestones table { plan_id: project_id }
// -----------------------------------------------------

export const db = SQLite.openDatabaseSync("item_tracker.db");

export const initDatabase = async () => {
  try {
    await db.execAsync(`
            PRAGMA journal_mode = WAL;
            CREATE TABLE IF NOT EXISTS categories (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT NOT NULL,
                parent_id TEXT,
                subtitle TEXT,
                type TEXT DEFAULT 'single',
                content TEXT,
                images TEXT,
                date TEXT,
                created_at INTEGER
            );
            CREATE TABLE IF NOT EXISTS items (
                id TEXT PRIMARY KEY NOT NULL,
                category_id TEXT,
                parent_id TEXT,
                title TEXT,
                subtitle TEXT,
                image TEXT,
                date TEXT,
                price TEXT,
                status TEXT,
                is_stack INTEGER DEFAULT 0,
                biography TEXT,
                created_at INTEGER,
                dusty_date TEXT,
                display_order INTEGER DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS diaries (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT,
                content TEXT,
                date TEXT,
                images TEXT,
                created_at INTEGER
            );
            CREATE TABLE IF NOT EXISTS diary_mentions (
                diary_id TEXT,
                item_id TEXT,
                PRIMARY KEY (diary_id, item_id)
            );
            CREATE TABLE IF NOT EXISTS thoughts (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT,
                content TEXT,
                status TEXT,
                created_at INTEGER,
                updated_at INTEGER,
                color TEXT,
                date TEXT,     -- NEW: For timeline support
                images TEXT,   -- NEW: To support media
                type TEXT DEFAULT 'thought', -- 'thought' or 'pile'
                parent_id TEXT, -- To link thoughts to a pile
                is_pinned INTEGER DEFAULT 0 -- For pinning to top
            );
            CREATE TABLE IF NOT EXISTS thought_logs (
                id TEXT PRIMARY KEY NOT NULL,
                thought_id TEXT,
                content TEXT,
                date TEXT,
                images TEXT,
                created_at INTEGER
            );
            
            -- Neural Link System Tables
            CREATE TABLE IF NOT EXISTS nodes (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT UNIQUE NOT NULL, -- Node title is unique (e.g. "装修")
                type TEXT DEFAULT 'concept', -- 'concept', 'item_ref'
                meta TEXT, -- JSON for extra attributes (color, icon, tags)
                created_at INTEGER,
                updated_at INTEGER
            );
            
            CREATE TABLE IF NOT EXISTS links (
                id TEXT PRIMARY KEY NOT NULL,
                source_id TEXT,    -- DiaryID, ItemID, or NodeID
                source_type TEXT,  -- 'diary', 'item', 'node'
                target_id TEXT,    -- NodeID, ItemID
                target_type TEXT,  -- 'node', 'item'
                created_at INTEGER,
                UNIQUE(source_id, target_id) -- Prevent duplicate links
            );

            CREATE TABLE IF NOT EXISTS plans (
                id TEXT PRIMARY KEY NOT NULL,
                type TEXT NOT NULL, -- 'project', 'habit', 'goal'
                title TEXT NOT NULL,
                content TEXT,
                status TEXT DEFAULT 'todo', -- 'todo', 'in_progress', 'done'
                start_date TEXT,
                end_date TEXT,
                created_at INTEGER,
                updated_at INTEGER
            );
            
            CREATE TABLE IF NOT EXISTS habit_logs (
                id TEXT PRIMARY KEY NOT NULL,
                plan_id TEXT NOT NULL,
                date TEXT NOT NULL,
                created_at INTEGER,
                UNIQUE(plan_id, date)
            );

            CREATE TABLE IF NOT EXISTS goal_milestones (
                id TEXT PRIMARY KEY NOT NULL,
                plan_id TEXT NOT NULL,
                title TEXT NOT NULL,
                is_completed INTEGER DEFAULT 0,
                target_date TEXT,
                start_date TEXT,
                end_date TEXT,
                type TEXT DEFAULT 'milestone',
                root_vision_id TEXT,
                created_at INTEGER
            );

            DROP TABLE IF EXISTS milestone_habits;
            DROP TABLE IF EXISTS tasks;
            CREATE TABLE IF NOT EXISTS item_logs (
                id TEXT PRIMARY KEY NOT NULL,
                item_id TEXT NOT NULL,
                action_type TEXT, -- 'use', 'maintain', 'purchase'
                related_id TEXT, -- task_id or plan_id
                content TEXT,
                date TEXT,
                created_at INTEGER
            );
            -- 任务表：项目下的具体可执行任务
            CREATE TABLE IF NOT EXISTS plan_logs (
                id TEXT PRIMARY KEY NOT NULL,
                plan_id TEXT NOT NULL,
                content TEXT,
                date TEXT,
                images TEXT,
                created_at INTEGER
            );
            
            -- 阶段表：长期愿景下的阶段划分
            CREATE TABLE IF NOT EXISTS stages (
                id TEXT PRIMARY KEY NOT NULL,
                plan_id TEXT NOT NULL, -- 关联到 plans (goal)
                title TEXT NOT NULL,
                description TEXT,
                status TEXT DEFAULT 'future', -- active, completed, future
                sort_order INTEGER DEFAULT 0,
                start_date TEXT,
                end_date TEXT,
                created_at INTEGER
            );
            
            -- 习惯-实体关联表：每个习惯可以关联多个实体
            CREATE TABLE IF NOT EXISTS habit_items (
                id TEXT PRIMARY KEY NOT NULL,
                habit_id TEXT NOT NULL,   -- 习惯ID (plans.id where type='habit')
                item_id TEXT NOT NULL,    -- 实体ID (items.id)
                created_at INTEGER,
                UNIQUE(habit_id, item_id) -- 防止重复关联
            );

            -- 计划-资源关联表 (New: Project/Goal -> Resource)
            CREATE TABLE IF NOT EXISTS plan_resources (
                id TEXT PRIMARY KEY NOT NULL,
                plan_id TEXT NOT NULL,    -- ProjectID or GoalID
                resource_id TEXT NOT NULL,-- ItemID (Resource)
                created_at INTEGER,
                UNIQUE(plan_id, resource_id)
            );

            -- 自定义字段模板表 (Custom Field Templates)
            CREATE TABLE IF NOT EXISTS field_templates (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT NOT NULL,
                preset_tags TEXT,
                created_at INTEGER
            );

            -- 详情模板表 (Detail Templates - 预设信息字段 + 自定义区块)
            CREATE TABLE IF NOT EXISTS detail_templates (
                id TEXT PRIMARY KEY NOT NULL,
                name TEXT NOT NULL,
                info_fields TEXT,
                custom_blocks TEXT,
                created_at INTEGER
            );
        `);

    // Migrations Helper
    const addColumnIfNotExists = async (table, column, definition) => {
      try {
        const result = await db.getAllAsync(`PRAGMA table_info(${table})`);
        const exists = result.some((col) => col.name === column);
        if (!exists) {
          await db.execAsync(
            `ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`,
          );
        }
      } catch (e) {
        // 列可能已存在，忽略即可
      }
    };

    await addColumnIfNotExists("thoughts", "date", "TEXT");
    await addColumnIfNotExists("thoughts", "images", "TEXT");
    await addColumnIfNotExists("thoughts", "type", 'TEXT DEFAULT "thought"');
    await addColumnIfNotExists("thoughts", "parent_id", "TEXT");
    await addColumnIfNotExists("thoughts", "is_pinned", "INTEGER DEFAULT 0");
    await addColumnIfNotExists("thoughts", "sort_order", "INTEGER");       // 册内排序位置
    await addColumnIfNotExists("thoughts", "chapter_id", "TEXT");          // 所属章节ID
    await addColumnIfNotExists("thoughts", "board_x", "REAL");            // 白板卡片 X 坐标
    await addColumnIfNotExists("thoughts", "board_y", "REAL");            // 白板卡片 Y 坐标
    await addColumnIfNotExists("thoughts", "board_group_id", "TEXT");     // 所属白板分组

    // 白板分组表
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS board_groups (
        id TEXT PRIMARY KEY NOT NULL,
        board_id TEXT NOT NULL,
        title TEXT DEFAULT '',
        x REAL DEFAULT 0,
        y REAL DEFAULT 0,
        width REAL DEFAULT 300,
        height REAL DEFAULT 200,
        created_at INTEGER
      );
    `);

    // 连线标注
    await addColumnIfNotExists("links", "label", "TEXT");

    // 白板便签表
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS board_notes (
        id TEXT PRIMARY KEY NOT NULL,
        board_id TEXT NOT NULL,
        text TEXT DEFAULT '',
        x REAL DEFAULT 0,
        y REAL DEFAULT 0,
        color TEXT DEFAULT 'yellow',
        created_at INTEGER
      );
    `);
    // MIGRATION: Auto-migrate Diaries to Thoughts on Init if Diaries exist
    try {
      const diaryCount = await db.getFirstAsync(
        "SELECT COUNT(*) as count FROM diaries",
      );
      if (diaryCount && diaryCount.count > 0) {

        const allDiaries = await db.getAllAsync("SELECT * FROM diaries");
        for (const d of allDiaries) {
          // Check if thought with same ID exists
          const existing = await db.getFirstAsync(
            "SELECT id FROM thoughts WHERE id = ?",
            d.id,
          );
          if (!existing) {
            await db.runAsync(
              "INSERT INTO thoughts (id, title, content, date, images, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
              d.id,
              d.title,
              d.content,
              d.date,
              d.images,
              d.created_at,
              d.created_at,
            );
          }
        }

        // Migrate Links
        await db.runAsync(
          'UPDATE links SET source_type = "thought", source_id = id WHERE source_type = "diary"',
        ); // source_id logic is redundant but safe
        await db.runAsync(
          'UPDATE links SET target_type = "thought" WHERE target_type = "diary"',
        );

        // Clear Diaries Table to prevent duplicates/confusion (optional, but requested "simplify")
        await db.runAsync("DELETE FROM diaries");
      }
    } catch (e) {
      console.warn("Migration check failed:", e);
    }
    // Phase 22: Resource System Migration
    await addColumnIfNotExists("items", "type", 'TEXT DEFAULT "physical"'); // 'physical', 'book', 'course', 'location'
    await addColumnIfNotExists("items", "author", "TEXT"); // For books/courses
    await addColumnIfNotExists("items", "link", "TEXT"); // For digital resources

    await addColumnIfNotExists("items", "dusty_date", "TEXT");
    await addColumnIfNotExists("item_logs", "title", "TEXT");
    await addColumnIfNotExists("categories", "parent_id", "TEXT");
    await addColumnIfNotExists("categories", "subtitle", "TEXT");
    await addColumnIfNotExists("categories", "type", 'TEXT DEFAULT "single"');
    await addColumnIfNotExists("items", "display_order", "INTEGER DEFAULT 0");
    await addColumnIfNotExists("items", "purchase_reason", "TEXT");
    await addColumnIfNotExists("items", "expected_value", "TEXT");
    await addColumnIfNotExists("items", "purchase_tags", "TEXT");
    await addColumnIfNotExists("items", "expected_tags", "TEXT");
    await addColumnIfNotExists("diaries", "title", "TEXT"); // Add title field to diaries
    await addColumnIfNotExists("stages", "images", "TEXT"); // Support images for stages

    await addColumnIfNotExists("items", "expected_tags", "TEXT");
    // await addColumnIfNotExists('diaries', 'title', 'TEXT'); // Duplicate removed
    await addColumnIfNotExists("plans", "parent_id", "TEXT");
    await addColumnIfNotExists("plans", "target_value", "INTEGER DEFAULT 0");
    await addColumnIfNotExists("items", "cooling_off_date", "TEXT");
    await addColumnIfNotExists("items", "custom_fields", "TEXT"); // 自定义字段 JSON 数组
    await addColumnIfNotExists("items", "basic_properties", "TEXT"); // 基础属性 (如品牌/价格) JSON 数组
    await addColumnIfNotExists("items", "subtitle", "TEXT"); // New Subtitle field

    // 种子数据：默认字段模板 (购买动机)
    try {
      const templateCount = await db.getFirstAsync(
        "SELECT COUNT(*) as count FROM field_templates",
      );
      if (templateCount && templateCount.count === 0) {
        const defaultTags = JSON.stringify([
          "#日常使用",
          "#提升效率",
          "#增加幸福感",
          "#收藏纪念",
          "#冲动消费",
          "#礼物馈赠",
          "#替换旧物",
        ]);
        await db.runAsync(
          "INSERT INTO field_templates (id, title, preset_tags, created_at) VALUES (?, ?, ?, ?)",
          "tpl_default_purchase",
          "购买动机",
          defaultTags,
          Date.now(),
        );
      }
    } catch (e) {
      console.warn("Default template seed check:", e);
    }

    // 种子数据：详情模板 (Detail Templates)
    try {
      const dtCount = await db.getFirstAsync(
        "SELECT COUNT(*) as count FROM detail_templates",
      );
      if (dtCount && dtCount.count === 0) {
        const now = Date.now();
        const templates = [
          {
            id: "dt_electronics",
            name: "电子产品",
            info_fields: [
              { label: "品牌" },
              { label: "型号" },
              { label: "序列号" },
              { label: "保修期至" },
            ],
            custom_blocks: [
              {
                title: "购买动机",
                presetTags: [
                  "#日常使用",
                  "#提升效率",
                  "#增加幸福感",
                  "#冲动消费",
                  "#替换旧物",
                ],
              },
            ],
          },
          {
            id: "dt_fashion",
            name: "服饰",
            info_fields: [
              { label: "品牌" },
              { label: "尺码" },
              { label: "颜色" },
              { label: "材质" },
            ],
            custom_blocks: [
              {
                title: "购买动机",
                presetTags: [
                  "#日常使用",
                  "#收藏纪念",
                  "#礼物馈赠",
                  "#冲动消费",
                ],
              },
              {
                title: "搭配场景",
                presetTags: [
                  "#日常通勤",
                  "#正式场合",
                  "#休闲出行",
                  "#运动健身",
                ],
              },
            ],
          },
          {
            id: "dt_book",
            name: "书籍",
            info_fields: [
              { label: "作者" },
              { label: "出版社" },
              { label: "ISBN" },
            ],
            custom_blocks: [
              {
                title: "阅读动机",
                presetTags: [
                  "#兴趣爱好",
                  "#职业发展",
                  "#朋友推荐",
                  "#畅销榜单",
                  "#经典必读",
                ],
              },
              {
                title: "核心收获",
                presetTags: ["#认知升级", "#方法论", "#灵感启发", "#实用技能"],
              },
            ],
          },
        ];
        for (const t of templates) {
          await db.runAsync(
            "INSERT INTO detail_templates (id, name, info_fields, custom_blocks, created_at) VALUES (?, ?, ?, ?, ?)",
            t.id,
            t.name,
            JSON.stringify(t.info_fields),
            JSON.stringify(t.custom_blocks),
            now,
          );
        }
      }
    } catch (e) {
      console.warn("Detail template seed check:", e);
    }

    // 迁移：删除“日常用品”模板，重命名“奢侈服饰”为“服饰”
    try {
      await db.runAsync("DELETE FROM detail_templates WHERE id = 'dt_daily'");
      await db.runAsync(
        "UPDATE detail_templates SET name = '服饰' WHERE id = 'dt_fashion' AND name = '奢侈服饰'"
      );
    } catch (e) {
      // 忽略
    }

    // Heatmap Soul Palette Migration
    await addColumnIfNotExists("plans", "color_type", 'TEXT DEFAULT "pure"'); // 'pure' | 'muddy'
    await addColumnIfNotExists("plans", "custom_color", "TEXT");

    // Plan Logs Evolution Migration
    await addColumnIfNotExists("plans", "stage_id", "TEXT"); // Project Belongs to Stage

    await addColumnIfNotExists(
      "plan_logs",
      "log_type",
      'TEXT DEFAULT "manual"',
    ); // 'manual' | 'system'

    // Milestone Time-Based Upgrade
    await addColumnIfNotExists("goal_milestones", "target_date", "TEXT");
    await addColumnIfNotExists("goal_milestones", "start_date", "TEXT");
    await addColumnIfNotExists("goal_milestones", "end_date", "TEXT");

    // Vision Evolution System Migration
    await addColumnIfNotExists("plans", "phase", 'TEXT DEFAULT "haze"'); // 'haze', 'crystal', 'star'
    await addColumnIfNotExists(
      "goal_milestones",
      "type",
      'TEXT DEFAULT "milestone"',
    ); // 'milestone' | 'beacon'

    // Unified Gravity System (Vision Context Injection)
    await addColumnIfNotExists("goal_milestones", "root_vision_id", "TEXT");

    // Stages Table Migration (添加缺失的列)
    await addColumnIfNotExists("stages", "start_date", "TEXT");
    await addColumnIfNotExists("stages", "end_date", "TEXT");

    // 自定义打卡数值系统 (Custom Check-in Values)
    await addColumnIfNotExists("habit_logs", "value", "TEXT"); // 用户输入的数值
    await addColumnIfNotExists("habit_logs", "unit", "TEXT"); // 单位
    await addColumnIfNotExists("habit_logs", "mood", "INTEGER"); // 情绪等级 1-4 (😣😐😊🔥)
    await addColumnIfNotExists("plans", "unit_template", "TEXT"); // 习惯的单位模板

    // 灵活任务频率 (Flexible Habit Scheduling)
    await addColumnIfNotExists(
      "plans",
      "frequency_type",
      'TEXT DEFAULT "daily"',
    ); // 'daily', 'weekly', 'interval'
    await addColumnIfNotExists("plans", "frequency_value", "TEXT"); // 周几的索引(如 "1,3,5") 或 间隔天数(如 "2")

    // 行动日历视图：时间字段 (Action Calendar Time Fields)
    await addColumnIfNotExists("plans", "start_time", "TEXT"); // 格式 HH:mm, 如 "14:30"
    await addColumnIfNotExists("plans", "end_time", "TEXT"); // 格式 HH:mm, 如 "15:30"

    // Task Exploration Removed
    await addColumnIfNotExists("plans", "images", "TEXT"); // Ensure Plans have images (Thought Template)

    // Category Thoughtification
    await addColumnIfNotExists("categories", "content", "TEXT");
    await addColumnIfNotExists("categories", "images", "TEXT");
    await addColumnIfNotExists("categories", "date", "TEXT");
    await addColumnIfNotExists("categories", "display_order", "INTEGER DEFAULT 0");

    // 想法迭代系统 (Thought Iteration System)
    await addColumnIfNotExists("thought_logs", "title", "TEXT"); // 迭代时归档的标题

    // 实体行动小记系统 (Entity Action Notes)
    await addColumnIfNotExists("habit_items", "unit", "TEXT"); // 行动↔实体关联的自定义单位
    await addColumnIfNotExists("item_logs", "value", "TEXT"); // 量化数值
    await addColumnIfNotExists("item_logs", "unit", "TEXT"); // 单位
    await addColumnIfNotExists("item_logs", "images", "TEXT"); // 照片 JSON
    await addColumnIfNotExists("item_logs", "habit_id", "TEXT"); // 来源行动ID

    // 实体修改时间追踪
    await addColumnIfNotExists("items", "updated_at", "INTEGER"); // 最后修改时间

    // 分类白板关联 + 实体白板坐标
    await addColumnIfNotExists("categories", "board_id", "TEXT");  // 分类关联的白板ID
    await addColumnIfNotExists("items", "board_x", "REAL");        // 实体在白板上的 X 坐标
    await addColumnIfNotExists("items", "board_y", "REAL");        // 实体在白板上的 Y 坐标
    await addColumnIfNotExists("board_groups", "category_id", "TEXT");  // 分组框关联的子分类ID
    await addColumnIfNotExists("board_groups", "stage_id", "TEXT");     // 分组框关联的阶段ID（规划白板）

    // 批次 B：扎根系统 (Action Root & Farewell)
    await addColumnIfNotExists("plans", "root_text", "TEXT");           // 根的文字描述（为什么做这件事）
    await addColumnIfNotExists("plans", "root_thought_id", "TEXT");     // 关联的想法ID
    await addColumnIfNotExists("plans", "root_item_id", "TEXT");        // 关联的实体ID
    await addColumnIfNotExists("plans", "farewell_reflection", "TEXT"); // 告别感悟

    // Apple 日历/提醒事项 同步 ID
    await addColumnIfNotExists("plans", "apple_event_id", "TEXT");      // Apple 日历事件 ID
    await addColumnIfNotExists("plans", "apple_reminder_id", "TEXT");   // Apple 提醒事项 ID
    await addColumnIfNotExists("plans", "location", "TEXT");            // 行动地点
    await addColumnIfNotExists("plans", "board_id", "TEXT");             // 长期目标关联的白板ID
    await addColumnIfNotExists("plans", "board_x", "REAL");              // 规划卡片在白板上的 X 坐标
    await addColumnIfNotExists("plans", "board_y", "REAL");              // 规划卡片在白板上的 Y 坐标
    await addColumnIfNotExists("plans", "board_parent_id", "TEXT");      // 规划卡片所在的白板ID

    // 清理自动生成的打卡实体小记（冗余数据）
    await db.runAsync(
      "DELETE FROM item_logs WHERE action_type IN ('use', 'action_checkin')"
    );
    // --- Data Migration for Stages ---
    // 检查是否需要迁移：如果有 goal 但没有 stages
    const goals = await db.getAllAsync(
      'SELECT * FROM plans WHERE type = "goal"',
    );
    for (const goal of goals) {
      const stagesCount = await db.getFirstAsync(
        "SELECT COUNT(*) as count FROM stages WHERE plan_id = ?",
        goal.id,
      );
      if (stagesCount.count === 0) {
        // 1. Create Default Stage
        const stageId =
          "stage_" +
          Date.now().toString(36) +
          Math.random().toString(36).substring(2, 6);
        const now = Date.now();
        await db.runAsync(
          "INSERT INTO stages (id, plan_id, title, description, status, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
          stageId,
          goal.id,
          "第一阶段：启程",
          goal.content || "",
          "active",
          0,
          now,
        );

        // 2. Link existing projects to this stage
        await db.runAsync(
          'UPDATE plans SET stage_id = ? WHERE parent_id = ? AND type = "project"',
          stageId,
          goal.id,
        );
      }
    }

    // 专注系统 (Focus Sessions / Pomodoro)
    await db.execAsync(`
            CREATE TABLE IF NOT EXISTS focus_sessions (
                id TEXT PRIMARY KEY NOT NULL,
                plan_id TEXT NOT NULL,
                date TEXT NOT NULL,
                duration INTEGER NOT NULL,
                target_duration INTEGER,
                mode TEXT DEFAULT 'stopwatch',
                note TEXT,
                created_at INTEGER
            );
        `);

    // 此刻系统 (Moment Meta — 薄扩展表，核心身份在 thoughts 表)
    await db.execAsync(`
            CREATE TABLE IF NOT EXISTS moment_meta (
                thought_id TEXT PRIMARY KEY NOT NULL,
                action_id TEXT,
                time_point TEXT NOT NULL,
                mood INTEGER,
                date TEXT NOT NULL,
                FOREIGN KEY (thought_id) REFERENCES thoughts(id) ON DELETE CASCADE
            );
        `);

    // Performance Indexes
    await db.execAsync(`
            -- Plans / Stages / Items (existing)
            CREATE INDEX IF NOT EXISTS idx_plans_parent ON plans(parent_id);
            CREATE INDEX IF NOT EXISTS idx_plans_stage ON plans(stage_id);
            CREATE INDEX IF NOT EXISTS idx_plans_type ON plans(type);
            CREATE INDEX IF NOT EXISTS idx_stages_plan ON stages(plan_id);
            CREATE INDEX IF NOT EXISTS idx_items_parent ON items(parent_id);
            CREATE INDEX IF NOT EXISTS idx_items_category ON items(category_id);
            CREATE INDEX IF NOT EXISTS idx_focus_plan ON focus_sessions(plan_id);
            CREATE INDEX IF NOT EXISTS idx_focus_date ON focus_sessions(plan_id, date);
            CREATE INDEX IF NOT EXISTS idx_moment_date ON moment_meta(date);
            CREATE INDEX IF NOT EXISTS idx_moment_action ON moment_meta(action_id);

            -- Links (图谱查询 + 级联删除热路径)
            CREATE INDEX IF NOT EXISTS idx_links_source ON links(source_id);
            CREATE INDEX IF NOT EXISTS idx_links_target ON links(target_id);
            CREATE INDEX IF NOT EXISTS idx_links_source_type ON links(source_id, source_type);
            CREATE INDEX IF NOT EXISTS idx_links_target_type ON links(target_id, target_type);

            -- Habit Logs (每日打卡查询)
            CREATE INDEX IF NOT EXISTS idx_habit_logs_plan_date ON habit_logs(plan_id, date);

            -- Diary Mentions (实体详情页加载日记引用)
            CREATE INDEX IF NOT EXISTS idx_diary_mentions_item ON diary_mentions(item_id);

            -- Item Logs (实体时间线)
            CREATE INDEX IF NOT EXISTS idx_item_logs_item ON item_logs(item_id);

            -- Thoughts (想法层级树构建 + 白板加载)
            CREATE INDEX IF NOT EXISTS idx_thoughts_parent ON thoughts(parent_id);
            CREATE INDEX IF NOT EXISTS idx_thoughts_type ON thoughts(type);

            -- Board Data (白板加载子数据)
            CREATE INDEX IF NOT EXISTS idx_board_groups_board ON board_groups(board_id);
            CREATE INDEX IF NOT EXISTS idx_board_notes_board ON board_notes(board_id);

            -- Thought Logs (想法日志查询)
            CREATE INDEX IF NOT EXISTS idx_thought_logs_thought ON thought_logs(thought_id);

            -- Habit Items (习惯关联实体查询)
            CREATE INDEX IF NOT EXISTS idx_habit_items_habit ON habit_items(habit_id);
            CREATE INDEX IF NOT EXISTS idx_habit_items_item ON habit_items(item_id);

            -- Plan Resources (项目资源关联查询)
            CREATE INDEX IF NOT EXISTS idx_plan_resources_plan ON plan_resources(plan_id);
            CREATE INDEX IF NOT EXISTS idx_plan_resources_resource ON plan_resources(resource_id);

            -- Plan Logs (项目日志)
            CREATE INDEX IF NOT EXISTS idx_plan_logs_plan ON plan_logs(plan_id);

            -- Categories (分类树层级)
            CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);
        `);

    // 自定义颜色标签表
    await db.runAsync(`
      CREATE TABLE IF NOT EXISTS color_labels (
        key TEXT PRIMARY KEY NOT NULL,
        color TEXT NOT NULL,
        label TEXT NOT NULL,
        sort_order INTEGER DEFAULT 0,
        created_at INTEGER
      );
    `);

    // 标签能量权重表（影响能量弧线计算）
    await db.runAsync(`
      CREATE TABLE IF NOT EXISTS tag_weights (
        tag_key TEXT PRIMARY KEY NOT NULL,
        weight REAL DEFAULT 1.0,
        custom_color TEXT,
        custom_label TEXT
      );
    `);

    // ===== 链接系统优化：link_origin + target_type 细化 =====
    await addColumnIfNotExists("links", "link_origin", 'TEXT DEFAULT "mention"');

    // 迁移：target_type = 'plan' → 实际类型 (goal/project/habit)
    try {
      const planLinks = await db.getFirstAsync(
        "SELECT COUNT(*) as count FROM links WHERE target_type = 'plan'"
      );
      if (planLinks && planLinks.count > 0) {
        await db.runAsync(`
          UPDATE links SET target_type = (
            SELECT p.type FROM plans p WHERE p.id = links.target_id
          ) WHERE target_type = 'plan' AND EXISTS (
            SELECT 1 FROM plans p WHERE p.id = links.target_id
          )
        `);
      }
      // 同理迁移 source_type
      const planSourceLinks = await db.getFirstAsync(
        "SELECT COUNT(*) as count FROM links WHERE source_type = 'plan'"
      );
      if (planSourceLinks && planSourceLinks.count > 0) {
        await db.runAsync(`
          UPDATE links SET source_type = (
            SELECT p.type FROM plans p WHERE p.id = links.source_id
          ) WHERE source_type = 'plan' AND EXISTS (
            SELECT 1 FROM plans p WHERE p.id = links.source_id
          )
        `);
      }
    } catch (e) {
      console.warn("Link type migration:", e);
    }

    // ===== BUG #2 fix: UNIQUE 约束从 (source_id, target_id) 改为 (source_id, target_id, link_origin) =====
    // 允许同一对实体有不同来源的链接（mention/system/whiteboard）
    try {
      // 检查当前 UNIQUE 约束是否需要更新
      const tableInfo = await db.getFirstAsync(
        "SELECT sql FROM sqlite_master WHERE type='table' AND name='links'"
      );
      if (tableInfo && tableInfo.sql && !tableInfo.sql.includes('link_origin')) {
        // 旧约束不含 link_origin → 需要迁移
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS links_new (
            id TEXT PRIMARY KEY NOT NULL,
            source_id TEXT,
            source_type TEXT,
            target_id TEXT,
            target_type TEXT,
            link_origin TEXT DEFAULT "mention",
            label TEXT,
            created_at INTEGER,
            UNIQUE(source_id, target_id, link_origin)
          );
          INSERT OR IGNORE INTO links_new SELECT id, source_id, source_type, target_id, target_type, link_origin, label, created_at FROM links;
          DROP TABLE links;
          ALTER TABLE links_new RENAME TO links;
        `);
        // Migration 完成，静默处理
      }
    } catch (e) {
      console.warn("Links UNIQUE migration:", e);
    }

  } catch (e) {
    console.error("Database initialization failed:", e);
    console.error(e.stack); // Print stack trace for debugging
  }
};

export const seedDatabase = async () => {
  const cats = await db.getAllAsync("SELECT * FROM categories");
  if (cats.length === 0) {
    // Use Insert Category to get default props if any
    // But for specific ID, we do manual
    const catId = "c1";
    // 'single' is default but let's be explicit
    await db.runAsync(
      "INSERT INTO categories (id, title, type) VALUES (?, ?, ?)",
      catId,
      "我的实体",
      "single",
    );

    await db.runAsync(
      `INSERT INTO items (id, category_id, title, status, created_at) VALUES (?, ?, ?, ?, ?)`,
      "1",
      catId,
      "iPhone 13",
      "正在使用",
      Date.now(),
    );
    return true;
  }
  return false;
};

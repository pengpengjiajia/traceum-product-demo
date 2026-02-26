import * as SQLite from "expo-sqlite";
import * as FileSystem from "expo-file-system/legacy";

// Open the database synchronously
//
// --- 系统架构层级映射 (System Architecture Mapping) ---
// Level 1: 此生愿景 (Vision/Goal)  -> plans table { type: 'goal' }
// Level 2: 阶段规划 (Stage/Phase)  -> stages table
// Level 3: 个人项目 (Project)      -> plans table { type: 'project', parent_id: goal_id }
// Level 4: 具体行动 (Action)
//    - 日常行动 (Habit)            -> plans table { type: 'habit', parent_id: project_id }
//    - 关键行动 (Milestone)        -> goal_milestones table { plan_id: project_id }
// -----------------------------------------------------

const db = SQLite.openDatabaseSync("item_tracker.db");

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

            DROP TABLE IF EXISTS goal_milestones;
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
        console.log(`Column ${column} already exists or error:`, e);
      }
    };

    await addColumnIfNotExists("thoughts", "date", "TEXT");
    await addColumnIfNotExists("thoughts", "images", "TEXT");
    await addColumnIfNotExists("thoughts", "type", 'TEXT DEFAULT "thought"');
    await addColumnIfNotExists("thoughts", "parent_id", "TEXT");
    await addColumnIfNotExists("thoughts", "is_pinned", "INTEGER DEFAULT 0");

    // MIGRATION: Auto-migrate Diaries to Thoughts on Init if Diaries exist
    try {
      const diaryCount = await db.getFirstAsync(
        "SELECT COUNT(*) as count FROM diaries",
      );
      if (diaryCount && diaryCount.count > 0) {
        console.log(
          `[Init] Found ${diaryCount.count} diaries. Migrating to Thoughts...`,
        );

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
        console.log("[Init] Migration Complete.");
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
      console.log("Default template seed check:", e);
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
            name: "奢侈服饰",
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
            id: "dt_daily",
            name: "日常用品",
            info_fields: [{ label: "品牌" }, { label: "规格" }],
            custom_blocks: [
              {
                title: "购买动机",
                presetTags: [
                  "#日常使用",
                  "#替换旧物",
                  "#提升效率",
                  "#增加幸福感",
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
      console.log("Detail template seed check:", e);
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

    // 想法迭代系统 (Thought Iteration System)
    await addColumnIfNotExists("thought_logs", "title", "TEXT"); // 迭代时归档的标题

    // 实体行动小记系统 (Entity Action Notes)
    await addColumnIfNotExists("habit_items", "unit", "TEXT"); // 行动↔实体关联的自定义单位
    await addColumnIfNotExists("item_logs", "value", "TEXT"); // 量化数值
    await addColumnIfNotExists("item_logs", "unit", "TEXT"); // 单位
    await addColumnIfNotExists("item_logs", "images", "TEXT"); // 照片 JSON
    await addColumnIfNotExists("item_logs", "habit_id", "TEXT"); // 来源行动ID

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
        console.log(`Migrating goal ${goal.title} to Stage System...`);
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

    // Performance Indexes
    await db.execAsync(`
            CREATE INDEX IF NOT EXISTS idx_plans_parent ON plans(parent_id);
            CREATE INDEX IF NOT EXISTS idx_plans_stage ON plans(stage_id);
            CREATE INDEX IF NOT EXISTS idx_plans_type ON plans(type);
            CREATE INDEX IF NOT EXISTS idx_stages_plan ON stages(plan_id);
            CREATE INDEX IF NOT EXISTS idx_items_parent ON items(parent_id);
            CREATE INDEX IF NOT EXISTS idx_items_category ON items(category_id);
        `);

    console.log("Database initialized");
  } catch (e) {
    console.error("Database initialization failed:", e);
    console.error(e.stack); // Print stack trace for debugging
  }
};

export const getCategoriesWithItems = async () => {
  try {
    // 1. Get All Categories
    const categoriesResult = await db.getAllAsync("SELECT * FROM categories");
    const categories = [...categoriesResult];

    // 2. Get All Items (Ordered by display_order)
    // EXCLUDE '待购买' (wishlist) items from the main inventory view
    const itemsResult = await db.getAllAsync(
      'SELECT * FROM items WHERE status != "待购买" ORDER BY display_order ASC',
    );
    const allItems = itemsResult.map((item) => ({
      ...item,
      isStack: !!item.is_stack,
      biography: item.biography ? JSON.parse(item.biography) : [],
    }));

    // 3. Structure Items (Stacks vs Regular)
    const stackItems = allItems.filter((i) => i.isStack);
    const regularItems = allItems.filter((i) => !i.isStack);
    stackItems.forEach((stack) => {
      stack.children = allItems.filter((i) => i.parent_id === stack.id);
    });

    const topLevelItems = [...stackItems, ...regularItems].filter(
      (i) => !i.parent_id,
    );

    // 4. Structure Categories (Recursive Tree)
    const buildTree = (categories, items, parentId = null) => {
      return categories
        .filter((c) => c.parent_id === parentId) // Find children of current parent
        .map((cat) => ({
          ...cat,
          // 1. Direct Items for this category
          items: topLevelItems.filter((i) => i.category_id === cat.id),
          // 2. Recursive Children
          children: buildTree(categories, items, cat.id),
        }));
    };

    const structuredCategories = buildTree(categories, topLevelItems, null);

    return structuredCategories;
  } catch (e) {
    console.error("Error fetching data:", e);
    return [];
  }
};

export const getWishlistItems = async () => {
  try {
    const result = await db.getAllAsync(
      'SELECT * FROM items WHERE status = "待购买" ORDER BY created_at DESC',
    );
    return result.map((item) => ({
      ...item,
      isStack: !!item.is_stack,
      biography: item.biography ? JSON.parse(item.biography) : [],
      purchaseTags: item.purchase_tags ? JSON.parse(item.purchase_tags) : [],
      expectedTags: item.expected_tags ? JSON.parse(item.expected_tags) : [],
    }));
  } catch (e) {
    console.error("Error fetching wishlist:", e);
    return [];
  }
};

export const insertCategory = async (title, type = "single") => {
  const id = Date.now().toString();
  await db.runAsync(
    "INSERT INTO categories (id, title, type) VALUES (?, ?, ?)",
    id,
    title,
    type,
  );
  return id;
};

export const insertSubCategory = async (parentId, title, subtitle) => {
  const id = Date.now().toString();
  await db.runAsync(
    "INSERT INTO categories (id, title, subtitle, parent_id, type) VALUES (?, ?, ?, ?, ?)",
    id,
    title,
    subtitle,
    parentId,
    "sub",
  );
  return id;
};

export const updateCategoryTitle = async (id, title, subtitle = null) => {
  if (subtitle !== null) {
    await db.runAsync(
      "UPDATE categories SET title = ? WHERE id = ?",
      title,
      id,
    );
    // Also update subtitle if needed, but DB call above only does title.
    // Fix for completeness:
    await db.runAsync(
      "UPDATE categories SET subtitle = ? WHERE id = ?",
      subtitle,
      id,
    );
  } else {
    await db.runAsync(
      "UPDATE categories SET title = ? WHERE id = ?",
      title,
      id,
    );
  }
};

export const updateCategoryDetails = async (
  id,
  title,
  content,
  date,
  images,
) => {
  try {
    const imagesJson = JSON.stringify(images || []);
    await db.runAsync(
      "UPDATE categories SET title = ?, content = ?, date = ?, images = ? WHERE id = ?",
      title,
      content,
      date,
      imagesJson,
      id,
    );
    return true;
  } catch (e) {
    console.error("updateCategoryDetails failed:", e);
    return false;
  }
};

export const insertItem = async (categoryId, item) => {
  // 1. Get Max Order in this category
  const maxOrderResult = await db.getFirstAsync(
    "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id = ?",
    categoryId,
  );
  const nextOrder = (maxOrderResult?.maxOrder || 0) + 1;

  const id = item.id || Date.now().toString();
  const isStack = item.isStack ? 1 : 0;

  // Process Biography -> Thoughts + Links
  // Instead of saving as BLOB, we convert to Thoughts
  const bioList = item.biography || [];
  for (const note of bioList) {
    if (note.content) {
      const thoughtId = await insertThought(
        note.title || "实体小记",
        note.content,
        note.date || new Date().toISOString().split("T")[0],
        note.images,
      );
      await createLink(thoughtId, "thought", id, "item");
    }
  }
  // Clear biography column to avoid duplication (now they are linked thoughts)
  const bio = "[]";

  await db.runAsync(
    `INSERT INTO items (id, category_id, parent_id, title, subtitle, image, date, price, status, is_stack, biography, created_at, dusty_date, display_order, purchase_reason, expected_value, purchase_tags, expected_tags, custom_fields, basic_properties) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    categoryId,
    null,
    item.title,
    item.subtitle || "",
    item.image,
    item.date,
    item.price,
    item.status,
    isStack,
    bio,
    Date.now(),
    item.dustyDate || null,
    nextOrder,
    item.purchaseReason || "",
    item.expectedValue || "",
    JSON.stringify(item.purchaseTags || []),
    JSON.stringify(item.expectedTags || []),
    JSON.stringify(item.customFields || []),
    JSON.stringify(item.basicProperties || []),
  );
};

export const updateItem = async (item) => {
  // Process Biography -> Thoughts + Links (Migration for Legacy/Draft)
  const bioList = item.biography || [];
  for (const note of bioList) {
    // Simple check to avoid duplicating if logic changes,
    // but typically 'biography' prop is only populated from the column or draft.
    // If it's already a thought, it wouldn't be in this list (it would be in mentions).
    if (note.content) {
      const thoughtId = await insertThought(
        note.title || "实体小记",
        note.content,
        note.date || new Date().toISOString().split("T")[0],
        note.images,
      );
      await createLink(thoughtId, "thought", item.id, "item");
    }
  }
  const bio = "[]";

  await db.runAsync(
    `UPDATE items SET title = ?, subtitle = ?, image = ?, date = ?, price = ?, status = ?, biography = ?, dusty_date = ?, purchase_reason = ?, expected_value = ?, purchase_tags = ?, expected_tags = ?, custom_fields = ?, basic_properties = ? WHERE id = ?`,
    item.title,
    item.subtitle || "",
    item.image,
    item.date,
    item.price,
    item.status,
    bio,
    item.dustyDate || null,
    item.purchaseReason || "",
    item.expectedValue || "",
    JSON.stringify(item.purchaseTags || []),
    JSON.stringify(item.expectedTags || []),
    JSON.stringify(item.customFields || []),
    JSON.stringify(item.basicProperties || []),
    item.id,
  );
};

export const deleteItem = async (id) => {
  await db.runAsync("DELETE FROM items WHERE id = ?", id);
  // Cascade delete for stack children
  await db.runAsync("DELETE FROM items WHERE parent_id = ?", id);
};

export const deleteCategory = async (id) => {
  await db.withTransactionAsync(async () => {
    // 1. Get category info to check if it's a container
    const cat = await db.getFirstAsync(
      "SELECT * FROM categories WHERE id = ?",
      id,
    );

    if (cat) {
      // Check for sub-categories
      const subCats = await db.getAllAsync(
        "SELECT id FROM categories WHERE parent_id = ?",
        id,
      );
      const subCatIds = subCats.map((c) => c.id);
      const allCategoryIdsToDelete = [id, ...subCatIds];

      // Delete all items in these categories
      for (const cId of allCategoryIdsToDelete) {
        await db.runAsync("DELETE FROM items WHERE category_id = ?", cId);
      }

      // Delete sub-categories
      if (subCatIds.length > 0) {
        await db.runAsync(`DELETE FROM categories WHERE parent_id = ?`, id);
      }
    }

    // Delete the category itself
    await db.runAsync("DELETE FROM categories WHERE id = ?", id);
  });
};

export const createStack = async (categoryId, stackItem, childrenIds) => {
  await db.withTransactionAsync(async () => {
    const bio = JSON.stringify(stackItem.biography || []);
    await db.runAsync(
      `INSERT INTO items (id, category_id, parent_id, title, image, date, price, status, is_stack, biography, created_at, dusty_date) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      stackItem.id,
      categoryId,
      null,
      stackItem.title,
      null,
      null,
      null,
      null,
      1,
      bio,
      Date.now(),
      null,
    );

    for (const childId of childrenIds) {
      await db.runAsync(
        "UPDATE items SET parent_id = ?, category_id = NULL WHERE id = ?",
        stackItem.id,
        childId,
      );
    }
  });
};

export const moveItem = async (itemId, targetCategoryId) => {
  // 1. Get Max Order in target category
  const maxOrderResult = await db.getFirstAsync(
    "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id = ?",
    targetCategoryId,
  );
  const nextOrder = (maxOrderResult?.maxOrder || 0) + 1;

  await db.runAsync(
    "UPDATE items SET category_id = ?, parent_id = NULL, display_order = ? WHERE id = ?",
    targetCategoryId,
    nextOrder,
    itemId,
  );
};

export const updateItemOrder = async (itemId, newOrder) => {
  await db.runAsync(
    "UPDATE items SET display_order = ? WHERE id = ?",
    newOrder,
    itemId,
  );
};

export const reorderItems = async (itemIds) => {
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < itemIds.length; i++) {
      await db.runAsync(
        "UPDATE items SET display_order = ? WHERE id = ?",
        i,
        itemIds[i],
      );
    }
  });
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

export const getDiaries = async () => {
  try {
    // 1. Get Diaries
    const diaries = await db.getAllAsync(
      "SELECT * FROM diaries ORDER BY date DESC, created_at DESC",
    );

    // 2. Get Item Mentions (Legacy)
    const legacyItemMentions = await db.getAllAsync(`
            SELECT dm.diary_id, dm.item_id, i.title as item_title, i.image as item_image, 'item' as type
            FROM diary_mentions dm
            LEFT JOIN items i ON dm.item_id = i.id
        `);

    // 3. Get Linked Items (New System via links table)
    const linkedItemMentions = await db.getAllAsync(`
            SELECT l.source_id as diary_id, l.target_id as item_id, i.title as item_title, i.image as item_image, 'item' as type
            FROM links l
            JOIN items i ON l.target_id = i.id
            WHERE l.source_type = 'diary' AND l.target_type IN ('item', 'item_manual')
        `);

    // 4. Get Linked Thoughts (New System)
    const thoughtMentions = await db.getAllAsync(`
            SELECT l.source_id as diary_id, l.target_id as item_id, t.title as item_title, NULL as item_image, 'thought' as type
            FROM links l
            JOIN thoughts t ON l.target_id = t.id
            WHERE l.source_type = 'diary' AND l.target_type IN ('thought', 'node')
        `);

    const allMentionsRaw = [
      ...legacyItemMentions,
      ...linkedItemMentions,
      ...thoughtMentions,
    ];

    // 5. Attach mentions to diaries (with deduplication)
    const result = diaries.map((diary) => {
      const myMentions = allMentionsRaw.filter((m) => m.diary_id === diary.id);

      // Deduplicate by item_id and type
      const uniqueMentions = [];
      const seen = new Set();
      for (const m of myMentions) {
        const key = `${m.type}:${m.item_id}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueMentions.push(m);
        }
      }

      return {
        ...diary,
        images: diary.images ? JSON.parse(diary.images) : [],
        mentions: uniqueMentions,
      };
    });

    return result;
  } catch (e) {
    console.error("Error getting diaries:", e);
    return [];
  }
};

export const searchItems = async (query) => {
  // If query is empty, return recent items (or all)
  // We limit to 50 to avoid performance issues in the popup
  if (!query || query.trim() === "") {
    const result = await db.getAllAsync(
      "SELECT id, title, image FROM items ORDER BY created_at DESC LIMIT 50",
    );
    return result;
  }

  // Simple LIKE search
  const result = await db.getAllAsync(
    "SELECT id, title, image FROM items WHERE title LIKE ? ORDER BY created_at DESC LIMIT 20",
    `%${query}%`,
  );
  return result;
};

export const getItem = async (id) => {
  try {
    const item = await db.getFirstAsync("SELECT * FROM items WHERE id = ?", id);
    if (item) {
      // 解析自定义字段，如果没有则从旧字段迁移
      let customFields = [];
      if (item.custom_fields) {
        try {
          customFields = JSON.parse(item.custom_fields);
        } catch (e) {
          customFields = [];
        }
      }
      // 向后兼容：如果 customFields 为空但旧字段有数据，自动迁移
      if (
        customFields.length === 0 &&
        (item.purchase_reason ||
          (item.purchase_tags && item.purchase_tags !== "[]"))
      ) {
        customFields = [
          {
            id: "field_migrated_purchase",
            title: "购买动机",
            content: item.purchase_reason || "",
            tags: item.purchase_tags ? JSON.parse(item.purchase_tags) : [],
          },
        ];
      }

      // 解析基础属性 (Basic Properties for Grid UI)
      let basicProperties = [];
      if (item.basic_properties) {
        try {
          basicProperties = JSON.parse(item.basic_properties);
        } catch (e) {
          basicProperties = [];
        }
      }

      return {
        ...item,
        isStack: !!item.is_stack,
        biography: item.biography ? JSON.parse(item.biography) : [],
        statusHistory: [],
        purchaseReason: item.purchase_reason || "",
        expectedValue: item.expected_value || "",
        purchaseTags: item.purchase_tags ? JSON.parse(item.purchase_tags) : [],
        expectedTags: item.expected_tags ? JSON.parse(item.expected_tags) : [],
        customFields: customFields,
        basicProperties: basicProperties,
      };
    }
    return null;
  } catch (e) {
    console.error("Error getting item:", e);
    return null;
  }
};

// --- 自定义字段模板 CRUD ---
export const getFieldTemplates = async () => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM field_templates ORDER BY created_at ASC",
    );
    return result.map((t) => ({
      ...t,
      presetTags: t.preset_tags ? JSON.parse(t.preset_tags) : [],
    }));
  } catch (e) {
    console.error("getFieldTemplates failed:", e);
    return [];
  }
};

export const insertFieldTemplate = async (title, presetTags = []) => {
  const id =
    "tpl_" +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 6);
  await db.runAsync(
    "INSERT INTO field_templates (id, title, preset_tags, created_at) VALUES (?, ?, ?, ?)",
    id,
    title,
    JSON.stringify(presetTags),
    Date.now(),
  );
  return id;
};

export const updateFieldTemplate = async (id, title, presetTags = []) => {
  await db.runAsync(
    "UPDATE field_templates SET title = ?, preset_tags = ? WHERE id = ?",
    title,
    JSON.stringify(presetTags),
    id,
  );
};

export const deleteFieldTemplate = async (id) => {
  await db.runAsync("DELETE FROM field_templates WHERE id = ?", id);
};

// --- 详情模板 CRUD (Detail Templates) ---
// 获取所有详情模板
export const getDetailTemplates = async () => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM detail_templates ORDER BY created_at ASC",
    );
    return result.map((t) => ({
      ...t,
      infoFields: t.info_fields ? JSON.parse(t.info_fields) : [],
      customBlocks: t.custom_blocks ? JSON.parse(t.custom_blocks) : [],
    }));
  } catch (e) {
    console.error("getDetailTemplates failed:", e);
    return [];
  }
};

// 新增详情模板（用户把当前配置存为模板）
export const insertDetailTemplate = async (
  name,
  infoFields = [],
  customBlocks = [],
) => {
  const id =
    "dt_" +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 6);
  await db.runAsync(
    "INSERT INTO detail_templates (id, name, info_fields, custom_blocks, created_at) VALUES (?, ?, ?, ?, ?)",
    id,
    name,
    JSON.stringify(infoFields),
    JSON.stringify(customBlocks),
    Date.now(),
  );
  return id;
};

// 删除详情模板
export const deleteDetailTemplate = async (id) => {
  await db.runAsync("DELETE FROM detail_templates WHERE id = ?", id);
};

export const getStatisticsData = async () => {
  try {
    // 1. Basic Counts
    const totalItemsResult = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM items",
    );
    const totalDiariesResult = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM diaries",
    );

    // 2. Status Distribution
    const statusResult = await db.getAllAsync(`
            SELECT status, COUNT(*) as count 
            FROM items 
            WHERE status IS NOT NULL 
            GROUP BY status
        `);

    // 3. Category Breakdown (Root Categories)
    // We link items to root categories. If item has category_id, we need to find its root.
    // For simplicity, we just count by direct category assignment for now,
    // effectively counting items in sub-categories under their sub-category name
    // OR we can try to join. Let's stick to direct category_id grouping first for speed.
    const categoryResult = await db.getAllAsync(`
            SELECT c.title, COUNT(i.id) as count
            FROM items i
            JOIN categories c ON i.category_id = c.id
            GROUP BY c.title
            ORDER BY count DESC
        `);

    // 4. Top Mentions in Diaries
    const mentionsResult = await db.getAllAsync(`
            SELECT i.title, COUNT(dm.diary_id) as count
            FROM diary_mentions dm
            JOIN items i ON dm.item_id = i.id
            GROUP BY i.title
            ORDER BY count DESC
            LIMIT 5
        `);

    // 5. Total Asset Value (Sum of numeric price)
    // Price is stored as text "123", "¥123", "$123". We try to strip non-numeric.
    const items = await db.getAllAsync(
      "SELECT price FROM items WHERE price IS NOT NULL",
    );
    let totalValue = 0;
    items.forEach((i) => {
      const num = parseFloat(i.price.replace(/[^0-9.]/g, ""));
      if (!isNaN(num)) totalValue += num;
    });

    return {
      totalItems: totalItemsResult?.count || 0,
      totalDiaries: totalDiariesResult?.count || 0,
      totalValue: totalValue,
      statusDistribution: statusResult,
      categoryBreakdown: categoryResult,
      topMentions: mentionsResult,
    };
  } catch (e) {
    console.error("Error getting stats:", e);
    return null;
  }
};

export const getMentionsByItemId = async (itemId) => {
  try {
    const result = await db.getAllAsync(
      `
            SELECT d.id, d.content, d.date, d.images 
            FROM diaries d 
            JOIN diary_mentions dm ON d.id = dm.diary_id 
            WHERE dm.item_id = ? 
            ORDER BY d.date DESC
        `,
      itemId,
    );

    return result.map((diary) => ({
      ...diary,
      images: diary.images ? JSON.parse(diary.images) : [],
      type: "diary_mention", // Tag to distinguish source
    }));
  } catch (e) {
    console.error("Error getting mentions by item:", e);
    return [];
  }
};
// --- Thought Record Functions ---

export const insertThought = async (
  title,
  content,
  date,
  images = [],
  status = "seed",
  type = "thought",
  parentId = null,
) => {
  const id = Date.now().toString();
  const now = Date.now();
  const imagesJson = JSON.stringify(images);
  await db.runAsync(
    "INSERT INTO thoughts (id, title, content, date, images, status, type, parent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    title,
    content,
    date,
    imagesJson,
    status,
    type,
    parentId,
    now,
    now,
  );
  return id;
};

export const updateThought = async (
  id,
  title,
  content,
  date,
  images = [],
  status = "seed",
) => {
  const now = Date.now();
  const imagesJson = JSON.stringify(images);
  await db.runAsync(
    "UPDATE thoughts SET title = ?, content = ?, date = ?, images = ?, status = ?, updated_at = ? WHERE id = ?",
    title,
    content,
    date,
    imagesJson,
    status,
    now,
    id,
  );
};

export const updateThoughtStatus = async (id, status) => {
  const now = Date.now();
  await db.runAsync(
    "UPDATE thoughts SET status = ?, updated_at = ? WHERE id = ?",
    status,
    now,
    id,
  );
};

// 迭代归档：将当前版本的标题+内容存入 thought_logs（通用，支持 thoughts/plans/items/stages）
export const addThoughtLog = async (
  entityId,
  title,
  content,
  date,
  images = [],
) => {
  try {
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2) + Date.now().toString(36);
    const imagesJson = JSON.stringify(images);
    const now = Date.now();

    await db.runAsync(
      "INSERT INTO thought_logs (id, thought_id, title, content, date, images, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      id,
      entityId,
      title,
      content,
      date,
      imagesJson,
      now,
    );
    return {
      id,
      thought_id: entityId,
      title,
      content,
      date,
      images,
      created_at: now,
    };
  } catch (e) {
    console.error("addThoughtLog failed:", e);
    return null;
  }
};

export const getThoughts = async (parentId = null) => {
  try {
    let query = "SELECT * FROM thoughts";
    let params = [];

    if (parentId) {
      query += " WHERE parent_id = ?";
      params.push(parentId);
    } else {
      // For root, get items with no parent AND piles
      query += ' WHERE (parent_id IS NULL OR parent_id = "")';
    }

    query += " ORDER BY updated_at DESC";

    const result = await db.getAllAsync(query, params);
    return result;
  } catch (e) {
    console.error("Error getting thoughts:", e);
    return [];
  }
};

export const createThoughtPile = async (title) => {
  const id = Date.now().toString();
  const now = Date.now();
  await db.runAsync(
    "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
    id,
    title,
    "pile",
    now,
    now,
  );
  return id;
};

export const updateThoughtsParent = async (thoughtIds, parentId) => {
  if (!thoughtIds || thoughtIds.length === 0) return;
  const now = Date.now();
  // Simple loop is safer for variable length IN clause if needed, but parameter binding works too
  // For simplicity with expo-sqlite new runAsync:
  const placeholders = thoughtIds.map(() => "?").join(",");
  await db.runAsync(
    `UPDATE thoughts SET parent_id = ?, updated_at = ? WHERE id IN (${placeholders})`,
    parentId,
    now,
    ...thoughtIds,
  );
};

export const toggleThoughtPin = async (thoughtIds, isPinned) => {
  if (!thoughtIds || thoughtIds.length === 0) return;
  const now = Date.now();
  const isPinnedInt = isPinned ? 1 : 0;
  const placeholders = thoughtIds.map(() => "?").join(",");
  await db.runAsync(
    `UPDATE thoughts SET is_pinned = ?, updated_at = ? WHERE id IN (${placeholders})`,
    isPinnedInt,
    now,
    ...thoughtIds,
  );
};

export const getThoughtLogs = async (thoughtId) => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM thought_logs WHERE thought_id = ? ORDER BY date DESC, created_at DESC",
      thoughtId,
    );
    return result.map((log) => ({
      ...log,
      images: log.images ? JSON.parse(log.images) : [],
    }));
  } catch (e) {
    console.error("Error getting thought logs:", e);
    return [];
  }
};

export const deleteThoughtLog = async (logId) => {
  try {
    await db.runAsync("DELETE FROM thought_logs WHERE id = ?", logId);
    return true;
  } catch (e) {
    console.error("Error deleting thought log:", e);
    return false;
  }
};

export const deleteThought = async (id) => {
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);
    await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", id);
  });
};

export const getThought = async (id) => {
  try {
    const thought = await db.getFirstAsync(
      "SELECT * FROM thoughts WHERE id = ?",
      id,
    );
    return thought;
  } catch (e) {
    console.error("Error getting thought:", e);
    return null;
  }
};

// --- Neural Link System Functions ---

export const getOrCreateNode = async (title, type = "thought") => {
  try {
    // ==================== 实体 (item) 类型 ====================
    if (type === "item") {
      // 1. 先查找已有实体
      const existingItem = await db.getFirstAsync(
        "SELECT * FROM items WHERE title = ?",
        title,
      );
      if (existingItem) {
        console.log("[getOrCreateNode] Found existing item:", existingItem.id);
        return { ...existingItem, type: "item" };
      }

      // 2. 获取或创建"未分类"分类
      let defaultCategory = await db.getFirstAsync(
        "SELECT * FROM categories WHERE title = '未分类'",
      );
      if (!defaultCategory) {
        const catId = Date.now().toString();
        await db.runAsync(
          "INSERT INTO categories (id, title, type) VALUES (?, ?, ?)",
          catId,
          "未分类",
          "single",
        );
        defaultCategory = { id: catId };
        console.log(
          '[getOrCreateNode] Created default category "未分类":',
          catId,
        );
      }

      // 3. 创建新实体
      const itemId = Date.now().toString();
      const dateStr = new Date().toISOString().split("T")[0];
      await db.runAsync(
        `INSERT INTO items (id, category_id, title, image, date, price, status, is_stack, biography, created_at, display_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        itemId,
        defaultCategory.id,
        title,
        null,
        dateStr,
        null,
        "使用中",
        0,
        "[]",
        Date.now(),
        0,
      );
      console.log("[getOrCreateNode] Created new item node:", itemId);
      return { id: itemId, title, type: "item" };
    }

    // ==================== 想法 (thought) 类型 ====================
    // 1. Check if exists in THOUGHTS
    const existing = await db.getFirstAsync(
      "SELECT * FROM thoughts WHERE title = ?",
      title,
    );
    if (existing) {
      console.log("[getOrCreateNode] Found existing thought:", existing.id);
      return { ...existing, type: "thought" };
    }

    // 2. Create if not (Insert into THOUGHTS)
    const now = Date.now();
    const dateStr = new Date().toISOString().split("T")[0];
    const id = await insertThought(title, "", dateStr, []);
    console.log("[getOrCreateNode] Created new thought node:", id);
    return {
      id,
      title,
      type: "thought",
      status: "seed",
      created_at: now,
      updated_at: now,
    };
  } catch (e) {
    console.error("Error getOrCreateNode:", e);
    return null;
  }
};

export const getAllPiles = async () => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM thoughts WHERE type = 'pile' ORDER BY is_pinned DESC, title ASC, updated_at DESC",
    );
  } catch (e) {
    console.error("Error getAllPiles:", e);
    return [];
  }
};

export const getAllNodes = async (parentId) => {
  try {
    let query =
      "SELECT *, (SELECT COUNT(*) FROM thoughts t2 WHERE t2.parent_id = thoughts.id) as child_count FROM thoughts";
    const params = [];

    if (parentId !== undefined) {
      if (parentId === null) {
        query += ' WHERE (parent_id IS NULL OR parent_id = "")';
      } else {
        query += " WHERE parent_id = ?";
        params.push(parentId);
      }
    }

    // 1. Fetch Thoughts
    const thoughts = await db.getAllAsync(query, params);
    // Use stored type or default to 'thought'
    const tNodes = thoughts.map((t) => ({ ...t, type: t.type || "thought" }));

    // 2. Fetch Diaries (Treat as Nodes)
    // Logic: Diaries don't have parents.
    // If fetching ROOT (parentId === null) or ALL (parentId === undefined), include diaries.
    // If fetching specific pile children (parentId === 'xxx'), do NOT include diaries.
    let dNodes = [];
    if (parentId === undefined || parentId === null) {
      const diaries = await db.getAllAsync("SELECT * FROM diaries");
      dNodes = diaries.map((d) => ({
        id: String(d.id),
        title: d.title || `日记 ${d.date}`,
        content: d.content,
        updated_at: d.created_at, // Use creation time for sort
        status: "diary", // Changed from completed to diary
        type: "diary",
      }));
    }

    // 3. Merge and Sort
    return [...tNodes, ...dNodes].sort((a, b) => {
      const aPinned = a.is_pinned || 0;
      const bPinned = b.is_pinned || 0;
      if (aPinned !== bPinned) return bPinned - aPinned; // Pinned first
      return b.updated_at - a.updated_at; // Then by date
    });
  } catch (e) {
    console.error("Error getAllNodes:", e);
    return [];
  }
};

export const searchNodes = async (query) => {
  try {
    if (!query) return [];
    // UNION search: Thoughts + Items + Plans + Stages + Categories
    // 返回 subtype 用于分类显示 (goal/project/habit)
    const sql = `
            SELECT id, title, 'thought' as type, NULL as subtype FROM thoughts WHERE title LIKE ? 
            UNION 
            SELECT id, title, 'item' as type, NULL as subtype FROM items WHERE title LIKE ?
            UNION
            SELECT id, title, 'plan' as type, type as subtype FROM plans WHERE title LIKE ?
            UNION
            SELECT id, title, 'stage' as type, NULL as subtype FROM stages WHERE title LIKE ?
            UNION
            SELECT id, title, 'category' as type, NULL as subtype FROM categories WHERE title LIKE ?
            ORDER BY title ASC 
            LIMIT 20
        `;
    const wildcard = `%${query}%`;
    return await db.getAllAsync(
      sql,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
    );
  } catch (e) {
    console.error("Error searchNodes:", e);
    return [];
  }
};

export const deleteNode = async (id) => {
  try {
    // 1. Get Node/Thought Title (Check both tables)
    let title = null;
    let node = await db.getFirstAsync("SELECT title FROM nodes WHERE id = ?", [
      id,
    ]);
    if (!node) {
      node = await db.getFirstAsync("SELECT title FROM thoughts WHERE id = ?", [
        id,
      ]);
    }
    if (node) title = node.title;

    if (title) {
      // 2. Find and Delete associated Diaries (where title matches)
      // Note: This logic seems aggressive but per current design
      const diaries = await db.getAllAsync(
        "SELECT id FROM diaries WHERE title = ?",
        [title],
      );
      for (const d of diaries) {
        await db.runAsync("DELETE FROM diaries WHERE id = ?", [d.id]);
        await db.runAsync("DELETE FROM diary_mentions WHERE diary_id = ?", [
          d.id,
        ]);
      }
    }

    // 3. Delete from BOTH tables to be safe (since we had a split brain)
    await db.runAsync("DELETE FROM nodes WHERE id = ?", [id]);
    await db.runAsync("DELETE FROM thoughts WHERE id = ?", [id]);

    // 4. Delete Links
    await db.runAsync(
      "DELETE FROM links WHERE source_id = ? OR target_id = ?",
      [id, id],
    );

    console.log(`[deleteNode] Successfully deleted node/thought ${id}`);
  } catch (e) {
    console.error("Error deleteNode:", e);
    throw e; // Rethrow to let UI know
  }
};

export const createLink = async (
  sourceId,
  sourceType,
  targetId,
  targetType = "node",
) => {
  try {
    console.log(
      "[createLink] Creating link from",
      sourceId,
      "(",
      sourceType,
      ") to",
      targetId,
      "(",
      targetType,
      ")",
    );
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    await db.runAsync(
      "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      id,
      sourceId,
      sourceType,
      targetId,
      targetType,
      Date.now(),
    );
    console.log("[createLink] Link inserted successfully");
  } catch (e) {
    console.error("Error createLink:", e);
  }
};

export const getEntityLinks = async (sourceId) => {
  try {
    const result = await db.getAllAsync(
      `
            SELECT i.* 
            FROM links l
            JOIN items i ON l.target_id = i.id
            WHERE l.source_id = ? AND l.target_type IN ('item', 'item_manual')
        `,
      sourceId,
    );
    return result;
  } catch (e) {
    console.error("Error getEntityLinks:", e);
    return [];
  }
};

export const getAllLinksFromSource = async (sourceId) => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM links WHERE source_id = ?",
      sourceId,
    );
    return result;
  } catch (e) {
    console.error("Error getAllLinksFromSource:", e);
    return [];
  }
};

export const deleteLink = async (sourceId, targetId, targetType) => {
  try {
    await db.runAsync(
      "DELETE FROM links WHERE source_id = ? AND target_id = ? AND target_type = ?",
      sourceId,
      targetId,
      targetType,
    );
    console.log(
      `[deleteLink] Deleted link: ${sourceId} -> ${targetId} (${targetType})`,
    );
  } catch (e) {
    console.error("Error deleteLink:", e);
  }
};

/**
 * 通用 @提及 → 链接同步函数
 * 从文本内容中提取所有 @Name，搜索匹配的实体，然后：
 * 1. 为新增的 @提及 创建链接
 * 2. 删除已移除的 @提及 对应的链接
 *
 * @param {string} sourceId - 来源实体的 ID
 * @param {string} sourceType - 来源实体的类型 (如 'plan', 'thought', 'stage', 'category', 'item')
 * @param {string} content - 包含 @提及 的文本内容
 */
export const syncMentionLinks = async (sourceId, sourceType, content) => {
  try {
    if (!sourceId || !content) return;

    // 1. 用正则提取所有 @Name
    const matches = [...content.matchAll(/@([^\s@]+)/g)];
    const currentTargets = new Map(); // key: "targetId:targetType", value: {id, type}

    // 2. 逐个搜索匹配的实体
    for (const m of matches) {
      let name = m[1];
      // 去除末尾的中英文标点
      name = name.replace(/[.,;!?，。；！？]+$/, "");
      if (!name) continue;

      // 搜索所有实体类型（想法、实体、规划、阶段、分类）
      const results = await searchNodes(name);
      // 精确匹配标题（不区分大小写）
      const exactMatch = results.find(
        (r) => r.title.toLowerCase() === name.toLowerCase(),
      );

      if (exactMatch) {
        // 确定实际的 targetType
        let targetType = exactMatch.type;
        // plan 类型统一为 'plan'（不细分 goal/project/habit）
        if (targetType === "plan") targetType = "plan";

        // 不允许链接自己
        if (String(exactMatch.id) === String(sourceId)) continue;

        const key = `${exactMatch.id}:${targetType}`;
        currentTargets.set(key, {
          id: String(exactMatch.id),
          type: targetType,
        });
      }
    }

    // 3. 获取当前已有的链接
    const existingLinks = await getAllLinksFromSource(sourceId);

    // 4. 添加新链接（当前文本中有，数据库中没有的）
    for (const [key, target] of currentTargets.entries()) {
      const alreadyExists = existingLinks.some(
        (l) =>
          String(l.target_id) === target.id && l.target_type === target.type,
      );
      if (!alreadyExists) {
        console.log(
          `[syncMentionLinks] 新增链接: ${sourceId}(${sourceType}) -> ${target.id}(${target.type})`,
        );
        await createLink(sourceId, sourceType, target.id, target.type);
      }
    }

    // 5. 删除过时链接（数据库中有，但当前文本中已移除的）
    // 只管理通过 @提及 创建的链接类型，不删除层级关系链接
    const managedTypes = [
      "item",
      "thought",
      "plan",
      "stage",
      "category",
      "diary",
      "node",
      "concept",
    ];
    for (const link of existingLinks) {
      if (!managedTypes.includes(link.target_type)) continue;

      const key = `${link.target_id}:${link.target_type}`;
      if (!currentTargets.has(key)) {
        console.log(
          `[syncMentionLinks] 移除过时链接: ${sourceId} -> ${link.target_id}(${link.target_type})`,
        );
        await deleteLink(sourceId, link.target_id, link.target_type);
      }
    }

    console.log(
      `[syncMentionLinks] 同步完成: ${sourceId}(${sourceType}), 当前链接数: ${currentTargets.size}`,
    );
  } catch (e) {
    console.error("[syncMentionLinks] 同步失败:", e);
  }
};

// --- Item Usage System ---

export const getBacklinks = async (targetId) => {
  try {
    // Find all thoughts that link to this targetId
    // source_type = 'thought' (Since we migrated everything to thoughts)
    const results = await db.getAllAsync(
      `
            SELECT t.id, t.title, t.content, t.date, t.created_at, t.updated_at 
            FROM links l
            JOIN thoughts t ON l.source_id = t.id
            WHERE l.target_id = ? AND l.source_type = 'thought'
            ORDER BY t.date DESC, t.updated_at DESC
        `,
      targetId,
    );
    return results;
  } catch (e) {
    console.error("Error getBacklinks:", e);
    return [];
  }
};

export const addItemLog = async (
  itemId,
  actionType,
  relatedId,
  content,
  date,
) => {
  const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
  await db.runAsync(
    "INSERT INTO item_logs (id, item_id, action_type, related_id, content, date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    id,
    itemId,
    actionType,
    relatedId,
    content,
    date,
    Date.now(),
  );
};

export const getItemLogs = async (itemId) => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM item_logs WHERE item_id = ? ORDER BY date DESC, created_at DESC",
      itemId,
    );
  } catch (e) {
    console.error("Error getItemLogs:", e);
    return [];
  }
};

export const updateItemLog = async (id, content, date) => {
  await db.runAsync(
    "UPDATE item_logs SET content = ?, date = ? WHERE id = ?",
    content,
    date,
    id,
  );
};

export const deleteItemLog = async (id) => {
  await db.runAsync("DELETE FROM item_logs WHERE id = ?", id);
};

// --- Plans System Functions ---

export const updatePlanPhase = async (id, phase) => {
  await db.runAsync(
    "UPDATE plans SET phase = ?, updated_at = ? WHERE id = ?",
    phase,
    Date.now(),
    id,
  );
};

export const getPlans = async () => {
  try {
    return await db.getAllAsync(`
            SELECT 
                p.*, 
                (SELECT COUNT(*) FROM plans h WHERE h.parent_id = p.id AND h.type = 'habit') as total_tasks,
                (
                    SELECT COUNT(DISTINCT hl.plan_id)
                    FROM habit_logs hl
                    JOIN plans h ON h.id = hl.plan_id
                    WHERE h.parent_id = p.id
                    AND h.type = 'habit'
                    AND hl.date = date('now', 'localtime')
                ) as completed_tasks
            FROM plans p
            ORDER BY p.created_at DESC
        `);
  } catch (e) {
    console.error("Error getPlans:", e);
    return [];
  }
};

export const insertPlan = async (
  type,
  title,
  content,
  startDate,
  endDate,
  parentId = null,
  targetValue = 0,
  colorType = "pure",
  unitTemplate = null,
  freqType = "daily",
  freqValue = null,
  startTime = null,
  endTime = null,
) => {
  try {
    const id = Date.now().toString();
    const now = Date.now();
    await db.runAsync(
      "INSERT INTO plans (id, type, title, content, status, start_date, end_date, parent_id, target_value, color_type, unit_template, frequency_type, frequency_value, start_time, end_time, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id,
      type,
      title,
      content,
      "todo",
      startDate,
      endDate,
      parentId,
      targetValue,
      colorType,
      unitTemplate,
      freqType,
      freqValue,
      startTime,
      endTime,
      now,
      now,
    );
    return {
      id,
      type,
      title,
      content,
      status: "todo",
      start_date: startDate,
      end_date: endDate,
      parent_id: parentId,
      target_value: targetValue,
      color_type: colorType,
      unit_template: unitTemplate,
      frequency_type: freqType,
      frequency_value: freqValue,
      start_time: startTime,
      end_time: endTime,
      created_at: now,
      updated_at: now,
    };
  } catch (e) {
    console.error("Error insertPlan:", e);
    return null;
  }
};

export const updatePlanStatus = async (id, status) => {
  await db.runAsync(
    "UPDATE plans SET status = ?, updated_at = ? WHERE id = ?",
    status,
    Date.now(),
    id,
  );
};

export const updatePlanContent = async (id, content) => {
  await db.runAsync(
    "UPDATE plans SET content = ?, updated_at = ? WHERE id = ?",
    content,
    Date.now(),
    id,
  );
};

export const updatePlanTitle = async (id, title) => {
  await db.runAsync(
    "UPDATE plans SET title = ?, updated_at = ? WHERE id = ?",
    title,
    Date.now(),
    id,
  );
};

export const updatePlanThinking = async (id, content, images = []) => {
  const imagesJson = JSON.stringify(images);
  await db.runAsync(
    "UPDATE plans SET content = ?, images = ?, updated_at = ? WHERE id = ?",
    content,
    imagesJson,
    Date.now(),
    id,
  );
};

export const updatePlanDetails = async (
  id,
  title,
  content,
  startDate,
  endDate,
) => {
  await db.runAsync(
    "UPDATE plans SET title = ?, content = ?, start_date = ?, end_date = ?, updated_at = ? WHERE id = ?",
    title,
    content,
    startDate,
    endDate,
    Date.now(),
    id,
  );
};

export const updatePlanParent = async (id, parentId) => {
  await db.runAsync(
    "UPDATE plans SET parent_id = ?, updated_at = ? WHERE id = ?",
    parentId,
    Date.now(),
    id,
  );
};

export const updatePlanFrequency = async (id, freqType, freqValue) => {
  await db.runAsync(
    "UPDATE plans SET frequency_type = ?, frequency_value = ?, updated_at = ? WHERE id = ?",
    freqType,
    freqValue,
    Date.now(),
    id,
  );
};

export const updatePlanStartDate = async (id, startDate) => {
  await db.runAsync(
    "UPDATE plans SET start_date = ?, updated_at = ? WHERE id = ?",
    startDate,
    Date.now(),
    id,
  );
};

export const updatePlanEndDate = async (id, endDate) => {
  await db.runAsync(
    "UPDATE plans SET end_date = ?, updated_at = ? WHERE id = ?",
    endDate,
    Date.now(),
    id,
  );
};

export const updatePlanUnit = async (id, unit) => {
  await db.runAsync(
    "UPDATE plans SET unit_template = ?, updated_at = ? WHERE id = ?",
    unit,
    Date.now(),
    id,
  );
};

// 更新行动的开始/结束时间 (用于日历视图)
export const updatePlanTime = async (id, startTime, endTime) => {
  await db.runAsync(
    "UPDATE plans SET start_time = ?, end_time = ?, updated_at = ? WHERE id = ?",
    startTime,
    endTime,
    Date.now(),
    id,
  );
};

export const deletePlan = async (id) => {
  await db.withTransactionAsync(async () => {
    // 1. Find children IDs (e.g. Habits/Projects linked to this Goal)
    const childrenResult = await db.getAllAsync(
      "SELECT id FROM plans WHERE parent_id = ?",
      id,
    );
    const childrenIds = childrenResult.map((c) => c.id);

    // 2. Cascade Delete Children (and their dependencies)
    for (const childId of childrenIds) {
      // Delete Child's Logs
      await db.runAsync("DELETE FROM habit_logs WHERE plan_id = ?", childId);
      await db.runAsync("DELETE FROM plan_logs WHERE plan_id = ?", childId); // New log table
      await db.runAsync("DELETE FROM stages WHERE plan_id = ?", childId); // New stage table

      // Delete Child Plan
      await db.runAsync("DELETE FROM plans WHERE id = ?", childId);
    }

    // 3. Delete Current Plan's dependencies
    await db.runAsync("DELETE FROM habit_logs WHERE plan_id = ?", id);
    await db.runAsync("DELETE FROM plan_logs WHERE plan_id = ?", id);
    await db.runAsync("DELETE FROM stages WHERE plan_id = ?", id);

    // 4. Delete Current Plan
    await db.runAsync("DELETE FROM plans WHERE id = ?", id);
  });
};

// ==============================
// 三层架构：项目与任务 (Projects & Tasks)
// ==============================

// 获取某个愿景下的所有项目
// 获取某个愿景下的所有项目 (带任务统计)
export const getProjectsByGoal = async (goalId) => {
  return await db.getAllAsync(
    `
        SELECT 
            p.*, 
            (SELECT COUNT(*) FROM plans h WHERE h.parent_id = p.id AND h.type = 'habit') as total_tasks,
            (
                SELECT COUNT(DISTINCT hl.plan_id)
                FROM habit_logs hl
                JOIN plans h ON h.id = hl.plan_id
                WHERE h.parent_id = p.id
                AND h.type = 'habit'
                AND hl.date = date('now', 'localtime')
            ) as completed_tasks
        FROM plans p
        WHERE p.parent_id = ? AND p.type = 'project'
        ORDER BY p.created_at DESC
    `,
    goalId,
  );
};

// 获取所有愿景 (Goals)
export const getAllGoals = async () => {
  return await db.getAllAsync(
    'SELECT * FROM plans WHERE type = "goal" ORDER BY created_at DESC',
  );
};

// 获取所有项目 (Projects)
export const getAllProjectPlans = async () => {
  return await db.getAllAsync(
    'SELECT * FROM plans WHERE type = "project" ORDER BY created_at DESC',
  );
};

// 获取所有未关联项目的行动（habit）
export const getUnlinkedHabits = async () => {
  return await db.getAllAsync(
    'SELECT * FROM plans WHERE type = "habit" AND (parent_id IS NULL OR parent_id = "") ORDER BY created_at DESC',
  );
};

// 获取所有独立项目（无 stage_id 或 stage_id 无效的项目）
export const getStandaloneProjects = async () => {
  return await db.getAllAsync(
    'SELECT * FROM plans WHERE type = "project" AND (stage_id IS NULL OR stage_id = "" OR stage_id NOT IN (SELECT id FROM stages)) ORDER BY created_at DESC',
  );
};

// 移动项目到指定愿景和阶段
export const updateProjectStage = async (projectId, goalId, stageId) => {
  await db.runAsync(
    "UPDATE plans SET parent_id = ?, stage_id = ?, updated_at = ? WHERE id = ?",
    goalId,
    stageId,
    Date.now(),
    projectId,
  );
};

// 添加项目到愿景 (支持 stageId，也可以是独立项目)
export const addProject = async (
  goalId,
  title,
  stageId = null,
  content = "",
  endDate = null,
  startDate = null,
) => {
  const id =
    "proj_" +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 6);
  const now = Date.now();
  const effectiveStartDate =
    startDate || new Date().toISOString().split("T")[0];
  await db.runAsync(
    "INSERT INTO plans (id, type, title, content, status, parent_id, stage_id, start_date, end_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    "project",
    title,
    content,
    "todo",
    goalId || null,
    stageId || null,
    effectiveStartDate,
    endDate,
    now,
    now,
  );
  return id;
};

// 更新项目基本信息
export const updateProject = async (id, title, content, endDate) => {
  await db.runAsync(
    "UPDATE plans SET title = ?, content = ?, end_date = ?, updated_at = ? WHERE id = ?",
    title,
    content,
    endDate,
    Date.now(),
    id,
  );
};

// 更新项目状态
export const updateProjectStatus = async (id, status) => {
  await db.runAsync(
    "UPDATE plans SET status = ?, updated_at = ? WHERE id = ?",
    status,
    Date.now(),
    id,
  );
};

// 删除项目（含任务）
export const deleteProject = async (id) => {
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM tasks WHERE project_id = ?", id);
    await db.runAsync("DELETE FROM plans WHERE id = ?", id);
  });
};

// 修复孤儿项目：将属于 Goal 但没有 Stage 的项目归入指定 Stage (通常是第一阶段)
// 确保项目数据一致性：全面修复归属问题
// 将所有属于该 Goal (parent_id匹配) 但未在正确 Stage 下的项目 (无Stage、无效Stage、或Stage属于其他Goal)，
// 强制归入指定的 Default Stage。
export const ensureProjectConsistency = async (goalId, defaultStageId) => {
  try {
    await db.runAsync(
      `UPDATE plans 
             SET stage_id = ?, updated_at = ? 
             WHERE parent_id = ? 
             AND type = "project" 
             AND (
                stage_id IS NULL 
                OR stage_id = "" 
                OR stage_id NOT IN (SELECT id FROM stages WHERE plan_id = ?)
             )`,
      defaultStageId,
      Date.now(),
      goalId,
      goalId,
    );
    return true;
  } catch (e) {
    console.error("ensureProjectConsistency failed:", e);
    return false;
  }
};

// 获取项目下的所有任务
export const getTasksByProject = async (projectId) => {
  return await db.getAllAsync(
    "SELECT * FROM tasks WHERE project_id = ? ORDER BY is_completed ASC, priority DESC, created_at ASC",
    projectId,
  );
};

// 添加任务
export const addTask = async (
  projectId,
  title,
  dueDate = null,
  priority = 0,
) => {
  const id =
    "task_" +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 6);
  const now = Date.now();
  await db.runAsync(
    'INSERT INTO tasks (id, project_id, title, is_completed, status, postponed_count, due_date, priority, created_at, updated_at) VALUES (?, ?, ?, 0, "todo", 0, ?, ?, ?, ?)',
    id,
    projectId,
    title,
    dueDate,
    priority,
    now,
    now,
  );
  return id;
};

// 更新任务
export const updateTask = async (id, title, dueDate, priority) => {
  await db.runAsync(
    "UPDATE tasks SET title = ?, due_date = ?, priority = ?, updated_at = ? WHERE id = ?",
    title,
    dueDate,
    priority,
    Date.now(),
    id,
  );
};

// 切换任务完成状态 (兼容旧逻辑，优先使用 setTaskStatus)
export const toggleTask = async (taskId) => {
  const task = await db.getFirstAsync(
    "SELECT status, is_completed FROM tasks WHERE id = ?",
    taskId,
  );
  if (!task) return;

  // 如果是旧数据（status 为空或默认），根据 is_completed 判断
  let currentStatus = task.status || (task.is_completed ? "done" : "todo");
  let newStatus = currentStatus === "todo" ? "done" : "todo";

  // 同步更新 is_completed 以保持兼容
  const isCompleted = newStatus === "todo" ? 0 : 1;

  await db.runAsync(
    "UPDATE tasks SET status = ?, is_completed = ?, updated_at = ? WHERE id = ?",
    newStatus,
    isCompleted,
    Date.now(),
    taskId,
  );
  return newStatus;
};

// 设置任务状态 (todo, done, overachieved)
export const setTaskStatus = async (taskId, status) => {
  const isCompleted = status === "todo" ? 0 : 1;
  await db.runAsync(
    "UPDATE tasks SET status = ?, is_completed = ?, updated_at = ? WHERE id = ?",
    status,
    isCompleted,
    Date.now(),
    taskId,
  );
};

// 推迟任务
export const postponeTask = async (taskId) => {
  const task = await db.getFirstAsync(
    "SELECT due_date, postponed_count FROM tasks WHERE id = ?",
    taskId,
  );
  if (!task) return;

  // 计算新的日期（明天）
  const currentDue = task.due_date ? new Date(task.due_date) : new Date();
  const nextDate = new Date(currentDue);
  nextDate.setDate(nextDate.getDate() + 1);
  const nextDateStr = nextDate.toISOString().split("T")[0];

  await db.runAsync(
    "UPDATE tasks SET due_date = ?, postponed_count = ?, updated_at = ? WHERE id = ?",
    nextDateStr,
    (task.postponed_count || 0) + 1,
    Date.now(),
    taskId,
  );
};

// 删除任务
export const deleteTask = async (taskId) => {
  await db.runAsync("DELETE FROM tasks WHERE id = ?", taskId);
};

export const getProjectTaskStats = async (projectId) => {
  const totalResult = await db.getFirstAsync(
    "SELECT COUNT(*) as count FROM tasks WHERE project_id = ?",
    projectId,
  );
  const completedResult = await db.getFirstAsync(
    "SELECT COUNT(*) as count FROM tasks WHERE project_id = ? AND is_completed = 1",
    projectId,
  );
  return {
    total: totalResult?.count || 0,
    completed: completedResult?.count || 0,
  };
};

// --- Stage Management ---

// 获取愿景的所有阶段
export const getStagesByGoal = async (goalId) => {
  return await db.getAllAsync(
    "SELECT * FROM stages WHERE plan_id = ? ORDER BY sort_order ASC, created_at ASC",
    goalId,
  );
};

// 添加新阶段
export const addStage = async (goalId, title, description = "") => {
  const id =
    "stage_" +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 6);
  const now = Date.now();

  // Get max sort order
  const maxOrder = await db.getFirstAsync(
    "SELECT MAX(sort_order) as maxOrder FROM stages WHERE plan_id = ?",
    goalId,
  );
  const order = (maxOrder?.maxOrder || 0) + 1;

  await db.runAsync(
    "INSERT INTO stages (id, plan_id, title, description, status, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    id,
    goalId,
    title,
    description,
    "active",
    order,
    now,
  );
  return id;
};

// 更新阶段信息（仅标题和描述）
export const updateStage = async (id, title, description) => {
  await db.runAsync(
    "UPDATE stages SET title = ?, description = ? WHERE id = ?",
    title,
    description,
    id,
  );
};

// 切换阶段状态 (active)
export const setActiveStage = async (stageId, goalId) => {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE stages SET status = "future" WHERE plan_id = ? AND status = "active"',
      goalId,
    );
    await db.runAsync(
      'UPDATE stages SET status = "active" WHERE id = ?',
      stageId,
    );
  });
};

// 删除阶段
export const deleteStage = async (stageId) => {
  const count = await db.getFirstAsync(
    "SELECT COUNT(*) as c FROM plans WHERE stage_id = ?",
    stageId,
  );
  if (count.c > 0) {
    throw new Error("Cannot delete stage containing projects.");
  }
  await db.runAsync("DELETE FROM stages WHERE id = ?", stageId);
};

// 获取阶段下的项目
export const getProjectsByStage = async (stageId) => {
  return await db.getAllAsync(
    'SELECT * FROM plans WHERE stage_id = ? AND type = "project" ORDER BY created_at DESC',
    stageId,
  );
};

// 获取项目下的所有习惯 (关联行动)
export const getHabitsByProject = async (projectId) => {
  return await db.getAllAsync(
    'SELECT * FROM plans WHERE parent_id = ? AND type = "habit" ORDER BY created_at DESC',
    projectId,
  );
};

// 迭代行动（完结旧行动，创建新行动，建立链接）
// Iterate an Action: Complete the old one, create a new one, link them in graph
export const iterateAction = async (actionId, newTitle) => {
  try {
    // 1. 获取原行动
    const original = await db.getFirstAsync(
      "SELECT * FROM plans WHERE id = ?",
      actionId,
    );
    if (!original) {
      console.error("[iterateAction] Original action not found:", actionId);
      return null;
    }

    // 2. 标记原行动为完成
    await db.runAsync(
      "UPDATE plans SET status = ? WHERE id = ?",
      "done",
      actionId,
    );

    // 3. 创建新行动（继承 parent_id, type, freq 等）
    const newId =
      Date.now().toString() + Math.random().toString(36).substr(2, 5);
    const now = Date.now();
    const today = new Date().toISOString().split("T")[0];

    await db.runAsync(
      `INSERT INTO plans (id, type, title, content, status, start_date, end_date, parent_id, freq_type, freq_value, color_type, unit_template, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      newId,
      original.type,
      newTitle || original.title + " (迭代)",
      original.content || "",
      "todo",
      today,
      original.end_date,
      original.parent_id, // 保持与项目的关联
      original.freq_type,
      original.freq_value,
      original.color_type,
      original.unit_template,
      now,
      now,
    );

    // 4. 创建链接：原行动 → 新行动（用于图谱展示迭代链）
    const linkId =
      Date.now().toString() + Math.random().toString(36).substr(2, 5);
    await db.runAsync(
      "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      linkId,
      actionId,
      "plan",
      newId,
      "plan",
      now,
    );

    console.log(
      "[iterateAction] Iteration complete. Old:",
      actionId,
      "-> New:",
      newId,
    );
    return newId;
  } catch (e) {
    console.error("[iterateAction] Error:", e);
    return null;
  }
};

// Generic Getters for Deep Linking
export const getPlanById = async (id) => {
  return await db.getFirstAsync("SELECT * FROM plans WHERE id = ?", id);
};

export const getStageById = async (id) => {
  return await db.getFirstAsync("SELECT * FROM stages WHERE id = ?", id);
};

// --- Backup & Restore ---

export const exportDataAsJSON = async () => {
  try {
    const categories = await db.getAllAsync("SELECT * FROM categories");
    const items = await db.getAllAsync("SELECT * FROM items");
    const diaries = await db.getAllAsync("SELECT * FROM diaries");
    const diaryMentions = await db.getAllAsync("SELECT * FROM diary_mentions");
    const thoughts = await db.getAllAsync("SELECT * FROM thoughts");
    const thoughtLogs = await db.getAllAsync("SELECT * FROM thought_logs");
    const plans = await db.getAllAsync("SELECT * FROM plans");
    const nodes = await db.getAllAsync("SELECT * FROM nodes");
    const links = await db.getAllAsync("SELECT * FROM links");
    const habitLogs = await db.getAllAsync("SELECT * FROM habit_logs");
    const itemLogs = await db.getAllAsync("SELECT * FROM item_logs");
    const stages = await db.getAllAsync("SELECT * FROM stages");
    const habitItems = await db.getAllAsync("SELECT * FROM habit_items");
    const planResources = await db.getAllAsync("SELECT * FROM plan_resources");
    const planLogs = await db.getAllAsync("SELECT * FROM plan_logs");

    // Export Images (Base64) - Only small ones or critical ones?
    // Actually, for a full backup, we should try to export images.
    // But strict JSON might be too large.
    // For now, let's keep the legacy logic of exporting images if they were stored in FileSystem.
    // We will read all images referenced.
    // But simplified: Just export the DB data first. The image backup logic is heavy.
    // The previous code had `imagesBase64`. Let's keep it if possible, or simplifying it.
    // Let's stick to the previous pattern of reading images.

    const imagesBase64 = {};
    // Helper to read image
    const readImage = async (uri) => {
      if (!uri || !uri.startsWith("file://")) return;
      try {
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: "base64",
        });
        imagesBase64[uri] = base64;
      } catch (e) {
        // Ignore missing images
      }
    };

    // Collect all image URIs
    const allImageUris = new Set();

    // Items
    items.forEach((i) => {
      if (i.image) allImageUris.add(i.image);
    });

    // Categories
    categories.forEach((c) => {
      if (c.images) {
        try {
          JSON.parse(c.images).forEach((u) => allImageUris.add(u));
        } catch (e) {}
      }
    });

    // Thoughts
    thoughts.forEach((t) => {
      if (t.images) {
        try {
          JSON.parse(t.images).forEach((u) => allImageUris.add(u));
        } catch (e) {}
      }
    });

    // Plans
    plans.forEach((p) => {
      if (p.images) {
        try {
          JSON.parse(p.images).forEach((u) => allImageUris.add(u));
        } catch (e) {}
      }
    });

    // Stages
    stages.forEach((s) => {
      if (s.images) {
        try {
          JSON.parse(s.images).forEach((u) => allImageUris.add(u));
        } catch (e) {}
      }
    });

    // Logs
    planLogs.forEach((l) => {
      if (l.images) {
        try {
          JSON.parse(l.images).forEach((u) => allImageUris.add(u));
        } catch (e) {}
      }
    });

    // Diaries
    diaries.forEach((d) => {
      if (d.images) {
        try {
          const imgs = JSON.parse(d.images);
          if (Array.isArray(imgs)) imgs.forEach((uri) => allImageUris.add(uri));
        } catch (e) {}
      }
    });

    // ThoughtLogs
    thoughtLogs.forEach((l) => {
      if (l.images) {
        try {
          const imgs = JSON.parse(l.images);
          if (Array.isArray(imgs)) imgs.forEach((uri) => allImageUris.add(uri));
        } catch (e) {}
      }
    });

    // Read all
    for (const uri of allImageUris) {
      await readImage(uri);
    }

    const exportData = {
      version: 3, // Bump version
      timestamp: Date.now(),
      data: {
        categories,
        items,
        diaries,
        diaryMentions,
        thoughts,
        thoughtLogs,
        plans,
        nodes,
        links,
        habitLogs,
        itemLogs,
        stages,
        habitItems,
        planResources,
        planLogs,
        imagesBase64,
      },
    };

    return JSON.stringify(exportData);
  } catch (e) {
    console.error("Export failed:", e);
    return null;
  }
};

export const importDataFromJSON = async (jsonString) => {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || !parsed.data) throw new Error("Invalid backup file");

    const {
      categories = [],
      items = [],
      diaries = [],
      diaryMentions = [],
      thoughts = [],
      thoughtLogs = [],
      plans = [],
      nodes = [],
      links = [],
      habitLogs = [],
      stages = [],
      itemLogs = [],
      habitItems = [],
      planResources = [],
      planLogs = [],
      imagesBase64 = {},
    } = parsed.data;

    // 1. Restore Images
    const uriReplacementMap = {};

    if (imagesBase64) {
      const imagesDir = FileSystem.documentDirectory + "restored_images/";
      const dirInfo = await FileSystem.getInfoAsync(imagesDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(imagesDir, { intermediates: true });
      }

      for (const [oldUri, base64] of Object.entries(imagesBase64)) {
        try {
          // Generate new path
          const ext = oldUri.split(".").pop() || "jpg";
          const newFileName = `img_${Date.now()}_${Math.random().toString(36).substr(2, 5)}.${ext}`;
          const newPath = imagesDir + newFileName;

          await FileSystem.writeAsStringAsync(newPath, base64, {
            encoding: "base64",
          });
          uriReplacementMap[oldUri] = newPath;
        } catch (e) {
          console.error(`Failed to restore image ${oldUri}:`, e);
        }
      }
    }

    // 2. Fix DB Data with New URIs
    const fixUri = (uri) => uriReplacementMap[uri] || uri;
    const fixUriList = (jsonStr) => {
      if (!jsonStr) return jsonStr;
      try {
        const list = JSON.parse(jsonStr);
        if (Array.isArray(list)) {
          return JSON.stringify(list.map((u) => fixUri(u)));
        }
      } catch (e) {}
      return jsonStr;
    };

    const fixedItems = items.map((i) => ({
      ...i,
      image: i.image ? fixUri(i.image) : i.image,
    }));
    const fixedCategories = categories.map((c) => ({
      ...c,
      images: fixUriList(c.images),
    }));
    const fixedThoughts = thoughts.map((t) => ({
      ...t,
      images: fixUriList(t.images),
    }));
    const fixedPlans = plans.map((p) => ({
      ...p,
      images: fixUriList(p.images),
    }));
    const fixedStages = stages.map((s) => ({
      ...s,
      images: fixUriList(s.images),
    }));
    const fixedPlanLogs = planLogs.map((l) => ({
      ...l,
      images: fixUriList(l.images),
    }));

    // Diaries and ThoughtLogs might have legacy format or new format
    // We assume new format uses 'images' column as JSON string
    const fixedDiaries = diaries.map((d) => ({
      ...d,
      images: fixUriList(d.images),
    }));
    const fixedThoughtLogs = thoughtLogs.map((l) => ({
      ...l,
      images: fixUriList(l.images),
    }));

    await db.withTransactionAsync(async () => {
      // 3. Clear existing data
      const tables = [
        "categories",
        "items",
        "diaries",
        "diary_mentions",
        "thoughts",
        "thought_logs",
        "plans",
        "nodes",
        "links",
        "habit_logs",
        "stages",
        "item_logs",
        "habit_items",
        "plan_resources",
        "plan_logs",
        "goal_milestones",
        "tasks", // Clear old tables if they exist to be clean, though they might not
      ];

      for (const table of tables) {
        try {
          await db.runAsync(`DELETE FROM ${table}`);
        } catch (e) {}
      }

      // 确保 plans 表包含新字段
      await addColumnIfNotExists("plans", "date", "TEXT");
      await addColumnIfNotExists("plans", "images", "TEXT");

      // 4. Insert new data
      const insertBatch = async (table, rows) => {
        if (!rows || rows.length === 0) return;
        // Dynamically build insert statement based on keys of the first row
        const columns = Object.keys(rows[0]);
        const placeholders = `(${columns.map(() => "?").join(", ")})`;
        const sql = `INSERT INTO ${table} (${columns.join(", ")}) VALUES ${placeholders}`;

        for (const row of rows) {
          await db.runAsync(sql, ...Object.values(row));
        }
      };

      await insertBatch("categories", fixedCategories);
      await insertBatch("items", fixedItems);
      await insertBatch("diaries", fixedDiaries);
      await insertBatch("diary_mentions", diaryMentions);
      await insertBatch("thoughts", fixedThoughts);
      await insertBatch("thought_logs", fixedThoughtLogs);
      await insertBatch("plans", fixedPlans);
      await insertBatch("nodes", nodes);
      await insertBatch("links", links);
      await insertBatch("habit_logs", habitLogs);
      await insertBatch("stages", fixedStages);
      await insertBatch("item_logs", itemLogs);
      await insertBatch("habit_items", habitItems);
      await insertBatch("plan_resources", planResources);
      await insertBatch("plan_logs", fixedPlanLogs);
    });

    return true;
  } catch (e) {
    console.error("Import failed:", e);
    return false;
  }
};

// ==========================================
// HELPERS FOR HABITS (LOGS)
// ==========================================

export const checkInHabit = async (planId, date, value = null, unit = null) => {
  try {
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2) + Date.now().toString(36);

    const timestamp = Date.now();
    await db.runAsync(
      `INSERT INTO habit_logs (id, plan_id, date, value, unit, created_at) VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT(plan_id, date) DO UPDATE SET value = excluded.value, unit = excluded.unit`,
      id,
      planId,
      date,
      value,
      unit,
      timestamp,
    );

    // 自动记录到关联项目的进化史
    // 获取习惯详情
    const habit = await db.getFirstAsync(
      "SELECT * FROM plans WHERE id = ?",
      planId,
    );
    if (habit && habit.parent_id) {
      // 如果习惯有关联的父项目，记录到该项目的进化史
      const valueStr = value && unit ? ` (${value}${unit})` : "";
      await addPlanLog(
        habit.parent_id,
        `✅ 习惯打卡: ${habit.title}${valueStr}`,
        date,
        [],
        "system",
      );
    }

    // 自动为关联实体记录一次使用
    await recordItemUseFromHabit(planId, date);

    return true;
  } catch (e) {
    console.error("checkInHabit failed:", e);
    return false;
  }
};

export const checkIsHabitDoneToday = async (planId) => {
  try {
    const today = new Date().toISOString().split("T")[0];
    const log = await db.getFirstAsync(
      "SELECT * FROM habit_logs WHERE plan_id = ? AND date = ?",
      planId,
      today,
    );
    return !!log;
  } catch (e) {
    console.error("Error checking habit status:", e);
    return false;
  }
};

export const removeHabitLog = async (planId, date) => {
  try {
    await db.runAsync(
      "DELETE FROM habit_logs WHERE plan_id = ? AND date = ?",
      planId,
      date,
    );
    return true;
  } catch (e) {
    console.error("removeHabitLog failed:", e);
    return false;
  }
};

export const getHabitLogs = async (planId) => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM habit_logs WHERE plan_id = ? ORDER BY date DESC",
      planId,
    );
  } catch (e) {
    console.error("getHabitLogs failed:", e);
    return [];
  }
};

export const getAllHabitLogs = async () => {
  try {
    return await db.getAllAsync("SELECT * FROM habit_logs ORDER BY date DESC");
  } catch (e) {
    console.error("getAllHabitLogs failed:", e);
    return [];
  }
};

// ==========================================
// HELPERS FOR GOALS (MILESTONES)
// ==========================================

export const addGoalMilestone = async (
  planId,
  title,
  targetDate = null,
  startDate = null,
  endDate = null,
  type = "milestone",
  rootVisionId = null,
) => {
  try {
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2) + Date.now().toString(36);

    const timestamp = Date.now();
    await db.runAsync(
      "INSERT INTO goal_milestones (id, plan_id, title, is_completed, target_date, start_date, end_date, type, root_vision_id, created_at) VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?)",
      id,
      planId,
      title,
      targetDate,
      startDate,
      endDate,
      type,
      rootVisionId,
      timestamp,
    );

    // Auto-Log to Plan Evolution (System Log) if specific planId provided
    // Only log if planId != rootVisionId (avoid double logging if direct link) or logic depends
    if (planId) {
      await addPlanLog(
        planId,
        `🚩 新建Task/节点: ${title}`,
        new Date().toISOString().split("T")[0],
        [],
        "system",
      );
    }

    return {
      id,
      plan_id: planId,
      title,
      is_completed: 0,
      target_date: targetDate,
      start_date: startDate,
      end_date: endDate,
      type,
      root_vision_id: rootVisionId,
      created_at: timestamp,
    };
  } catch (e) {
    console.error("addGoalMilestone failed:", e);
    return null;
  }
};

export const updateGoalMilestone = async (
  milestoneId,
  title,
  targetDate,
  startDate,
  endDate,
) => {
  try {
    await db.runAsync(
      "UPDATE goal_milestones SET title = ?, target_date = ?, start_date = ?, end_date = ? WHERE id = ?",
      title,
      targetDate,
      startDate,
      endDate,
      milestoneId,
    );
    return true;
  } catch (e) {
    console.error("updateGoalMilestone failed:", e);
    return false;
  }
};

// --- Milestone-Habit Linking ---

export const linkHabitToMilestone = async (milestoneId, habitId) => {
  try {
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2) + Date.now().toString(36);

    const timestamp = Date.now();
    await db.runAsync(
      "INSERT OR IGNORE INTO milestone_habits (id, milestone_id, habit_id, created_at) VALUES (?, ?, ?, ?)",
      id,
      milestoneId,
      habitId,
      timestamp,
    );
    return true;
  } catch (e) {
    console.error("linkHabitToMilestone failed:", e);
    return false;
  }
};

export const unlinkHabitFromMilestone = async (milestoneId, habitId) => {
  try {
    await db.runAsync(
      "DELETE FROM milestone_habits WHERE milestone_id = ? AND habit_id = ?",
      milestoneId,
      habitId,
    );
    return true;
  } catch (e) {
    console.error("unlinkHabitFromMilestone failed:", e);
    return false;
  }
};

export const getHabitsForMilestone = async (milestoneId) => {
  try {
    return await db.getAllAsync(
      `SELECT p.* FROM plans p 
             INNER JOIN milestone_habits mh ON p.id = mh.habit_id 
             WHERE mh.milestone_id = ?`,
      milestoneId,
    );
  } catch (e) {
    console.error("getHabitsForMilestone failed:", e);
    return [];
  }
};

export const toggleGoalMilestone = async (milestoneId) => {
  try {
    // 1. Get milestone details for logging
    const milestone = await db.getFirstAsync(
      "SELECT * FROM goal_milestones WHERE id = ?",
      milestoneId,
    );
    if (!milestone) return false;

    const newStatus = milestone.is_completed ? 0 : 1;
    await db.runAsync(
      "UPDATE goal_milestones SET is_completed = ? WHERE id = ?",
      newStatus,
      milestoneId,
    );

    // 2. Auto-Log to Plan Evolution
    const date = new Date().toISOString().split("T")[0];
    const logContent = newStatus
      ? `🎯 里程碑达成: ${milestone.title}`
      : `↩️ 里程碑重启: ${milestone.title}`;

    await addPlanLog(milestone.plan_id, logContent, date, [], "system");

    return newStatus === 1;
  } catch (e) {
    console.error("toggleGoalMilestone failed:", e);
    return false;
  }
};

export const deleteGoalMilestone = async (milestoneId) => {
  try {
    await db.runAsync("DELETE FROM goal_milestones WHERE id = ?", milestoneId);
    return true;
  } catch (e) {
    console.error("deleteGoalMilestone failed:", e);
    return false;
  }
};

export const getGoalMilestones = async (planId) => {
  return []; // Deprecated
};

export const getAllGoalMilestones = async () => {
  return []; // Deprecated
};

// --- Plan Logs (Evolution) Functions ---

export const addPlanLog = async (
  planId,
  content,
  date,
  images = [],
  logType = "manual",
) => {
  try {
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2) + Date.now().toString(36);

    const timestamp = Date.now();
    const imagesJson = JSON.stringify(images);

    await db.runAsync(
      "INSERT INTO plan_logs (id, plan_id, content, date, images, log_type, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      id,
      planId,
      content,
      date,
      imagesJson,
      logType,
      timestamp,
    );
    return {
      id,
      plan_id: planId,
      content,
      date,
      images,
      log_type: logType,
      created_at: timestamp,
    };
  } catch (e) {
    console.error("addPlanLog failed:", e);
    return null;
  }
};

export const getPlanLogs = async (planId) => {
  try {
    const logs = await db.getAllAsync(
      "SELECT * FROM plan_logs WHERE plan_id = ? ORDER BY created_at DESC",
      planId,
    );
    return logs.map((log) => ({
      ...log,
      images: log.images ? JSON.parse(log.images) : [],
    }));
  } catch (e) {
    console.error("getPlanLogs failed:", e);
    return [];
  }
};

// 删除进化史条目
export const deletePlanLog = async (logId) => {
  try {
    await db.runAsync("DELETE FROM plan_logs WHERE id = ?", logId);
    return true;
  } catch (e) {
    console.error("deletePlanLog failed:", e);
    return false;
  }
};

// --- Graph Data Functions ---

export const getGraphData = async () => {
  try {
    console.log("[getGraphData] Starting Unified Graph generation...");
    // 1. Get All Items as Nodes (type='item')
    const items = await db.getAllAsync("SELECT id, title, image FROM items");
    const itemNodes = items.map((i) => ({ ...i, type: "item" }));

    // 2. Get All Thoughts as Nodes (Unified 'thought')
    // Note: Previously 'diaries' were distinct. Now everything is a thought.
    // If there are legacy diaries that haven't been migrated, they won't appear unless we query them.
    // Assuming implementation plan implies we stick to 'thoughts' table as source of truth.
    const thoughts = await db.getAllAsync("SELECT id, title FROM thoughts");
    const thoughtNodes = thoughts.map((t) => ({
      id: String(t.id),
      title: t.title || "无题",
      type: "thought",
    }));

    // 3. Get Plans (Habits, Goals, Projects)
    const plans = await db.getAllAsync(
      "SELECT id, title, type, parent_id, stage_id FROM plans",
    );
    const planNodes = plans.map((p) => ({
      id: String(p.id),
      title: p.title,
      type: p.type, // 'habit', 'goal', 'project'
      parent_id: String(p.parent_id),
      stage_id: p.stage_id ? String(p.stage_id) : null, // Projects link to Stages via stage_id
    }));

    // 4. Get Stages (阶段 - children of Goals)
    const stages = await db.getAllAsync(
      "SELECT id, title, plan_id FROM stages",
    );
    const stageNodes = stages.map((s) => ({
      id: String(s.id),
      title: s.title || "未命名阶段",
      type: "stage",
      parent_id: String(s.plan_id), // plan_id points to the parent Goal
    }));

    // 5. Get Categories
    const categories = await db.getAllAsync(
      "SELECT id, title, parent_id FROM categories",
    );
    const categoryNodes = categories.map((c) => ({
      id: String(c.id),
      title: c.title,
      type: "category",
      parent_id: c.parent_id ? String(c.parent_id) : null,
    }));

    const allNodes = [
      ...itemNodes,
      ...thoughtNodes,
      ...planNodes,
      ...stageNodes,
      ...categoryNodes,
    ];
    const nodeIdSet = new Set(allNodes.map((n) => String(n.id)));

    // --- LINKS Aggregation ---
    const resolvedLinks = [];
    const linkSet = new Set();

    const addLink = (s, t) => {
      if (!s || !t) return;
      const src = String(s);
      const tgt = String(t);
      if (src === tgt) return;

      // Validation: Both ends must exist in graph
      if (!nodeIdSet.has(src) || !nodeIdSet.has(tgt)) return;

      const key = `${src}|${tgt}`;
      const reverseKey = `${tgt}|${src}`;

      if (!linkSet.has(key) && !linkSet.has(reverseKey)) {
        linkSet.add(key);
        resolvedLinks.push({ source: src, target: tgt });
      }
    };

    // Source A: Explicit Links Table (The Neural Link System)
    const dbLinks = await db.getAllAsync(
      "SELECT source_id, target_id FROM links",
    );
    dbLinks.forEach((l) => addLink(l.source_id, l.target_id));

    // Source B: Plan Hierarchy (Parent -> Child)
    // Note: Skip projects that have stage_id - they link via Stage, not parent_id
    planNodes.forEach((p) => {
      if (
        p.parent_id &&
        p.parent_id !== "null" &&
        p.parent_id !== "undefined"
      ) {
        if (
          p.type === "project" &&
          p.stage_id &&
          p.stage_id !== "null" &&
          p.stage_id !== "undefined"
        ) {
          return;
        }
        addLink(p.parent_id, p.id);
      }
    });

    // Source B2: Stage Hierarchy (Goal -> Stage)
    stageNodes.forEach((s) => {
      if (
        s.parent_id &&
        s.parent_id !== "null" &&
        s.parent_id !== "undefined"
      ) {
        addLink(s.parent_id, s.id);
      }
    });

    // Source B3: Project → Stage Links
    planNodes.forEach((p) => {
      if (
        p.type === "project" &&
        p.stage_id &&
        p.stage_id !== "null" &&
        p.stage_id !== "undefined"
      ) {
        addLink(p.stage_id, p.id);
      }
    });

    // Source C: Habit-Item Links
    const habitItems = await db.getAllAsync(
      "SELECT habit_id, item_id FROM habit_items",
    );
    habitItems.forEach((hi) => addLink(hi.habit_id, hi.item_id));

    // Source D: Category Hierarchy (Category -> SubCategory)
    categoryNodes.forEach((c) => {
      if (c.parent_id && c.parent_id !== "null") {
        addLink(c.parent_id, c.id);
      }
    });

    // Source E: Item -> Category Links
    // Note: query items again or repurpose initial query to include category_id
    // Optimization: We already have 'items' array from Step 1 but it only selected id/title/image.
    // Let's re-fetch or assume we need to fetch category_id.
    // Better: In Step 1, select category_id.
    const itemsWithCat = await db.getAllAsync(
      "SELECT id, category_id FROM items",
    );
    itemsWithCat.forEach((i) => {
      if (i.category_id) {
        addLink(i.category_id, i.id);
      }
    });

    console.log(
      `[getGraphData] Nodes: ${allNodes.length}, Links: ${resolvedLinks.length}`,
    );
    return { nodes: allNodes, links: resolvedLinks };
  } catch (e) {
    console.error("Error getGraphData:", e);
    return { nodes: [], links: [] };
  }
};

/**
 * 获取单个节点及其所有关联的节点（递归展开整个连接网络）
 * 包含：links表、计划层级（Goal→Stage→Project→Action）、习惯-实体关联
 * @param {string} nodeId - 中心节点ID
 * @param {string} nodeType - 节点类型 ('thought', 'item', 'habit', 'goal', 'project')
 * @returns {Object} { nodes: [], links: [] }
 */
export const getNodeWithConnections = async (nodeId, nodeType = "thought") => {
  try {
    console.log(
      `[getNodeWithConnections] Fetching full network for ${nodeType}:${nodeId}`,
    );

    // ===== 1. 构建完整的邻接表（包含所有类型的链接）=====
    const adjacencyMap = new Map(); // nodeId -> Set of connected nodeIds

    const addEdge = (src, tgt) => {
      if (!src || !tgt) return;
      const s = String(src);
      const t = String(tgt);
      if (s === t) return;
      if (!adjacencyMap.has(s)) adjacencyMap.set(s, new Set());
      if (!adjacencyMap.has(t)) adjacencyMap.set(t, new Set());
      adjacencyMap.get(s).add(t);
      adjacencyMap.get(t).add(s);
    };

    // 来源A: links 表（@提及关联）
    const dbLinks = await db.getAllAsync(
      "SELECT source_id, target_id FROM links",
    );
    dbLinks.forEach((link) => addEdge(link.source_id, link.target_id));

    // 来源B: 计划层级 (plans.parent_id)
    const plans = await db.getAllAsync(
      "SELECT id, parent_id, stage_id, type FROM plans",
    );
    plans.forEach((p) => {
      // Goal → Project/Action (通过 parent_id)
      if (
        p.parent_id &&
        p.parent_id !== "null" &&
        p.parent_id !== "undefined"
      ) {
        // 如果是 project 且有 stage_id，跳过 parent_id 链接（通过 stage 连接）
        if (p.type === "project" && p.stage_id && p.stage_id !== "null") {
          // 跳过，由 stage_id 处理
        } else {
          addEdge(p.parent_id, p.id);
        }
      }
      // Stage → Project (通过 stage_id)
      if (p.stage_id && p.stage_id !== "null" && p.stage_id !== "undefined") {
        addEdge(p.stage_id, p.id);
      }
    });

    // 来源C: 阶段层级 (stages.plan_id → Goal)
    const stages = await db.getAllAsync("SELECT id, plan_id FROM stages");
    stages.forEach((s) => {
      if (s.plan_id && s.plan_id !== "null") {
        addEdge(s.plan_id, s.id);
      }
    });

    // 来源D: 习惯-实体关联 (habit_items)
    const habitItems = await db.getAllAsync(
      "SELECT habit_id, item_id FROM habit_items",
    );
    habitItems.forEach((hi) => addEdge(hi.habit_id, hi.item_id));

    // 来源E: 分类层级 (Category -> SubCategory)
    const categories = await db.getAllAsync(
      "SELECT id, parent_id FROM categories",
    );
    categories.forEach((c) => {
      if (c.parent_id && c.parent_id !== "null") {
        addEdge(c.parent_id, c.id);
      }
    });

    // 来源F: 实体-分类关联 (Category -> Item)
    // We need all items' category_id
    const itemsWithCat = await db.getAllAsync(
      "SELECT id, category_id FROM items",
    );
    itemsWithCat.forEach((i) => {
      if (i.category_id) {
        addEdge(i.category_id, i.id);
      }
    });

    // ===== 2. BFS 遍历找到所有连通的节点 =====
    const visitedNodeIds = new Set();
    const nodesToVisit = [String(nodeId)];
    const allLinks = [];
    const linkSet = new Set();

    while (nodesToVisit.length > 0) {
      const currentId = nodesToVisit.shift();
      if (visitedNodeIds.has(currentId)) continue;

      visitedNodeIds.add(currentId);

      const neighbors = adjacencyMap.get(currentId);
      if (neighbors) {
        neighbors.forEach((neighborId) => {
          if (!visitedNodeIds.has(neighborId)) {
            nodesToVisit.push(neighborId);
          }
          // 记录链接（去重）
          const key = `${currentId}|${neighborId}`;
          const reverseKey = `${neighborId}|${currentId}`;
          if (!linkSet.has(key) && !linkSet.has(reverseKey)) {
            linkSet.add(key);
            allLinks.push({ source: currentId, target: neighborId });
          }
        });
      }
    }

    // ===== 3. 获取所有节点的详细信息 =====
    const nodes = [];
    for (const nid of visitedNodeIds) {
      // 尝试 thoughts 表
      let node = await db.getFirstAsync(
        "SELECT id, title FROM thoughts WHERE id = ?",
        nid,
      );
      if (node) {
        nodes.push({
          id: String(node.id),
          title: node.title || "无题",
          type: "thought",
          isCenter: nid === String(nodeId),
        });
        continue;
      }

      // 尝试 items 表
      node = await db.getFirstAsync(
        "SELECT id, title FROM items WHERE id = ?",
        nid,
      );
      if (node) {
        nodes.push({
          id: String(node.id),
          title: node.title,
          type: "item",
          isCenter: nid === String(nodeId),
        });
        continue;
      }

      // 尝试 plans 表
      node = await db.getFirstAsync(
        "SELECT id, title, type FROM plans WHERE id = ?",
        nid,
      );
      if (node) {
        nodes.push({
          id: String(node.id),
          title: node.title,
          type: node.type, // goal, project, habit
          isCenter: nid === String(nodeId),
        });
        continue;
      }

      // 尝试 stages 表
      node = await db.getFirstAsync(
        "SELECT id, title FROM stages WHERE id = ?",
        nid,
      );
      if (node) {
        nodes.push({
          id: String(node.id),
          title: node.title || "未命名阶段",
          type: "stage",
          isCenter: nid === String(nodeId),
        });
        continue;
      }

      // 尝试 categories 表
      node = await db.getFirstAsync(
        "SELECT id, title FROM categories WHERE id = ?",
        nid,
      );
      if (node) {
        nodes.push({
          id: String(node.id),
          title: node.title,
          type: "category",
          isCenter: nid === String(nodeId),
        });
      }
    }

    // ===== 4. 过滤链接，只保留两端都有节点的 =====
    const nodeIdSet = new Set(nodes.map((n) => n.id));
    const filteredLinks = allLinks.filter(
      (link) => nodeIdSet.has(link.source) && nodeIdSet.has(link.target),
    );

    console.log(
      `[getNodeWithConnections] Found ${nodes.length} nodes, ${filteredLinks.length} links in full network`,
    );
    return { nodes, links: filteredLinks };
  } catch (e) {
    console.error("Error getNodeWithConnections:", e);
    return { nodes: [], links: [] };
  }
};

// --- 习惯-实体关联函数 ---

/**
 * 将实体关联到习惯
 * @param {string} habitId - 习惯ID
 * @param {string} itemId - 实体ID
 */
export const linkHabitToItem = async (habitId, itemId) => {
  try {
    const id =
      "hi_" +
      Date.now().toString(36) +
      Math.random().toString(36).substring(2, 6);
    const now = Date.now();
    await db.runAsync(
      "INSERT OR IGNORE INTO habit_items (id, habit_id, item_id, created_at) VALUES (?, ?, ?, ?)",
      id,
      habitId,
      itemId,
      now,
    );
    return true;
  } catch (e) {
    console.error("linkHabitToItem failed:", e);
    return false;
  }
};

/**
 * 解除习惯与实体的关联
 */
export const unlinkHabitFromItem = async (habitId, itemId) => {
  try {
    await db.runAsync(
      "DELETE FROM habit_items WHERE habit_id = ? AND item_id = ?",
      habitId,
      itemId,
    );
    return true;
  } catch (e) {
    console.error("unlinkHabitFromItem failed:", e);
    return false;
  }
};

/**
 * 获取习惯关联的所有实体
 * @param {string} habitId - 习惯ID
 * @returns {Promise<Array>} 关联的实体列表（含实体详情）
 */
export const getHabitLinkedItems = async (habitId) => {
  try {
    const results = await db.getAllAsync(
      `
            SELECT i.*, hi.unit as link_unit FROM items i
            INNER JOIN habit_items hi ON hi.item_id = i.id
            WHERE hi.habit_id = ?
        `,
      habitId,
    );
    return results;
  } catch (e) {
    console.error("getHabitLinkedItems failed:", e);
    return [];
  }
};

// ========== 实体行动小记系统 (Entity Action Notes) ==========

/**
 * 更新行动↔实体关联的自定义单位
 * @param {string} habitId - 行动ID
 * @param {string} itemId - 实体ID
 * @param {string} unit - 单位 (如 'km', 'h', '次')
 */
export const updateHabitItemUnit = async (habitId, itemId, unit) => {
  try {
    await db.runAsync(
      "UPDATE habit_items SET unit = ? WHERE habit_id = ? AND item_id = ?",
      unit,
      habitId,
      itemId,
    );
    return true;
  } catch (e) {
    console.error("updateHabitItemUnit failed:", e);
    return false;
  }
};

/**
 * 获取行动↔实体关联的自定义单位
 */
export const getHabitItemUnit = async (habitId, itemId) => {
  try {
    const row = await db.getFirstAsync(
      "SELECT unit FROM habit_items WHERE habit_id = ? AND item_id = ?",
      habitId,
      itemId,
    );
    return row?.unit || null;
  } catch (e) {
    console.error("getHabitItemUnit failed:", e);
    return null;
  }
};

/**
 * 打卡时为关联实体写入一条行动小记
 * @param {string} itemId - 实体ID
 * @param {string} habitId - 来源行动ID
 * @param {string} date - 日期
 * @param {number|null} value - 量化数值
 * @param {string|null} unit - 单位
 * @param {string|null} content - 思考内容
 * @param {Array|null} images - 照片数组
 */
export const addItemLogFromCheckIn = async (
  itemId,
  habitId,
  date,
  value = null,
  unit = null,
  content = null,
  images = null,
) => {
  try {
    const id =
      "il_" +
      Date.now().toString(36) +
      Math.random().toString(36).substring(2, 6);
    const now = Date.now();
    const imagesJson = images ? JSON.stringify(images) : null;
    await db.runAsync(
      `INSERT INTO item_logs (id, item_id, action_type, related_id, content, date, value, unit, images, habit_id, created_at)
             VALUES (?, ?, 'action_checkin', ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      itemId,
      habitId,
      content,
      date,
      value,
      unit,
      imagesJson,
      habitId,
      now,
    );
    return id;
  } catch (e) {
    console.error("addItemLogFromCheckIn failed:", e);
    return null;
  }
};

/**
 * 获取某实体的所有行动小记 (来自打卡)
 * @param {string} itemId - 实体ID
 * @returns {Promise<Array>} 行动小记列表（含行动标题）
 */
export const getItemActionLogs = async (itemId) => {
  try {
    const results = await db.getAllAsync(
      `
            SELECT il.*, p.title as habit_title, p.color_type
            FROM item_logs il
            LEFT JOIN plans p ON p.id = il.habit_id
            WHERE il.item_id = ? AND il.habit_id IS NOT NULL
            ORDER BY il.date DESC, il.created_at DESC
        `,
      itemId,
    );
    return results.map((r) => ({
      ...r,
      images: r.images ? JSON.parse(r.images) : [],
    }));
  } catch (e) {
    console.error("getItemActionLogs failed:", e);
    return [];
  }
};

/**
 * 获取某实体的行动累计统计
 * @param {string} itemId - 实体ID
 * @returns {Promise<Object>} { totalCount, unitSums: { km: 152.3, h: 30 } }
 */
export const getItemActionStats = async (itemId) => {
  try {
    const logs = await db.getAllAsync(
      "SELECT value, unit FROM item_logs WHERE item_id = ? AND habit_id IS NOT NULL",
      itemId,
    );
    const totalCount = logs.length;
    const unitSums = {};
    logs.forEach((log) => {
      if (log.value && log.unit) {
        const val = parseFloat(log.value) || 0;
        unitSums[log.unit] = (unitSums[log.unit] || 0) + val;
      }
    });
    return { totalCount, unitSums };
  } catch (e) {
    console.error("getItemActionStats failed:", e);
    return { totalCount: 0, unitSums: {} };
  }
};

export const migrateThoughtToDiary = async (
  id,
  title,
  content,
  date,
  images = [],
  mentionedItemIds = [],
  mentionsDetails = null,
) => {
  const imagesJson = JSON.stringify(images);
  try {
    await db.withTransactionAsync(async () => {
      // 1. Get Thought Creation Date
      const thought = await db.getFirstAsync(
        "SELECT created_at FROM thoughts WHERE id = ?",
        id,
      );
      const createdAt = thought ? thought.created_at : Date.now();

      // 2. Insert into Diaries (Preserve ID)
      await db.runAsync(
        "INSERT INTO diaries (id, title, content, date, images, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        id,
        title,
        content,
        date,
        imagesJson,
        createdAt,
      );

      // 3. Insert Mentions
      for (const itemId of mentionedItemIds) {
        await db.runAsync(
          "INSERT INTO diary_mentions (diary_id, item_id) VALUES (?, ?)",
          id,
          itemId,
        );
      }

      // 4. Delete from Thoughts
      await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);
      await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", id);

      // 5. Update Links (Type Migration & Sync)
      // First, migrate any links where this node was the TARGET
      await db.runAsync(
        "UPDATE links SET target_type = ? WHERE target_id = ?",
        "diary",
        id,
      );

      if (mentionsDetails !== null) {
        // If we have explicit new mentions, use them to RESET source links
        // Delete old source links (from Thought era)
        await db.runAsync("DELETE FROM links WHERE source_id = ?", id);

        // Insert new source links (as Diary)
        for (const m of mentionsDetails) {
          const linkId =
            Date.now().toString() + Math.random().toString(36).substring(2, 6);
          await db.runAsync(
            "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            linkId,
            id,
            "diary",
            m.id,
            m.type || "node",
            Date.now(),
          );
        }
      } else {
        // Fallback: Just migrate existing source links to 'diary' type if no new details provided
        await db.runAsync(
          "UPDATE links SET source_type = ? WHERE source_id = ?",
          "diary",
          id,
        );
      }
    });
    console.log(`[Migration] Successfully migrated thought ${id} to diary.`);
    return true;
  } catch (e) {
    console.error("Error migrating thought to diary:", e);
    return false;
  }
};

/**
 * 打卡时为关联实体记录一次使用（自动调用）
 * @param {string} habitId - 习惯ID
 * @param {string} date - 打卡日期
 */
export const recordItemUseFromHabit = async (habitId, date) => {
  try {
    // 1. 获取习惯关联的所有实体
    const linkedItems = await getHabitLinkedItems(habitId);

    // 2. 为每个实体插入一条使用记录
    for (const item of linkedItems) {
      const logId =
        "il_" +
        Date.now().toString(36) +
        Math.random().toString(36).substring(2, 6);
      const now = Date.now();
      await db.runAsync(
        "INSERT INTO item_logs (id, item_id, action_type, related_id, content, date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        logId,
        item.id,
        "use",
        habitId,
        "来自习惯打卡",
        date,
        now,
      );
    }
    return true;
  } catch (e) {
    console.error("recordItemUseFromHabit failed:", e);
    return false;
  }
};

// --- Link System Helpers ---

export const insertLink = async (
  sourceId,
  sourceType,
  targetId,
  targetType,
) => {
  const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);
  try {
    await db.runAsync(
      "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      id,
      sourceId,
      sourceType,
      targetId,
      targetType,
      Date.now(),
    );
  } catch (e) {
    console.warn("insertLink failed", e);
  }
};

export const getGoalActivityDates = async (goalId) => {
  try {
    // 1. Get Habit Logs for this Goal (via child habits)
    // Only habits (Actions) contribute to activity now
    const habitsResult = await db.getAllAsync(
      `
            SELECT date 
            FROM habit_logs 
            WHERE plan_id IN (SELECT id FROM plans WHERE parent_id = ? AND type='habit')
        `,
      goalId,
    );

    // 2. Formatting
    const allDates = [...habitsResult].map((item) => ({ date: item.date }));
    return allDates;
  } catch (e) {
    console.error("Error getting goal activity dates:", e);
    return [];
  }
};

// --- Data Management Center Getters ---

export const getAllThoughts = async () => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM thoughts ORDER BY created_at DESC",
    );
    return result.map((r) => ({
      ...r,
      images: r.images ? JSON.parse(r.images) : [],
    }));
  } catch (e) {
    console.error("getAllThoughts failed:", e);
    return [];
  }
};

export const getAllItemsRaw = async () => {
  try {
    // Raw fetch without tree structure
    return await db.getAllAsync("SELECT * FROM items ORDER BY created_at DESC");
  } catch (e) {
    console.error("getAllItemsRaw failed:", e);
    return [];
  }
};

export const getAllPlans = async () => {
  try {
    return await db.getAllAsync("SELECT * FROM plans ORDER BY created_at DESC");
  } catch (e) {
    console.error("getAllPlans failed:", e);
    return [];
  }
};

export const getAllStages = async () => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM stages ORDER BY created_at DESC",
    );
  } catch (e) {
    console.error("getAllStages failed:", e);
    return [];
  }
};

// --- Data Center Raw Getters ---

export const getAllCategories = async () => {
  try {
    return await db.getAllAsync("SELECT * FROM categories ORDER BY id ASC");
  } catch (e) {
    return [];
  }
};

export const deleteEntity = async (table, id) => {
  try {
    // Admin Delete - Dangerous but necessary for Data Center
    const validTables = [
      "items",
      "thoughts",
      "plans",
      "stages",
      "habit_logs",
      "thought_logs",
      "links",
      "categories",
      "diaries",
    ];
    if (!validTables.includes(table)) throw new Error("Invalid table");

    await db.runAsync(`DELETE FROM ${table} WHERE id = ?`, id);
    return true;
  } catch (e) {
    console.error(`deleteEntity failed (${table}, ${id}):`, e);
    return false;
  }
};

export const updatePlanSchedule = async (id, scheduleData) => {
  try {
    // 动态构建 SQL，只更新传入的字段，不会覆盖未传入的字段
    const allowedFields = [
      "start_time",
      "end_time",
      "frequency_type",
      "frequency_value",
      "start_date",
      "end_date",
    ];
    const setClauses = [];
    const values = [];

    for (const field of allowedFields) {
      if (scheduleData.hasOwnProperty(field)) {
        setClauses.push(`${field} = ?`);
        values.push(
          scheduleData[field] !== undefined ? scheduleData[field] : null,
        );
      }
    }

    if (setClauses.length === 0) return true; // 没有字段需要更新

    setClauses.push("updated_at = ?");
    values.push(Date.now());
    values.push(id);

    await db.runAsync(
      `UPDATE plans SET ${setClauses.join(", ")} WHERE id = ?`,
      ...values,
    );
    return true;
  } catch (e) {
    console.error("updatePlanSchedule failed:", e);
    return false;
  }
};

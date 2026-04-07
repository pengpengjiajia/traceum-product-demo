import * as SQLite from "expo-sqlite";

// --- 系统架构层级映射 ---
// Level 1: 此生愿景 (Vision/Goal)  -> plans table { type: 'goal' }
// Level 2: 阶段规划 (Stage/Phase)  -> stages table
// Level 3: 个人项目 (Project)      -> plans table { type: 'project', parent_id: goal_id }
// Level 4: 具体行动 (Action)
//    - 日常行动 (Habit)            -> plans table { type: 'habit', parent_id: project_id }
//    - 关键行动 (Milestone)        -> goal_milestones table { plan_id: project_id }

export const db = SQLite.openDatabaseSync("item_tracker.db");

export const initDatabase = async () => {
  try {
    // ══════════════════════════════════════════════════
    // 1. DDL — 全量建表（权威 Schema，含所有已知列）
    // ══════════════════════════════════════════════════
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      -- 实体系统
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        parent_id TEXT,
        subtitle TEXT,
        type TEXT DEFAULT 'single',
        content TEXT,
        images TEXT,
        date TEXT,
        created_at INTEGER,
        display_order INTEGER DEFAULT 0,
        domain TEXT DEFAULT 'warehouse',
        board_id TEXT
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
        updated_at INTEGER,
        dusty_date TEXT,
        display_order INTEGER DEFAULT 0,
        is_pinned INTEGER DEFAULT 0,
        type TEXT DEFAULT 'physical',
        author TEXT,
        link TEXT,
        purchase_reason TEXT,
        expected_value TEXT,
        purchase_tags TEXT,
        expected_tags TEXT,
        cooling_off_date TEXT,
        custom_fields TEXT,
        basic_properties TEXT,
        board_x REAL,
        board_y REAL,
        deleted_at INTEGER DEFAULT NULL
      );

      -- 想法系统
      CREATE TABLE IF NOT EXISTS thoughts (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT,
        content TEXT,
        status TEXT,
        created_at INTEGER,
        updated_at INTEGER,
        color TEXT,
        date TEXT,
        images TEXT,
        type TEXT DEFAULT 'thought',
        parent_id TEXT,
        is_pinned INTEGER DEFAULT 0,
        sort_order INTEGER,
        chapter_id TEXT,
        board_x REAL,
        board_y REAL,
        board_group_id TEXT,
        deleted_at INTEGER DEFAULT NULL
      );

      CREATE TABLE IF NOT EXISTS thought_logs (
        id TEXT PRIMARY KEY NOT NULL,
        thought_id TEXT,
        content TEXT,
        date TEXT,
        images TEXT,
        created_at INTEGER,
        title TEXT
      );

      CREATE TABLE IF NOT EXISTS moment_meta (
        thought_id TEXT PRIMARY KEY NOT NULL,
        action_id TEXT,
        time_point TEXT NOT NULL,
        mood INTEGER,
        date TEXT NOT NULL,
        FOREIGN KEY (thought_id) REFERENCES thoughts(id) ON DELETE CASCADE
      );

      -- 关系图谱
      CREATE TABLE IF NOT EXISTS links (
        id TEXT PRIMARY KEY NOT NULL,
        source_id TEXT NOT NULL,
        source_type TEXT NOT NULL,
        target_id TEXT NOT NULL,
        target_type TEXT NOT NULL,
        link_origin TEXT NOT NULL DEFAULT 'unknown',
        label TEXT,
        created_at INTEGER,
        UNIQUE(source_id, target_id, link_origin)
      );

      -- 规划系统
      CREATE TABLE IF NOT EXISTS plans (
        id TEXT PRIMARY KEY NOT NULL,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT,
        status TEXT DEFAULT 'todo',
        start_date TEXT,
        end_date TEXT,
        created_at INTEGER,
        updated_at INTEGER,
        parent_id TEXT,
        target_value INTEGER DEFAULT 0,
        color_type TEXT DEFAULT 'pure',
        custom_color TEXT,
        stage_id TEXT,
        phase TEXT DEFAULT 'haze',
        unit_template TEXT,
        frequency_type TEXT DEFAULT 'daily',
        frequency_value TEXT,
        start_time TEXT,
        end_time TEXT,
        images TEXT,
        root_text TEXT,
        root_thought_id TEXT,
        root_item_id TEXT,
        farewell_reflection TEXT,
        apple_event_id TEXT,
        apple_reminder_id TEXT,
        location TEXT,
        board_id TEXT,
        board_x REAL,
        board_y REAL,
        board_parent_id TEXT,
        deleted_at INTEGER DEFAULT NULL
      );

      CREATE TABLE IF NOT EXISTS stages (
        id TEXT PRIMARY KEY NOT NULL,
        plan_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT DEFAULT 'future',
        sort_order INTEGER DEFAULT 0,
        start_date TEXT,
        end_date TEXT,
        created_at INTEGER,
        images TEXT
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

      -- 日志系统
      CREATE TABLE IF NOT EXISTS habit_logs (
        id TEXT PRIMARY KEY NOT NULL,
        plan_id TEXT NOT NULL,
        date TEXT NOT NULL,
        created_at INTEGER,
        value TEXT,
        unit TEXT,
        mood INTEGER,
        UNIQUE(plan_id, date)
      );

      CREATE TABLE IF NOT EXISTS plan_logs (
        id TEXT PRIMARY KEY NOT NULL,
        plan_id TEXT NOT NULL,
        content TEXT,
        date TEXT,
        images TEXT,
        created_at INTEGER,
        log_type TEXT DEFAULT 'manual'
      );

      CREATE TABLE IF NOT EXISTS item_logs (
        id TEXT PRIMARY KEY NOT NULL,
        item_id TEXT NOT NULL,
        action_type TEXT,
        related_id TEXT,
        content TEXT,
        date TEXT,
        created_at INTEGER,
        title TEXT,
        value TEXT,
        unit TEXT,
        images TEXT,
        habit_id TEXT
      );

      -- 关联表
      CREATE TABLE IF NOT EXISTS habit_items (
        id TEXT PRIMARY KEY NOT NULL,
        habit_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        created_at INTEGER,
        unit TEXT,
        UNIQUE(habit_id, item_id)
      );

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

      -- 白板系统
      CREATE TABLE IF NOT EXISTS board_groups (
        id TEXT PRIMARY KEY NOT NULL,
        board_id TEXT NOT NULL,
        title TEXT DEFAULT '',
        x REAL DEFAULT 0,
        y REAL DEFAULT 0,
        width REAL DEFAULT 300,
        height REAL DEFAULT 200,
        created_at INTEGER,
        category_id TEXT,
        stage_id TEXT
      );

      CREATE TABLE IF NOT EXISTS board_notes (
        id TEXT PRIMARY KEY NOT NULL,
        board_id TEXT NOT NULL,
        text TEXT DEFAULT '',
        x REAL DEFAULT 0,
        y REAL DEFAULT 0,
        color TEXT DEFAULT 'yellow',
        created_at INTEGER
      );

      -- 配置表
      CREATE TABLE IF NOT EXISTS color_labels (
        key TEXT PRIMARY KEY NOT NULL,
        color TEXT NOT NULL,
        label TEXT NOT NULL,
        sort_order INTEGER DEFAULT 0,
        created_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS tag_weights (
        tag_key TEXT PRIMARY KEY NOT NULL,
        weight REAL DEFAULT 1.0,
        custom_color TEXT,
        custom_label TEXT
      );

      CREATE TABLE IF NOT EXISTS field_templates (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        preset_tags TEXT,
        created_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS detail_templates (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        info_fields TEXT,
        custom_blocks TEXT,
        created_at INTEGER
      );

      -- DEPRECATED: 向后兼容（已迁移至 thoughts + links）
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
    `);

    // ══════════════════════════════════════════════════
    // 2. 性能索引
    // ══════════════════════════════════════════════════
    await db.execAsync(`
      CREATE INDEX IF NOT EXISTS idx_plans_parent      ON plans(parent_id);
      CREATE INDEX IF NOT EXISTS idx_plans_stage       ON plans(stage_id);
      CREATE INDEX IF NOT EXISTS idx_plans_type        ON plans(type);
      CREATE INDEX IF NOT EXISTS idx_stages_plan       ON stages(plan_id);
      CREATE INDEX IF NOT EXISTS idx_items_parent      ON items(parent_id);
      CREATE INDEX IF NOT EXISTS idx_items_category    ON items(category_id);
      CREATE INDEX IF NOT EXISTS idx_focus_plan        ON focus_sessions(plan_id);
      CREATE INDEX IF NOT EXISTS idx_focus_date        ON focus_sessions(plan_id, date);
      CREATE INDEX IF NOT EXISTS idx_moment_date       ON moment_meta(date);
      CREATE INDEX IF NOT EXISTS idx_moment_action     ON moment_meta(action_id);
      CREATE INDEX IF NOT EXISTS idx_links_source      ON links(source_id);
      CREATE INDEX IF NOT EXISTS idx_links_target      ON links(target_id);
      CREATE INDEX IF NOT EXISTS idx_links_source_type ON links(source_id, source_type);
      CREATE INDEX IF NOT EXISTS idx_links_target_type ON links(target_id, target_type);
      CREATE INDEX IF NOT EXISTS idx_links_target_origin ON links(target_id, link_origin);
      CREATE INDEX IF NOT EXISTS idx_links_origin      ON links(link_origin);
      CREATE INDEX IF NOT EXISTS idx_habit_logs_plan_date ON habit_logs(plan_id, date);
      CREATE INDEX IF NOT EXISTS idx_item_logs_item    ON item_logs(item_id);
      CREATE INDEX IF NOT EXISTS idx_thoughts_parent   ON thoughts(parent_id);
      CREATE INDEX IF NOT EXISTS idx_thoughts_type     ON thoughts(type);
      CREATE INDEX IF NOT EXISTS idx_board_groups_board ON board_groups(board_id);
      CREATE INDEX IF NOT EXISTS idx_board_notes_board  ON board_notes(board_id);
      CREATE INDEX IF NOT EXISTS idx_thought_logs_thought ON thought_logs(thought_id);
      CREATE INDEX IF NOT EXISTS idx_habit_items_habit ON habit_items(habit_id);
      CREATE INDEX IF NOT EXISTS idx_habit_items_item  ON habit_items(item_id);
      CREATE INDEX IF NOT EXISTS idx_plan_logs_plan    ON plan_logs(plan_id);
      CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);
      CREATE INDEX IF NOT EXISTS idx_diary_mentions_item ON diary_mentions(item_id);
    `);

    // ══════════════════════════════════════════════════
    // 3. 增量 Schema 迁移（仅保留 DDL 中未包含的列）
    //    对现有开发设备 DB 的向前兼容
    // ══════════════════════════════════════════════════
    const addColumnIfNotExists = async (table, column, definition) => {
      try {
        const result = await db.getAllAsync(`PRAGMA table_info(${table})`);
        if (!result.some((col) => col.name === column)) {
          await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
        }
      } catch (e) { /* 忽略 */ }
    };

    // 软删除字段（开发设备旧 DB 可能缺失）
    await addColumnIfNotExists("thoughts", "deleted_at", "INTEGER DEFAULT NULL");
    await addColumnIfNotExists("items",    "deleted_at", "INTEGER DEFAULT NULL");
    await addColumnIfNotExists("plans",    "deleted_at", "INTEGER DEFAULT NULL");

    // 白板连线端口（DDL 后加，现有设备需要迁移）
    await addColumnIfNotExists("links", "source_port", "TEXT");
    await addColumnIfNotExists("links", "target_port", "TEXT");

    // ══════════════════════════════════════════════════
    // 4. 数据迁移
    // ══════════════════════════════════════════════════

    // 4.1 Diary → Thought 迁移
    try {
      const diaryCount = await db.getFirstAsync("SELECT COUNT(*) as count FROM diaries");
      if (diaryCount && diaryCount.count > 0) {
        const allDiaries = await db.getAllAsync("SELECT * FROM diaries");
        for (const d of allDiaries) {
          const existing = await db.getFirstAsync("SELECT id FROM thoughts WHERE id = ?", d.id);
          if (!existing) {
            await db.runAsync(
              "INSERT INTO thoughts (id, title, content, date, images, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
              d.id, d.title, d.content, d.date, d.images, d.created_at, d.created_at,
            );
          }
        }
        await db.runAsync('UPDATE links SET source_type = "thought" WHERE source_type = "diary"');
        await db.runAsync('UPDATE links SET target_type = "thought" WHERE target_type = "diary"');
        await db.runAsync("DELETE FROM diaries");
      }
    } catch (e) { console.warn("Diary migration:", e); }

    // 4.2 种子数据：字段模板
    try {
      const templateCount = await db.getFirstAsync("SELECT COUNT(*) as count FROM field_templates");
      if (templateCount && templateCount.count === 0) {
        const defaultTags = JSON.stringify([
          "#日常使用", "#提升效率", "#增加幸福感", "#收藏纪念",
          "#冲动消费", "#礼物馈赠", "#替换旧物",
        ]);
        await db.runAsync(
          "INSERT INTO field_templates (id, title, preset_tags, created_at) VALUES (?, ?, ?, ?)",
          "tpl_default_purchase", "购买动机", defaultTags, Date.now(),
        );
      }
    } catch (e) { console.warn("Field template seed:", e); }

    // 4.3 种子数据：详情模板
    try {
      const dtCount = await db.getFirstAsync("SELECT COUNT(*) as count FROM detail_templates");
      if (dtCount && dtCount.count === 0) {
        const now = Date.now();
        const templates = [
          {
            id: "dt_electronics", name: "电子产品",
            info_fields: [{ label: "品牌" }, { label: "型号" }, { label: "序列号" }, { label: "保修期至" }],
            custom_blocks: [{ title: "购买动机", presetTags: ["#日常使用", "#提升效率", "#增加幸福感", "#冲动消费", "#替换旧物"] }],
          },
          {
            id: "dt_fashion", name: "服饰",
            info_fields: [{ label: "品牌" }, { label: "尺码" }, { label: "颜色" }, { label: "材质" }],
            custom_blocks: [
              { title: "购买动机", presetTags: ["#日常使用", "#收藏纪念", "#礼物馈赠", "#冲动消费"] },
              { title: "搭配场景", presetTags: ["#日常通勤", "#正式场合", "#休闲出行", "#运动健身"] },
            ],
          },
          {
            id: "dt_book", name: "书籍",
            info_fields: [{ label: "作者" }, { label: "出版社" }, { label: "ISBN" }],
            custom_blocks: [
              { title: "阅读动机", presetTags: ["#兴趣爱好", "#职业发展", "#朋友推荐", "#畅销榜单", "#经典必读"] },
              { title: "核心收获", presetTags: ["#认知升级", "#方法论", "#灵感启发", "#实用技能"] },
            ],
          },
        ];
        for (const t of templates) {
          await db.runAsync(
            "INSERT INTO detail_templates (id, name, info_fields, custom_blocks, created_at) VALUES (?, ?, ?, ?, ?)",
            t.id, t.name, JSON.stringify(t.info_fields), JSON.stringify(t.custom_blocks), now,
          );
        }
      }
    } catch (e) { console.warn("Detail template seed:", e); }

    // 4.4 模板名称迁移
    try {
      await db.runAsync("DELETE FROM detail_templates WHERE id = 'dt_daily'");
      await db.runAsync("UPDATE detail_templates SET name = '服饰' WHERE id = 'dt_fashion' AND name = '奢侈服饰'");
    } catch (e) { /* 忽略 */ }

    // 4.5 清理冗余打卡小记
    await db.runAsync("DELETE FROM item_logs WHERE action_type IN ('use', 'action_checkin')");

    // 4.6 目标 → 自动创建默认阶段
    const goals = await db.getAllAsync('SELECT * FROM plans WHERE type = "goal"');
    for (const goal of goals) {
      const stagesCount = await db.getFirstAsync("SELECT COUNT(*) as count FROM stages WHERE plan_id = ?", goal.id);
      if (stagesCount.count === 0) {
        const stageId = "stage_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
        const now = Date.now();
        await db.runAsync(
          "INSERT INTO stages (id, plan_id, title, description, status, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
          stageId, goal.id, "第一阶段：启程", goal.content || "", "active", 0, now,
        );
        await db.runAsync(
          'UPDATE plans SET stage_id = ? WHERE parent_id = ? AND type = "project"',
          stageId, goal.id,
        );
      }
    }

    // 4.7 links.target_type: 'plan' → 实际类型 (goal/project/habit)
    try {
      const planLinks = await db.getFirstAsync("SELECT COUNT(*) as count FROM links WHERE target_type = 'plan'");
      if (planLinks && planLinks.count > 0) {
        await db.runAsync(`
          UPDATE links SET target_type = (
            SELECT p.type FROM plans p WHERE p.id = links.target_id
          ) WHERE target_type = 'plan' AND EXISTS (SELECT 1 FROM plans p WHERE p.id = links.target_id)
        `);
      }
      const planSourceLinks = await db.getFirstAsync("SELECT COUNT(*) as count FROM links WHERE source_type = 'plan'");
      if (planSourceLinks && planSourceLinks.count > 0) {
        await db.runAsync(`
          UPDATE links SET source_type = (
            SELECT p.type FROM plans p WHERE p.id = links.source_id
          ) WHERE source_type = 'plan' AND EXISTS (SELECT 1 FROM plans p WHERE p.id = links.source_id)
        `);
      }
    } catch (e) { console.warn("Link type migration:", e); }

    // 4.8 Links UNIQUE 约束升级：(source_id, target_id) → (source_id, target_id, link_origin)
    try {
      const tableInfo = await db.getFirstAsync("SELECT sql FROM sqlite_master WHERE type='table' AND name='links'");
      if (tableInfo && tableInfo.sql && !tableInfo.sql.includes('link_origin')) {
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS links_new (
            id TEXT PRIMARY KEY NOT NULL,
            source_id TEXT, source_type TEXT, target_id TEXT, target_type TEXT,
            link_origin TEXT DEFAULT "mention", label TEXT, created_at INTEGER,
            UNIQUE(source_id, target_id, link_origin)
          );
          INSERT OR IGNORE INTO links_new SELECT id, source_id, source_type, target_id, target_type, link_origin, label, created_at FROM links;
          DROP TABLE links;
          ALTER TABLE links_new RENAME TO links;
        `);
      }
    } catch (e) { console.warn("Links UNIQUE migration:", e); }

    // 4.9 Links 脏数据清洗
    try {
      await db.runAsync(`UPDATE links SET target_type = 'item', link_origin = 'manual' WHERE target_type = 'item_manual'`);
      await db.runAsync(`
        UPDATE links SET link_origin = 'upgrade'
        WHERE source_type IN ('plan', 'habit', 'project', 'goal')
          AND target_type IN ('plan', 'habit', 'project', 'goal')
          AND link_origin = 'mention'
      `);
    } catch (e) { console.warn("Links data cleanup:", e); }

    // 4.10 孤儿想法修复
    try {
      await db.runAsync(`
        UPDATE thoughts SET parent_id = NULL
        WHERE parent_id IS NOT NULL AND parent_id != '' AND type = 'thought'
          AND parent_id NOT IN (SELECT id FROM thoughts)
          AND parent_id NOT IN (SELECT id FROM categories)
      `);
    } catch (e) { console.warn("revertOrphanedThoughts:", e); }

    // 4.11 清理开发遗留脏数据（无标题、无题、.）
    try {
      const invalidCond = "TRIM(IFNULL(title, '')) = '' OR title = '无题' OR title = '.'";
      const invalidCatCond = `(${invalidCond}) AND id != 'cat_thought_uncategorized' AND id != 'cat_thought_diary'`;
      await db.runAsync(`UPDATE thoughts SET deleted_at = 1 WHERE deleted_at IS NULL AND (${invalidCond})`);
      await db.runAsync(`UPDATE items SET deleted_at = 1 WHERE deleted_at IS NULL AND (${invalidCond})`);
      await db.runAsync(`UPDATE plans SET deleted_at = 1 WHERE deleted_at IS NULL AND (${invalidCond})`);
      await db.runAsync(`DELETE FROM categories WHERE ${invalidCatCond}`);
      await db.runAsync(`DELETE FROM stages WHERE ${invalidCond}`);
    } catch (e) { console.warn("purgeLegacyDirtyData:", e); }

    // 4.12 Seed: cat_thought_uncategorized
    try {
      const uncatExists = await db.getFirstAsync(`SELECT id FROM categories WHERE id = 'cat_thought_uncategorized'`);
      if (!uncatExists) {
        await db.runAsync(
          `INSERT INTO categories (id, title, type, domain, display_order) VALUES ('cat_thought_uncategorized', '未分类', 'single', 'thought', -1)`
        );
      }
    } catch (e) { console.warn("seed cat_thought_uncategorized:", e); }

    // 4.13 迁移：旧 parent_id='__all__' → cat_thought_uncategorized
    try {
      const legacySubCats = await db.getFirstAsync(`SELECT COUNT(*) as cnt FROM categories WHERE parent_id = '__all__'`);
      if (legacySubCats?.cnt > 0) {
        await db.runAsync(`UPDATE categories SET parent_id = 'cat_thought_uncategorized' WHERE parent_id = '__all__'`);
      }
      const legacyThoughts = await db.getFirstAsync(`SELECT COUNT(*) as cnt FROM thoughts WHERE parent_id = '__all__'`);
      if (legacyThoughts?.cnt > 0) {
        await db.runAsync(`UPDATE thoughts SET parent_id = 'cat_thought_uncategorized' WHERE parent_id = '__all__'`);
      }
    } catch (e) { console.warn("migrate __all__:", e); }

    // 4.14 迁移：散落想法（parent_id IS NULL）→ cat_thought_uncategorized
    try {
      const looseThoughts = await db.getFirstAsync(
        `SELECT COUNT(*) as cnt FROM thoughts WHERE (parent_id IS NULL OR parent_id = '') AND type = 'thought' AND deleted_at IS NULL`
      );
      if (looseThoughts?.cnt > 0) {
        await db.runAsync(
          `UPDATE thoughts SET parent_id = 'cat_thought_uncategorized' WHERE (parent_id IS NULL OR parent_id = '') AND type = 'thought' AND deleted_at IS NULL`
        );
      }
    } catch (e) { console.warn("migrate loose thoughts:", e); }

    // 4.15 Seed: cat_warehouse_uncategorized + 散落实体迁移
    try {
      const warehouseUncatExists = await db.getFirstAsync(`SELECT id FROM categories WHERE id = 'cat_warehouse_uncategorized'`);
      if (!warehouseUncatExists) {
        await db.runAsync(
          `INSERT OR IGNORE INTO categories (id, title, type, domain, display_order) VALUES ('cat_warehouse_uncategorized', '未分类', 'single', 'warehouse', -1)`
        );
      }
      const looseItems = await db.getFirstAsync(
        `SELECT COUNT(*) as cnt FROM items WHERE category_id IS NULL AND deleted_at IS NULL AND parent_id IS NULL`
      );
      if (looseItems?.cnt > 0) {
        await db.runAsync(
          `UPDATE items SET category_id = 'cat_warehouse_uncategorized' WHERE category_id IS NULL AND deleted_at IS NULL AND parent_id IS NULL`
        );
      }
    } catch (e) { console.warn("seed cat_warehouse_uncategorized:", e); }

    // 4.16 Seed: cat_thought_diary + 旧日记堆迁移
    try {
      const diaryExists = await db.getFirstAsync(`SELECT id FROM categories WHERE id = 'cat_thought_diary'`);
      if (!diaryExists) {
        const oldPile = await db.getFirstAsync(
          `SELECT id, title FROM thoughts WHERE type = 'pile' AND status = '__diary_pile__' AND deleted_at IS NULL LIMIT 1`
        );
        const diaryTitle = oldPile?.title || '日记本';
        await db.runAsync(
          `INSERT INTO categories (id, title, type, domain, display_order) VALUES ('cat_thought_diary', ?, 'single', 'thought', 9999)`,
          diaryTitle
        );
        if (oldPile) {
          const subPiles = await db.getAllAsync(
            `SELECT id, title FROM thoughts WHERE type = 'pile' AND parent_id = ? AND deleted_at IS NULL ORDER BY created_at ASC`,
            oldPile.id
          );
          const subPileIdMap = {};
          for (let i = 0; i < subPiles.length; i++) {
            const sp = subPiles[i];
            const newCatId = 'cat_diary_sub_' + sp.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 16);
            await db.runAsync(
              `INSERT OR IGNORE INTO categories (id, title, type, domain, parent_id, display_order) VALUES (?, ?, 'single', 'thought', 'cat_thought_diary', ?)`,
              newCatId, sp.title || '日记', i
            );
            subPileIdMap[sp.id] = newCatId;
          }
          await db.runAsync(
            `UPDATE thoughts SET parent_id = 'cat_thought_diary' WHERE parent_id = ? AND type != 'pile' AND deleted_at IS NULL`,
            oldPile.id
          );
          for (const [oldId, newId] of Object.entries(subPileIdMap)) {
            await db.runAsync(
              `UPDATE thoughts SET parent_id = ? WHERE parent_id = ? AND type != 'pile' AND deleted_at IS NULL`,
              newId, oldId
            );
            await db.runAsync(`UPDATE thoughts SET deleted_at = 1 WHERE id = ?`, oldId);
          }
          await db.runAsync(`UPDATE thoughts SET deleted_at = 1 WHERE id = ?`, oldPile.id);
        }
      }
    } catch (e) { console.warn("seed cat_thought_diary:", e); }

    // ══════════════════════════════════════════════════
    // 5. 回收站：30 天自动硬删除
    // ══════════════════════════════════════════════════
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    try {
      // 想法级联清理
      const expiredThoughts = await db.getAllAsync(
        'SELECT id FROM thoughts WHERE deleted_at IS NOT NULL AND deleted_at < ?', cutoff
      );
      for (const t of expiredThoughts) {
        await db.runAsync('DELETE FROM board_groups WHERE board_id = ?', t.id);
        await db.runAsync('DELETE FROM board_notes WHERE board_id = ?', t.id);
        await db.runAsync('DELETE FROM thought_logs WHERE thought_id = ?', t.id);
        await db.runAsync('DELETE FROM moment_meta WHERE thought_id = ?', t.id);
        await db.runAsync('DELETE FROM links WHERE source_id = ? OR target_id = ?', t.id, t.id);
        const children = await db.getAllAsync('SELECT id FROM thoughts WHERE parent_id = ?', t.id);
        for (const c of children) {
          await db.runAsync('DELETE FROM thought_logs WHERE thought_id = ?', c.id);
          await db.runAsync('DELETE FROM moment_meta WHERE thought_id = ?', c.id);
          await db.runAsync('DELETE FROM links WHERE source_id = ? OR target_id = ?', c.id, c.id);
        }
        await db.runAsync('DELETE FROM thoughts WHERE parent_id = ?', t.id);
        await db.runAsync('DELETE FROM thoughts WHERE id = ?', t.id);
      }
      // 实体级联清理
      const expiredItems = await db.getAllAsync(
        'SELECT id FROM items WHERE deleted_at IS NOT NULL AND deleted_at < ?', cutoff
      );
      for (const i of expiredItems) {
        await db.runAsync('DELETE FROM links WHERE source_id = ? OR target_id = ?', i.id, i.id);
        await db.runAsync('DELETE FROM habit_items WHERE item_id = ?', i.id);
        await db.runAsync('DELETE FROM item_logs WHERE item_id = ?', i.id);
        await db.runAsync('DELETE FROM diary_mentions WHERE item_id = ?', i.id);
        await db.runAsync('DELETE FROM items WHERE parent_id = ?', i.id);
        await db.runAsync('DELETE FROM items WHERE id = ?', i.id);
      }
      // 计划级联清理
      const expiredPlans = await db.getAllAsync(
        'SELECT id FROM plans WHERE deleted_at IS NOT NULL AND deleted_at < ?', cutoff
      );
      for (const p of expiredPlans) {
        await db.runAsync('DELETE FROM habit_logs WHERE plan_id = ?', p.id);
        await db.runAsync('DELETE FROM plan_logs WHERE plan_id = ?', p.id);
        await db.runAsync('DELETE FROM focus_sessions WHERE plan_id = ?', p.id);
        await db.runAsync('DELETE FROM habit_items WHERE habit_id = ?', p.id);
        await db.runAsync('DELETE FROM goal_milestones WHERE plan_id = ?', p.id);
        await db.runAsync('DELETE FROM stages WHERE plan_id = ?', p.id);
        await db.runAsync('DELETE FROM item_logs WHERE related_id = ?', p.id);
        await db.runAsync('DELETE FROM links WHERE source_id = ? OR target_id = ?', p.id, p.id);
        const childPlans = await db.getAllAsync('SELECT id FROM plans WHERE parent_id = ?', p.id);
        for (const cp of childPlans) {
          await db.runAsync('DELETE FROM habit_logs WHERE plan_id = ?', cp.id);
          await db.runAsync('DELETE FROM plan_logs WHERE plan_id = ?', cp.id);
          await db.runAsync('DELETE FROM focus_sessions WHERE plan_id = ?', cp.id);
          await db.runAsync('DELETE FROM habit_items WHERE habit_id = ?', cp.id);
          await db.runAsync('DELETE FROM links WHERE source_id = ? OR target_id = ?', cp.id, cp.id);
          await db.runAsync('DELETE FROM plans WHERE id = ?', cp.id);
        }
        await db.runAsync('DELETE FROM plans WHERE id = ?', p.id);
      }
    } catch (e) { console.warn("recycleBin autoCleanup:", e); }

  } catch (e) {
    console.error("Database initialization failed:", e);
    console.error(e.stack);
  }
};

export const seedDatabase = async () => {
  const cats = await db.getAllAsync("SELECT * FROM categories");
  if (cats.length === 0) {
    const catId = "c1";
    await db.runAsync(
      "INSERT INTO categories (id, title, type) VALUES (?, ?, ?)",
      catId, "我的实体", "single",
    );
    await db.runAsync(
      `INSERT INTO items (id, category_id, title, status, created_at) VALUES (?, ?, ?, ?, ?)`,
      "1", catId, "iPhone 13", "正在使用", Date.now(),
    );
    return true;
  }
  return false;
};

import { addColumnIfNotExists } from "./addColumnIfNotExists";
import { runOnceMigration } from "./migrationGuards";

export const runCoreMigrations = async ({ db, planningBoardId }) => {
  await addColumnIfNotExists(db, "thoughts", "deleted_at", "INTEGER DEFAULT NULL");
  await addColumnIfNotExists(db, "thoughts", "tag_label", "TEXT");
  await addColumnIfNotExists(db, "items", "deleted_at", "INTEGER DEFAULT NULL");
  await addColumnIfNotExists(db, "plans", "deleted_at", "INTEGER DEFAULT NULL");
  await addColumnIfNotExists(db, "items", "uncategorized_since", "INTEGER");
  await addColumnIfNotExists(db, "links", "source_port", "TEXT");
  await addColumnIfNotExists(db, "links", "target_port", "TEXT");
  await addColumnIfNotExists(db, "stages", "sort_order", "INTEGER DEFAULT 0");
  await addColumnIfNotExists(db, "stages", "start_date", "TEXT");
  await addColumnIfNotExists(db, "stages", "end_date", "TEXT");
  await addColumnIfNotExists(db, "stages", "images", "TEXT");

  try {
    await runOnceMigration(db, "20260425_backfill_thought_tag_labels", async () => {
      const rows = await db.getAllAsync(
        "SELECT id, color FROM thoughts WHERE tag_label IS NULL AND color LIKE 'custom|%|%'",
      );
      for (const row of rows) {
        const parts = String(row.color || "").split("|");
        const tagLabel = parts.slice(2).join("|").trim();
        if (tagLabel) {
          await db.runAsync("UPDATE thoughts SET tag_label = ? WHERE id = ?", tagLabel, row.id);
        }
      }
    });
  } catch (error) {
    console.warn("backfill thought tag labels:", error);
  }

  try {
    const diaryCount = await db.getFirstAsync("SELECT COUNT(*) as count FROM diaries");
    if (diaryCount && diaryCount.count > 0) {
      const allDiaries = await db.getAllAsync("SELECT * FROM diaries");
      for (const diary of allDiaries) {
        const existing = await db.getFirstAsync(
          "SELECT id FROM thoughts WHERE id = ?",
          diary.id,
        );
        if (!existing) {
          await db.runAsync(
            "INSERT INTO thoughts (id, title, content, date, images, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            diary.id,
            diary.title,
            diary.content,
            diary.date,
            diary.images,
            diary.created_at,
            diary.created_at,
          );
        }
      }
      await db.runAsync(
        'UPDATE links SET source_type = "thought" WHERE source_type = "diary"',
      );
      await db.runAsync(
        'UPDATE links SET target_type = "thought" WHERE target_type = "diary"',
      );
      await db.runAsync("DELETE FROM diaries");
    }
  } catch (error) {
    console.warn("Diary migration:", error);
  }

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
  } catch (error) {
    console.warn("Field template seed:", error);
  }

  try {
    const detailTemplateCount = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM detail_templates",
    );
    if (detailTemplateCount && detailTemplateCount.count === 0) {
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
              presetTags: ["#日常使用", "#收藏纪念", "#礼物馈赠", "#冲动消费"],
            },
            {
              title: "搭配场景",
              presetTags: ["#日常通勤", "#正式场合", "#休闲出行", "#运动健身"],
            },
          ],
        },
        {
          id: "dt_book",
          name: "书籍",
          info_fields: [{ label: "作者" }, { label: "出版社" }, { label: "ISBN" }],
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

      for (const template of templates) {
        await db.runAsync(
          "INSERT INTO detail_templates (id, name, info_fields, custom_blocks, created_at) VALUES (?, ?, ?, ?, ?)",
          template.id,
          template.name,
          JSON.stringify(template.info_fields),
          JSON.stringify(template.custom_blocks),
          now,
        );
      }
    }
  } catch (error) {
    console.warn("Detail template seed:", error);
  }

  try {
    await db.runAsync("DELETE FROM detail_templates WHERE id = 'dt_daily'");
    await db.runAsync(
      "UPDATE detail_templates SET name = '服饰' WHERE id = 'dt_fashion' AND name = '奢侈服饰'",
    );
  } catch (_error) {
    // Ignore local migration drift.
  }

  await runOnceMigration(
    db,
    "20260425_prune_legacy_item_checkin_logs",
    async () => {
      await db.runAsync(
        "DELETE FROM item_logs WHERE action_type IN ('use', 'action_checkin')",
      );
    },
  );

  const goals = await db.getAllAsync('SELECT * FROM plans WHERE type = "goal"');
  for (const goal of goals) {
    const stagesCount = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM stages WHERE plan_id = ?",
      goal.id,
    );
    if (stagesCount.count === 0) {
      const stageId =
        "stage_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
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
      await db.runAsync(
        'UPDATE plans SET stage_id = ? WHERE parent_id = ? AND type = "project"',
        stageId,
        goal.id,
      );
    }
  }

  try {
    const planLinks = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM links WHERE target_type = 'plan'",
    );
    if (planLinks && planLinks.count > 0) {
      await db.runAsync(`
        UPDATE links SET target_type = (
          SELECT p.type FROM plans p WHERE p.id = links.target_id
        ) WHERE target_type = 'plan' AND EXISTS (SELECT 1 FROM plans p WHERE p.id = links.target_id)
      `);
    }

    const planSourceLinks = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM links WHERE source_type = 'plan'",
    );
    if (planSourceLinks && planSourceLinks.count > 0) {
      await db.runAsync(`
        UPDATE links SET source_type = (
          SELECT p.type FROM plans p WHERE p.id = links.source_id
        ) WHERE source_type = 'plan' AND EXISTS (SELECT 1 FROM plans p WHERE p.id = links.source_id)
      `);
    }
  } catch (error) {
    console.warn("Link type migration:", error);
  }

  try {
    const tableInfo = await db.getFirstAsync(
      "SELECT sql FROM sqlite_master WHERE type='table' AND name='links'",
    );
    if (tableInfo && tableInfo.sql && !tableInfo.sql.includes("link_origin")) {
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
  } catch (error) {
    console.warn("Links UNIQUE migration:", error);
  }

  try {
    await db.runAsync(
      "UPDATE links SET target_type = 'item', link_origin = 'manual' WHERE target_type = 'item_manual'",
    );
    await db.runAsync(`
      UPDATE links SET link_origin = 'upgrade'
      WHERE source_type IN ('plan', 'habit', 'project', 'goal')
        AND target_type IN ('plan', 'habit', 'project', 'goal')
        AND link_origin = 'mention'
    `);
  } catch (error) {
    console.warn("Links data cleanup:", error);
  }

  try {
    await db.runAsync("UPDATE thoughts SET type = 'pile' WHERE type = 'booklet'");
  } catch (error) {
    console.warn("normalize legacy booklet thoughts:", error);
  }

  try {
    await db.runAsync(`
      UPDATE thoughts SET parent_id = NULL
      WHERE parent_id IS NOT NULL AND parent_id != '' AND type = 'thought'
        AND parent_id NOT IN (SELECT id FROM thoughts)
        AND parent_id NOT IN (SELECT id FROM categories)
    `);
  } catch (error) {
    console.warn("revertOrphanedThoughts:", error);
  }

  try {
    await runOnceMigration(db, "20260425_purge_legacy_dirty_rows", async () => {
      const invalidCond =
        "TRIM(IFNULL(title, '')) = '' OR title = '无题' OR title = '.'";
      const invalidCatCond = `(${invalidCond}) AND id != 'cat_thought_uncategorized' AND id != 'cat_thought_diary'`;
      await db.runAsync(
        `UPDATE thoughts SET deleted_at = 1 WHERE deleted_at IS NULL AND (${invalidCond})`,
      );
      await db.runAsync(
        `UPDATE items SET deleted_at = 1 WHERE deleted_at IS NULL AND (${invalidCond})`,
      );
      await db.runAsync(
        `UPDATE plans SET deleted_at = 1 WHERE deleted_at IS NULL AND (${invalidCond})`,
      );
      await db.runAsync(`DELETE FROM categories WHERE ${invalidCatCond}`);
      await db.runAsync(`DELETE FROM stages WHERE ${invalidCond}`);
    });
  } catch (error) {
    console.warn("purgeLegacyDirtyData:", error);
  }

  try {
    const uncatExists = await db.getFirstAsync(
      "SELECT id FROM categories WHERE id = 'cat_thought_uncategorized'",
    );
    if (!uncatExists) {
      await db.runAsync(
        "INSERT INTO categories (id, title, type, domain, display_order) VALUES ('cat_thought_uncategorized', '未分类', 'single', 'thought', -1)",
      );
    }
  } catch (error) {
    console.warn("seed cat_thought_uncategorized:", error);
  }

  try {
    const legacySubCats = await db.getFirstAsync(
      "SELECT COUNT(*) as cnt FROM categories WHERE parent_id = '__all__'",
    );
    if (legacySubCats?.cnt > 0) {
      await db.runAsync(
        "UPDATE categories SET parent_id = 'cat_thought_uncategorized' WHERE parent_id = '__all__'",
      );
    }

    const legacyThoughts = await db.getFirstAsync(
      "SELECT COUNT(*) as cnt FROM thoughts WHERE parent_id = '__all__'",
    );
    if (legacyThoughts?.cnt > 0) {
      await db.runAsync(
        "UPDATE thoughts SET parent_id = 'cat_thought_uncategorized' WHERE parent_id = '__all__'",
      );
    }
  } catch (error) {
    console.warn("migrate __all__:", error);
  }

  try {
    const looseThoughts = await db.getFirstAsync(
      "SELECT COUNT(*) as cnt FROM thoughts WHERE (parent_id IS NULL OR parent_id = '') AND type = 'thought' AND deleted_at IS NULL",
    );
    if (looseThoughts?.cnt > 0) {
      await db.runAsync(
        "UPDATE thoughts SET parent_id = 'cat_thought_uncategorized' WHERE (parent_id IS NULL OR parent_id = '') AND type = 'thought' AND deleted_at IS NULL",
      );
    }
  } catch (error) {
    console.warn("migrate loose thoughts:", error);
  }

  try {
    const warehouseUncatExists = await db.getFirstAsync(
      "SELECT id FROM categories WHERE id = 'cat_warehouse_uncategorized'",
    );
    if (!warehouseUncatExists) {
      await db.runAsync(
        "INSERT OR IGNORE INTO categories (id, title, type, domain, display_order) VALUES ('cat_warehouse_uncategorized', '未分类', 'single', 'warehouse', -1)",
      );
    }

    const looseItems = await db.getFirstAsync(
      "SELECT COUNT(*) as cnt FROM items WHERE category_id IS NULL AND deleted_at IS NULL AND parent_id IS NULL",
    );
    if (looseItems?.cnt > 0) {
      await db.runAsync(
        `UPDATE items
         SET category_id = 'cat_warehouse_uncategorized',
             uncategorized_since = COALESCE(uncategorized_since, created_at, ?)
         WHERE category_id IS NULL AND deleted_at IS NULL AND parent_id IS NULL`,
        Date.now(),
      );
    }

    await db.runAsync(
      `UPDATE items
       SET uncategorized_since = COALESCE(uncategorized_since, created_at, ?)
       WHERE deleted_at IS NULL
         AND parent_id IS NULL
         AND category_id = 'cat_warehouse_uncategorized'`,
      Date.now(),
    );
  } catch (error) {
    console.warn("seed cat_warehouse_uncategorized:", error);
  }

  try {
    const diaryExists = await db.getFirstAsync(
      "SELECT id FROM categories WHERE id = 'cat_thought_diary'",
    );
    if (!diaryExists) {
      const oldPile = await db.getFirstAsync(
        "SELECT id, title FROM thoughts WHERE type = 'pile' AND status = '__diary_pile__' AND deleted_at IS NULL LIMIT 1",
      );
      const diaryTitle = oldPile?.title || "日记本";
      await db.runAsync(
        "INSERT INTO categories (id, title, type, domain, display_order) VALUES ('cat_thought_diary', ?, 'single', 'thought', 9999)",
        diaryTitle,
      );
      if (oldPile) {
        const subPiles = await db.getAllAsync(
          "SELECT id, title FROM thoughts WHERE type = 'pile' AND parent_id = ? AND deleted_at IS NULL ORDER BY created_at ASC",
          oldPile.id,
        );
        const subPileIdMap = {};

        for (let i = 0; i < subPiles.length; i++) {
          const subPile = subPiles[i];
          const newCatId =
            "cat_diary_sub_" + subPile.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 16);
          await db.runAsync(
            "INSERT OR IGNORE INTO categories (id, title, type, domain, parent_id, display_order) VALUES (?, ?, 'single', 'thought', 'cat_thought_diary', ?)",
            newCatId,
            subPile.title || "日记",
            i,
          );
          subPileIdMap[subPile.id] = newCatId;
        }

        await db.runAsync(
          "UPDATE thoughts SET parent_id = 'cat_thought_diary' WHERE parent_id = ? AND type != 'pile' AND deleted_at IS NULL",
          oldPile.id,
        );

        for (const [oldId, newId] of Object.entries(subPileIdMap)) {
          await db.runAsync(
            "UPDATE thoughts SET parent_id = ? WHERE parent_id = ? AND type != 'pile' AND deleted_at IS NULL",
            newId,
            oldId,
          );
          await db.runAsync("UPDATE thoughts SET deleted_at = 1 WHERE id = ?", oldId);
        }

        await db.runAsync("UPDATE thoughts SET deleted_at = 1 WHERE id = ?", oldPile.id);
      }
    }
  } catch (error) {
    console.warn("seed cat_thought_diary:", error);
  }

  try {
    await db.runAsync(
      `INSERT OR IGNORE INTO planning_board_items (board_id, plan_id, x, y, created_at, updated_at)
       SELECT ?, p.id, p.board_x, p.board_y,
              COALESCE(p.created_at, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
              COALESCE(p.updated_at, p.created_at, CAST(strftime('%s', 'now') AS INTEGER) * 1000)
         FROM plans p
        WHERE (p.board_parent_id IS NULL OR p.board_parent_id = '')
          AND p.type IN ('goal', 'project')
          AND p.board_x IS NOT NULL
          AND p.board_y IS NOT NULL
          AND p.deleted_at IS NULL`,
      planningBoardId,
    );
  } catch (error) {
    console.warn("planning projection migration:", error);
  }
};

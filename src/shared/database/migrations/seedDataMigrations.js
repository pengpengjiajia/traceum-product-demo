export const seedDefaultTemplates = async (db) => {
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
};

export const ensureThoughtUncategorizedCategory = async (db) => {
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
};

export const migrateLegacyAllCategoryRefs = async (db) => {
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
};

export const migrateLooseThoughtsToUncategorized = async (db) => {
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
};

export const ensureWarehouseUncategorizedCategory = async (db) => {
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
};

export const ensureDiaryCategory = async (db) => {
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
};

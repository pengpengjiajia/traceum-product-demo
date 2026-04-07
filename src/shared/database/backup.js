import { db, initDatabase } from "./core";
import * as FileSystem from "expo-file-system/legacy";

// 导入时需要的列检查辅助函数（与 core.js initDatabase 内部逻辑一致）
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

export const exportDataAsJSON = async () => {
  try {
    const categories = await db.getAllAsync("SELECT * FROM categories");
    const items = await db.getAllAsync("SELECT * FROM items");
    const diaries = await db.getAllAsync("SELECT * FROM diaries");
    const diaryMentions = await db.getAllAsync("SELECT * FROM diary_mentions");
    const thoughts = await db.getAllAsync("SELECT * FROM thoughts");
    const thoughtLogs = await db.getAllAsync("SELECT * FROM thought_logs");
    const plans = await db.getAllAsync("SELECT * FROM plans");
    const links = await db.getAllAsync("SELECT * FROM links");
    const habitLogs = await db.getAllAsync("SELECT * FROM habit_logs");
    const itemLogs = await db.getAllAsync("SELECT * FROM item_logs");
    const stages = await db.getAllAsync("SELECT * FROM stages");
    const habitItems = await db.getAllAsync("SELECT * FROM habit_items");
    const planLogs = await db.getAllAsync("SELECT * FROM plan_logs");
    const fieldTemplates = await db.getAllAsync("SELECT * FROM field_templates");
    const detailTemplates = await db.getAllAsync("SELECT * FROM detail_templates");
    const focusSessions = await db.getAllAsync("SELECT * FROM focus_sessions");
    const momentMeta = await db.getAllAsync("SELECT * FROM moment_meta");
    const colorLabels = await db.getAllAsync("SELECT * FROM color_labels");
    const tagWeights = await db.getAllAsync("SELECT * FROM tag_weights");
    const boardGroups = await db.getAllAsync("SELECT * FROM board_groups");
    const boardNotes = await db.getAllAsync("SELECT * FROM board_notes");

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
        } catch (e) { }
      }
    });

    // Thoughts
    thoughts.forEach((t) => {
      if (t.images) {
        try {
          JSON.parse(t.images).forEach((u) => allImageUris.add(u));
        } catch (e) { }
      }
    });

    // Plans
    plans.forEach((p) => {
      if (p.images) {
        try {
          JSON.parse(p.images).forEach((u) => allImageUris.add(u));
        } catch (e) { }
      }
    });

    // Stages
    stages.forEach((s) => {
      if (s.images) {
        try {
          JSON.parse(s.images).forEach((u) => allImageUris.add(u));
        } catch (e) { }
      }
    });

    // Logs
    planLogs.forEach((l) => {
      if (l.images) {
        try {
          JSON.parse(l.images).forEach((u) => allImageUris.add(u));
        } catch (e) { }
      }
    });

    // Diaries
    diaries.forEach((d) => {
      if (d.images) {
        try {
          const imgs = JSON.parse(d.images);
          if (Array.isArray(imgs)) imgs.forEach((uri) => allImageUris.add(uri));
        } catch (e) { }
      }
    });

    // ThoughtLogs
    thoughtLogs.forEach((l) => {
      if (l.images) {
        try {
          const imgs = JSON.parse(l.images);
          if (Array.isArray(imgs)) imgs.forEach((uri) => allImageUris.add(uri));
        } catch (e) { }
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
        links,
        habitLogs,
        itemLogs,
        stages,
        habitItems,
        planLogs,
        fieldTemplates,
        detailTemplates,
        focusSessions,
        momentMeta,
        colorLabels,
        tagWeights,
        boardGroups,
        boardNotes,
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
    // 确保所有表存在（新安装 / Dev Build 首次运行时表可能尚未创建）
    await initDatabase();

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
      fieldTemplates = [],
      detailTemplates = [],
      focusSessions = [],
      momentMeta = [],
      colorLabels = [],
      tagWeights = [],
      boardGroups = [],
      boardNotes = [],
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
      } catch (e) { }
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

        "links",
        "habit_logs",
        "stages",
        "item_logs",
        "habit_items",

        "plan_logs",
        "field_templates",
        "detail_templates",
        "focus_sessions",
        "moment_meta",
        "color_labels",
        "tag_weights",
        "board_groups",
        "board_notes",
      ];

      for (const table of tables) {
        try {
          await db.runAsync(`DELETE FROM ${table}`);
        } catch (e) { }
      }

      // 确保 plans 表包含新字段
      await addColumnIfNotExists("plans", "date", "TEXT");
      await addColumnIfNotExists("plans", "images", "TEXT");

      // 4. Insert new data（只插入表中实际存在的列，兼容新旧 schema）
      const tableColumnsCache = {};
      const getTableColumns = async (table) => {
        if (tableColumnsCache[table]) return tableColumnsCache[table];
        const info = await db.getAllAsync(`PRAGMA table_info(${table})`);
        const cols = new Set(info.map((r) => r.name));
        tableColumnsCache[table] = cols;
        return cols;
      };

      const insertBatch = async (table, rows) => {
        if (!rows || rows.length === 0) return;
        const tableCols = await getTableColumns(table);
        // 只保留表中存在的列，丢弃备份里多余的列
        const allKeys = Object.keys(rows[0]);
        const columns = allKeys.filter((k) => tableCols.has(k));
        if (columns.length === 0) return;
        const placeholders = `(${columns.map(() => "?").join(", ")})`;
        const sql = `INSERT OR REPLACE INTO ${table} (${columns.join(", ")}) VALUES ${placeholders}`;

        for (const row of rows) {
          const values = columns.map((c) => row[c] ?? null);
          await db.runAsync(sql, ...values);
        }
      };

      await insertBatch("categories", fixedCategories);
      await insertBatch("items", fixedItems);
      await insertBatch("diaries", fixedDiaries);
      await insertBatch("diary_mentions", diaryMentions);
      await insertBatch("thoughts", fixedThoughts);
      await insertBatch("thought_logs", fixedThoughtLogs);
      await insertBatch("plans", fixedPlans);

      await insertBatch("links", links);
      await insertBatch("habit_logs", habitLogs);
      await insertBatch("stages", fixedStages);
      await insertBatch("item_logs", itemLogs);
      await insertBatch("habit_items", habitItems);

      await insertBatch("plan_logs", fixedPlanLogs);
      await insertBatch("field_templates", fieldTemplates);
      await insertBatch("detail_templates", detailTemplates);
      await insertBatch("focus_sessions", focusSessions);
      await insertBatch("moment_meta", momentMeta);
      await insertBatch("color_labels", colorLabels);
      await insertBatch("tag_weights", tagWeights);
      await insertBatch("board_groups", boardGroups);
      await insertBatch("board_notes", boardNotes);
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

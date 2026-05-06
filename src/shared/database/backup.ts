import { db, initDatabase } from "./core";
import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { persistImageUri } from "@shared/utils/persistImageUris";
import {
  BACKUP_APP_SETTINGS_KEYS,
  BACKUP_CLEAR_ORDER,
  BACKUP_FILE_IMAGE_FIELDS,
  BACKUP_JSON_IMAGE_FIELDS,
  BACKUP_SCHEMA_VERSION,
  BACKUP_TABLES,
} from "./backupSchema";
import { DEFAULT_PLANNING_BOARD_ID } from "./planningProjectionConfig";
import { addColumnIfNotExists } from "./migrations/addColumnIfNotExists";
import { resolveReadableFileUriForBackup } from "./backupImageResolver";
import {
  assertBackupReferentialIntegrity,
  idSetFromRows,
  optionalId,
  sanitizeBackupReferentialIntegrity,
} from "./backupIntegrity";

import type {
  BackupFileExportResult,
  BackupAppSettings,
  BackupPayload,
  BackupPayloadData,
  BackupRow,
  BackupRowsByTable,
  BackupTableName,
} from "./backup.types";
import type { SQLiteBindValue } from "expo-sqlite";

type LegacyBackupPayloadData = Partial<BackupPayloadData> & {
  [key: string]: unknown;
  appSettings?: BackupAppSettings;
  diaries?: BackupRow[];
  diary_mentions?: BackupRow[];
  diaryMentions?: BackupRow[];
  imagesBase64?: Record<string, string>;
};

const backupTables = BACKUP_TABLES as BackupTableName[];
const backupClearOrder = BACKUP_CLEAR_ORDER as BackupTableName[];
const backupAppSettingKeys = BACKUP_APP_SETTINGS_KEYS as string[];
const backupFileImageFields = BACKUP_FILE_IMAGE_FIELDS as Partial<
  Record<BackupTableName, string[]>
>;
const backupJsonImageFields = BACKUP_JSON_IMAGE_FIELDS as Partial<
  Record<BackupTableName, string[]>
>;
const BACKUP_URI_PREFIXES = [
  "file://",
  "content://",
  "ph://",
  "assets-library://",
] as const;
const BACKUP_URI_PATTERN =
  /(?:file|content|ph|assets-library):\/\/[^\s)"'<>]+/g;
const THOUGHT_DIARY_CATEGORY_ID = "cat_thought_diary";
const THOUGHT_UNCATEGORIZED_CATEGORY_ID = "cat_thought_uncategorized";
const LEGACY_TABLE_ALIASES: Partial<Record<BackupTableName, string[]>> = {
  thought_logs: ["thoughtLogs"],
  moment_meta: ["momentMeta"],
  goal_milestones: ["goalMilestones"],
  habit_logs: ["habitLogs"],
  plan_logs: ["planLogs"],
  item_logs: ["itemLogs"],
  habit_items: ["habitItems"],
  focus_sessions: ["focusSessions"],
  board_groups: ["boardGroups"],
  board_notes: ["boardNotes"],
  planning_board_items: ["planningBoardItems"],
  board_thought_items: ["boardThoughtItems"],
  board_item_items: ["boardItemItems"],
  color_labels: ["colorLabels"],
  field_templates: ["fieldTemplates"],
  detail_templates: ["detailTemplates"],
};

const containsBackupUri = (value: string) =>
  BACKUP_URI_PREFIXES.some((prefix) => value.includes(prefix));

const isBackupLocalUri = (uri: string) =>
  BACKUP_URI_PREFIXES.some((prefix) => uri.startsWith(prefix));

const asStringArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.filter((entry): entry is string => typeof entry === "string");
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed)
        ? parsed.filter((entry): entry is string => typeof entry === "string")
        : [];
    } catch {
      return [];
    }
  }

  return [];
};

const toSQLiteBindValue = (value: unknown): SQLiteBindValue => {
  if (value == null) {
    return null;
  }

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    value instanceof Uint8Array
  ) {
    return value;
  }

  return JSON.stringify(value);
};

const loadBackupRowsByTable = async (): Promise<BackupRowsByTable> => {
  const tableEntries = await Promise.all(
    backupTables.map(async (table) => [
      table,
      (await db.getAllAsync(`SELECT * FROM ${table}`)) as BackupRow[],
    ]),
  );
  return Object.fromEntries(tableEntries) as BackupRowsByTable;
};

const collectScalarImageUris = (
  rows: BackupRow[],
  fields: string[],
  allImageUris: Set<string>,
) => {
  rows.forEach((row) => {
    fields.forEach((field) => {
      const value = row?.[field];
      if (typeof value === "string" && value.length > 0) {
        allImageUris.add(value);
      }
    });
  });
};

const collectJsonImageUris = (
  rows: BackupRow[],
  fields: string[],
  allImageUris: Set<string>,
) => {
  rows.forEach((row) => {
    fields.forEach((field) => {
      asStringArray(row?.[field]).forEach((uri) => allImageUris.add(uri));
    });
  });
};

const collectEmbeddedStringUris = (
  rows: BackupRow[],
  allImageUris: Set<string>,
) => {
  rows.forEach((row) => {
    Object.values(row || {}).forEach((value) => {
      if (typeof value !== "string" || !containsBackupUri(value)) {
        return;
      }

      const matches = value.match(BACKUP_URI_PATTERN);
      if (!matches) {
        return;
      }

      matches.forEach((uri) => allImageUris.add(uri));
    });
  });
};

const readBackupTableRows = (
  data: Partial<BackupPayloadData> | null | undefined,
  table: BackupTableName,
): BackupRow[] => {
  const currentRows = data?.[table];
  if (Array.isArray(currentRows)) {
    return currentRows;
  }

  const legacyData = data as LegacyBackupPayloadData | null | undefined;
  const alias = (LEGACY_TABLE_ALIASES[table] || []).find((legacyKey) =>
    Array.isArray(legacyData?.[legacyKey]),
  );
  const aliasRows = alias ? legacyData?.[alias] : null;
  return Array.isArray(aliasRows) ? aliasRows : [];
};

const normalizeBackupRows = (data: Partial<BackupPayloadData> | null | undefined): BackupRowsByTable =>
  Object.fromEntries(
    backupTables.map((table) => [table, readBackupTableRows(data, table)]),
  ) as BackupRowsByTable;
const hasRecognizedBackupTableShape = (data: LegacyBackupPayloadData) =>
  [
    data.diaries,
    data.diary_mentions,
    data.diaryMentions,
    ...backupTables.flatMap((table) => [
      data[table],
      ...(LEGACY_TABLE_ALIASES[table] || []).map((legacyKey) => data[legacyKey]),
    ]),
  ].some(Array.isArray);
const mergeLegacyDiaryRows = (
  rowsByTable: BackupRowsByTable,
  data: LegacyBackupPayloadData,
): BackupRowsByTable => {
  const legacyDiaries = Array.isArray(data.diaries) ? data.diaries : [];
  const legacyDiaryMentions = Array.isArray(data.diary_mentions)
    ? data.diary_mentions
    : Array.isArray(data.diaryMentions)
      ? data.diaryMentions
      : [];

  if (legacyDiaries.length === 0 && legacyDiaryMentions.length === 0) {
    return rowsByTable;
  }

  const categories = [...rowsByTable.categories];
  const categoryIds = idSetFromRows(categories);
  const thoughts = [...rowsByTable.thoughts];
  const links = [...rowsByTable.links];

  const thoughtIds = new Set(thoughts.map((row) => String(row.id)));
  const linkKeys = new Set(
    links.map(
      (row) => `${row.source_id ?? ""}:${row.target_id ?? ""}:${row.link_origin ?? ""}`,
    ),
  );
  const diaryCreatedAtMap = new Map<string, number>();

  if (legacyDiaries.length > 0 && !categoryIds.has(THOUGHT_DIARY_CATEGORY_ID)) {
    categories.push({
      id: THOUGHT_DIARY_CATEGORY_ID,
      title: "日记本",
      parent_id: null,
      type: "single",
      domain: "thought",
      display_order: 9999,
      created_at: Date.now(),
    });
  }

  legacyDiaries.forEach((row) => {
    const id = row?.id != null ? String(row.id) : null;
    if (!id) {
      return;
    }

    const createdAt =
      typeof row.created_at === "number" ? row.created_at : Date.now();
    diaryCreatedAtMap.set(id, createdAt);

    if (thoughtIds.has(id)) {
      return;
    }

    thoughts.push({
      id,
      title: row.title ?? null,
      content: row.content ?? null,
      status: "seed",
      created_at: createdAt,
      updated_at: createdAt,
      color: null,
      tag_label: null,
      date: row.date ?? null,
      images: row.images ?? JSON.stringify([]),
      type: "thought",
      parent_id: THOUGHT_DIARY_CATEGORY_ID,
      is_pinned: 0,
      deleted_at: null,
    });
    thoughtIds.add(id);
  });

  legacyDiaryMentions.forEach((row) => {
    const diaryId = row?.diary_id != null ? String(row.diary_id) : null;
    const itemId = row?.item_id != null ? String(row.item_id) : null;
    if (!diaryId || !itemId) {
      return;
    }

    const linkKey = `${diaryId}:${itemId}:mention`;
    if (linkKeys.has(linkKey)) {
      return;
    }

    links.push({
      id: `legacy_diary_${diaryId}_${itemId}`.slice(0, 120),
      source_id: diaryId,
      source_type: "thought",
      target_id: itemId,
      target_type: "item",
      link_origin: "mention",
      created_at: diaryCreatedAtMap.get(diaryId) ?? Date.now(),
    });
    linkKeys.add(linkKey);
  });

  return {
    ...rowsByTable,
    categories,
    thoughts,
    links,
  };
};

const rewriteScalarUriFields = (
  rows: BackupRow[],
  fields: string[],
  fixUri: (uri: string) => string,
) =>
  rows.map((row) => {
    const nextRow = { ...row };
    fields.forEach((field) => {
      const value = nextRow[field];
      if (typeof value === "string" && value.length > 0) {
        nextRow[field] = fixUri(value);
      }
    });
    return nextRow;
  });

const rewriteJsonUriFields = (
  rows: BackupRow[],
  fields: string[],
  fixUriList: (value: unknown) => string,
) =>
  rows.map((row) => {
    const nextRow = { ...row };
    fields.forEach((field) => {
      if (nextRow[field]) {
        nextRow[field] = fixUriList(nextRow[field]);
      }
    });
    return nextRow;
  });

const replaceUriReferencesInString = (
  value: string,
  uriReplacementMap: Record<string, string>,
) => {
  if (!containsBackupUri(value)) {
    return value;
  }

  let nextValue = value;
  Object.entries(uriReplacementMap).forEach(([oldUri, newUri]) => {
    if (nextValue.includes(oldUri)) {
      nextValue = nextValue.split(oldUri).join(newUri);
    }
  });
  return nextValue;
};

const rewriteEmbeddedStringUris = (
  rows: BackupRow[],
  uriReplacementMap: Record<string, string>,
) =>
  rows.map((row) => {
    const nextRow = { ...row };
    Object.entries(nextRow).forEach(([field, value]) => {
      if (typeof value === "string" && value.includes("file://")) {
        nextRow[field] = replaceUriReferencesInString(value, uriReplacementMap);
      }
    });
    return nextRow;
  });

const deriveLegacyPlanningProjectionRows = (plans: BackupRow[]) =>
  (plans || [])
    .filter(
      (plan) =>
        (plan.type === "goal" || plan.type === "project") &&
        (plan.board_parent_id == null || plan.board_parent_id === "") &&
        plan.board_x != null &&
        plan.board_y != null &&
        plan.deleted_at == null,
    )
    .map((plan) => ({
      board_id: DEFAULT_PLANNING_BOARD_ID,
      plan_id: String(plan.id),
      x: plan.board_x,
      y: plan.board_y,
      created_at:
        typeof plan.created_at === "number" ? plan.created_at : Date.now(),
      updated_at:
        typeof plan.updated_at === "number"
          ? plan.updated_at
          : typeof plan.created_at === "number"
            ? plan.created_at
            : Date.now(),
    }));

const ensurePlanningBoardBackupRow = (rowsByTable: BackupRowsByTable) => {
  const needsPlanningBoard = rowsByTable.planning_board_items.some(
    (row) => optionalId(row.board_id) === DEFAULT_PLANNING_BOARD_ID,
  );
  const hasPlanningBoard = rowsByTable.thoughts.some(
    (row) => optionalId(row.id) === DEFAULT_PLANNING_BOARD_ID,
  );

  if (!needsPlanningBoard || hasPlanningBoard) {
    return;
  }

  const now = Date.now();
  rowsByTable.thoughts = [
    ...rowsByTable.thoughts,
    {
      id: DEFAULT_PLANNING_BOARD_ID,
      title: "规划空间",
      type: "board",
      status: "__planning_board__",
      created_at: now,
      updated_at: now,
      deleted_at: null,
    },
  ];
};

const ensureBackupCategoryRow = (
  rowsByTable: BackupRowsByTable,
  row: BackupRow,
) => {
  const categoryIds = idSetFromRows(rowsByTable.categories);
  const id = optionalId(row.id);
  if (!id || categoryIds.has(id)) {
    return;
  }
  rowsByTable.categories = [...rowsByTable.categories, row];
};

const normalizeLegacyDiaryPileRows = (rowsByTable: BackupRowsByTable) => {
  const thoughts = rowsByTable.thoughts || [];
  const oldPile = thoughts.find(
    (row) =>
      row.type === "pile" &&
      row.status === "__diary_pile__" &&
      row.deleted_at == null,
  );

  if (!oldPile) {
    return;
  }

  const oldPileId = optionalId(oldPile.id);
  if (!oldPileId) {
    return;
  }

  ensureBackupCategoryRow(rowsByTable, {
    id: THOUGHT_DIARY_CATEGORY_ID,
    title: oldPile.title || "日记本",
    parent_id: null,
    type: "single",
    domain: "thought",
    display_order: 9999,
    created_at: oldPile.created_at ?? Date.now(),
  });

  const subPileIdMap = new Map<string, string>();
  thoughts
    .filter((row) => row.type === "pile" && optionalId(row.parent_id) === oldPileId)
    .forEach((row, index) => {
      const subPileId = optionalId(row.id);
      if (!subPileId) {
        return;
      }
      const newCategoryId = `cat_diary_sub_${subPileId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 16)}`;
      subPileIdMap.set(subPileId, newCategoryId);
      ensureBackupCategoryRow(rowsByTable, {
        id: newCategoryId,
        title: row.title || "日记",
        parent_id: THOUGHT_DIARY_CATEGORY_ID,
        type: "single",
        domain: "thought",
        display_order: index,
        created_at: row.created_at ?? Date.now(),
      });
    });

  rowsByTable.thoughts = thoughts.map((row) => {
    const rowId = optionalId(row.id);
    const parentId = optionalId(row.parent_id);

    if (rowId === oldPileId || (rowId && subPileIdMap.has(rowId))) {
      return {
        ...row,
        deleted_at: row.deleted_at ?? 1,
      };
    }

    if (row.type !== "pile" && parentId === oldPileId) {
      return {
        ...row,
        parent_id: THOUGHT_DIARY_CATEGORY_ID,
      };
    }

    if (row.type !== "pile" && parentId && subPileIdMap.has(parentId)) {
      return {
        ...row,
        parent_id: subPileIdMap.get(parentId) || THOUGHT_DIARY_CATEGORY_ID,
      };
    }

    return row;
  });
};

const normalizeBackupThoughtParents = (rowsByTable: BackupRowsByTable) => {
  const categoryIds = idSetFromRows(rowsByTable.categories);
  const thoughtIds = idSetFromRows(rowsByTable.thoughts);
  const needsUncategorized = rowsByTable.thoughts.some((row) => {
    if (row.type !== "thought") {
      return false;
    }
    const parentId = optionalId(row.parent_id);
    return !parentId || (!thoughtIds.has(parentId) && !categoryIds.has(parentId));
  });

  if (needsUncategorized) {
    ensureBackupCategoryRow(rowsByTable, {
      id: THOUGHT_UNCATEGORIZED_CATEGORY_ID,
      title: "未分类",
      parent_id: null,
      type: "single",
      domain: "thought",
      display_order: -1,
      created_at: Date.now(),
    });
  }

  rowsByTable.thoughts = rowsByTable.thoughts.map((row) => {
    if (row.type !== "thought") {
      return row;
    }
    const parentId = optionalId(row.parent_id);
    if (parentId && (thoughtIds.has(parentId) || categoryIds.has(parentId))) {
      return row;
    }
    return {
      ...row,
      parent_id: THOUGHT_UNCATEGORIZED_CATEGORY_ID,
    };
  });
};

const normalizeBackupRowsForRoundTrip = (rowsByTable: BackupRowsByTable) => {
  if ((rowsByTable.planning_board_items || []).length === 0) {
    rowsByTable.planning_board_items = deriveLegacyPlanningProjectionRows(
      rowsByTable.plans || [],
    );
  }
  ensurePlanningBoardBackupRow(rowsByTable);
  normalizeLegacyDiaryPileRows(rowsByTable);
  normalizeBackupThoughtParents(rowsByTable);
  sanitizeBackupReferentialIntegrity(rowsByTable);
  assertBackupReferentialIntegrity(rowsByTable);
};

type MaterializedBackupImage = {
  uri: string;
  shouldCleanup: boolean;
};

const materializeImageUriForBackup = async (
  uri: string,
): Promise<MaterializedBackupImage | null> => {
  if (!isBackupLocalUri(uri)) {
    return null;
  }

  if (uri.startsWith("file://")) {
    return {
      uri: await resolveReadableFileUriForBackup(uri),
      shouldCleanup: false,
    };
  }

  try {
    return {
      uri: await persistImageUri(uri, "backup_export"),
      shouldCleanup: true,
    };
  } catch {
    return null;
  }
};

const buildBackupPayload = async (): Promise<BackupPayload> => {
  await initDatabase();

  const rowsByTable = await loadBackupRowsByTable();
  normalizeBackupRowsForRoundTrip(rowsByTable);
  const imagesBase64: Record<string, string> = {};
  const appSettings = Object.fromEntries(
    await AsyncStorage.multiGet(backupAppSettingKeys),
  ) as BackupAppSettings;
  const allImageUris = new Set<string>();

  const readImage = async (uri: string) => {
    const materializedImage = await materializeImageUriForBackup(uri);
    const readableUri = materializedImage?.uri;
    if (!readableUri?.startsWith("file://")) {
      return;
    }

    try {
      const base64 = await FileSystem.readAsStringAsync(readableUri, {
        encoding: "base64",
      });
      imagesBase64[uri] = base64;
    } catch {
      // Ignore missing images
    } finally {
      if (materializedImage?.shouldCleanup) {
        await FileSystem.deleteAsync(readableUri, { idempotent: true }).catch(() => {});
      }
    }
  };

  Object.entries(backupFileImageFields).forEach(([table, fields]) => {
    if (!fields) {
      return;
    }
    collectScalarImageUris(rowsByTable[table as BackupTableName] || [], fields, allImageUris);
  });
  Object.entries(backupJsonImageFields).forEach(([table, fields]) => {
    if (!fields) {
      return;
    }
    collectJsonImageUris(rowsByTable[table as BackupTableName] || [], fields, allImageUris);
  });
  backupTables.forEach((table) => {
    collectEmbeddedStringUris(rowsByTable[table] || [], allImageUris);
  });

  for (const uri of allImageUris) {
    await readImage(uri);
  }

  return {
    version: BACKUP_SCHEMA_VERSION,
    timestamp: Date.now(),
    data: {
      ...rowsByTable,
      imagesBase64,
      appSettings,
    },
  };
};

const createBackupFileName = () => `backup_item_tracker_${Date.now()}.json`;

export const exportDataAsJSON = async (): Promise<string | null> => {
  try {
    const exportData = await buildBackupPayload();
    return JSON.stringify(exportData);
  } catch (error) {
    console.error("Export failed:", error);
    return null;
  }
};

export const exportDataToBackupFile =
  async (): Promise<BackupFileExportResult | null> => {
    try {
      const exportData = await buildBackupPayload();
      const documentDirectory = FileSystem.documentDirectory;
      if (!documentDirectory) {
        throw new Error("FileSystem documentDirectory unavailable");
      }

      const fileName = createBackupFileName();
      const filePath = `${documentDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(filePath, JSON.stringify(exportData), {
        encoding: "utf8",
      });

      const fileInfo = await FileSystem.getInfoAsync(filePath);
      if (!fileInfo.exists || fileInfo.isDirectory) {
        throw new Error("Backup file was not created");
      }

      const sizeBytes = typeof fileInfo.size === "number" ? fileInfo.size : 0;
      if (sizeBytes <= 0) {
        throw new Error("Backup file is empty");
      }

      return {
        filePath,
        fileName,
        sizeBytes,
      };
    } catch (error) {
      console.error("Export backup file failed:", error);
      return null;
    }
  };

export const importDataFromJSON = async (jsonString: string): Promise<boolean> => {
  try {
    await initDatabase();

    const parsed = JSON.parse(jsonString) as Partial<BackupPayload> | null;
    if (!parsed?.data) {
      throw new Error("Invalid backup file");
    }

    const legacyData = parsed.data as LegacyBackupPayloadData;
    if (!hasRecognizedBackupTableShape(legacyData)) {
      throw new Error("Invalid backup table payload");
    }

    const hasAppSettings = Object.prototype.hasOwnProperty.call(
      legacyData,
      "appSettings",
    );
    const imagesBase64 = legacyData.imagesBase64 || {};
    const appSettings = legacyData.appSettings || {};
    const rowsByTable = mergeLegacyDiaryRows(
      normalizeBackupRows(legacyData),
      legacyData,
    );
    const uriReplacementMap: Record<string, string> = {};

    normalizeBackupRowsForRoundTrip(rowsByTable);

    if (Object.keys(imagesBase64).length > 0) {
      const documentDirectory = FileSystem.documentDirectory;
      if (!documentDirectory) {
        throw new Error("FileSystem documentDirectory unavailable");
      }

      const imagesDir = `${documentDirectory}restored_images/`;
      const dirInfo = await FileSystem.getInfoAsync(imagesDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(imagesDir, { intermediates: true });
      }

      for (const [oldUri, base64] of Object.entries(imagesBase64)) {
        try {
          const ext = oldUri.split(".").pop() || "jpg";
          const newFileName = `img_${Date.now()}_${Math.random().toString(36).substr(2, 5)}.${ext}`;
          const newPath = imagesDir + newFileName;

          await FileSystem.writeAsStringAsync(newPath, base64, {
            encoding: "base64",
          });
          uriReplacementMap[oldUri] = newPath;
        } catch (error) {
          console.error(`Failed to restore image ${oldUri}:`, error);
        }
      }
    }

    const fixUri = (uri: string) => uriReplacementMap[uri] || uri;
    const fixUriList = (jsonValue: unknown): string => {
      if (!jsonValue) {
        return typeof jsonValue === "string" ? jsonValue : JSON.stringify([]);
      }

      const list = asStringArray(jsonValue);
      return list.length > 0
        ? JSON.stringify(list.map((uri) => fixUri(uri)))
        : typeof jsonValue === "string"
          ? jsonValue
          : JSON.stringify([]);
    };

    const fixedRowsByTable: BackupPayloadData = {
      ...rowsByTable,
      imagesBase64,
      appSettings,
    };

    Object.entries(backupFileImageFields).forEach(([table, fields]) => {
      if (!fields) {
        return;
      }
      fixedRowsByTable[table as BackupTableName] = rewriteScalarUriFields(
        rowsByTable[table as BackupTableName] || [],
        fields,
        fixUri,
      );
    });
    Object.entries(backupJsonImageFields).forEach(([table, fields]) => {
      if (!fields) {
        return;
      }
      fixedRowsByTable[table as BackupTableName] = rewriteJsonUriFields(
        rowsByTable[table as BackupTableName] || [],
        fields,
        fixUriList,
      );
    });
    backupTables.forEach((table) => {
      fixedRowsByTable[table] = rewriteEmbeddedStringUris(
        fixedRowsByTable[table] || [],
        uriReplacementMap,
      );
    });

    await db.withTransactionAsync(async () => {
      for (const table of backupClearOrder) {
        try {
          await db.runAsync(`DELETE FROM ${table}`);
        } catch {
          // Ignore absent legacy tables during restore cleanup.
        }
      }

      await addColumnIfNotExists(db, "plans", "date", "TEXT");
      await addColumnIfNotExists(db, "plans", "images", "TEXT");
      await addColumnIfNotExists(db, "thoughts", "tag_label", "TEXT");

      const tableColumnsCache: Partial<Record<BackupTableName, Set<string>>> = {};
      const getTableColumns = async (table: BackupTableName): Promise<Set<string>> => {
        if (tableColumnsCache[table]) {
          return tableColumnsCache[table] as Set<string>;
        }

        const info = (await db.getAllAsync(
          `PRAGMA table_info(${table})`,
        )) as { name: string }[];
        const columns = new Set(info.map((row) => row.name));
        tableColumnsCache[table] = columns;
        return columns;
      };

      const insertBatch = async (
        table: BackupTableName,
        rows: BackupRow[],
      ): Promise<void> => {
        if (!rows || rows.length === 0) {
          return;
        }

        const tableColumns = await getTableColumns(table);
        const allKeys = Object.keys(rows[0]);
        const columns = allKeys.filter((key) => tableColumns.has(key));
        if (columns.length === 0) {
          return;
        }

        const placeholders = `(${columns.map(() => "?").join(", ")})`;
        const sql = `INSERT OR REPLACE INTO ${table} (${columns.join(", ")}) VALUES ${placeholders}`;

        for (const row of rows) {
          const values = columns.map((column) => toSQLiteBindValue(row[column]));
          await db.runAsync(sql, ...values);
        }
      };

      for (const table of backupTables) {
        await insertBatch(table, fixedRowsByTable[table] || []);
      }
    });

    if (hasAppSettings) {
      await AsyncStorage.multiRemove(backupAppSettingKeys);
      const nextAppSettingEntries = Object.entries(appSettings).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      );
      if (nextAppSettingEntries.length > 0) {
        await AsyncStorage.multiSet(nextAppSettingEntries);
      }
    }

    return true;
  } catch (error) {
    console.error("Import failed:", error);
    return false;
  }
};

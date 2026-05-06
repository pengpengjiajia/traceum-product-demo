const {
  applyCurrentSchema,
  applyMigrationColumnGuards,
  createTempDb,
  ensureSqliteBinary,
  execSql,
  queryFirst,
  queryRows,
  readSource,
  removeTempDb,
} = require("./lib/sqliteRuntimeHarness");

const addItemScreenSource = readSource("src/features/Warehouse/screens/AddItemScreen.js");
const addItemStylesSource = readSource(
  "src/features/Warehouse/screens/AddItemScreen.styles.js",
);
const addItemControllerSource = readSource(
  "src/features/Warehouse/hooks/useAddItemScreenController.js",
);
const itemLifecycleHookSource = readSource(
  "src/features/Warehouse/hooks/useItemLifecycle.js",
);
const itemTemplateHookSource = readSource(
  "src/features/Warehouse/hooks/useItemTemplate.js",
);
const templateSwitcherSource = readSource(
  "src/features/Warehouse/components/TemplateSwitcher.js",
);
const propertyGridSource = readSource(
  "src/features/Warehouse/components/PropertyGrid.js",
);
const itemCrudSource = readSource("src/shared/database/items/itemCrud.js");
const itemLifecycleSource = readSource("src/shared/database/items/itemLifecycle.js");
const itemQueriesSource = readSource("src/shared/database/items/itemQueries.js");
const categoriesSource = readSource("src/shared/database/categories.js");
const itemLogsSource = readSource("src/shared/database/items/itemLogs.js");
const planLinksSource = readSource("src/shared/database/plans/links.js");
const graphMentionsSource = readSource("src/shared/database/graphMentions.ts");
const itemNotesSectionSource = readSource(
  "src/features/Warehouse/components/ItemNotesSection.js",
);
const itemNotesHookSource = readSource("src/features/Warehouse/hooks/useItemNotes.js");
const itemCardSource = readSource("src/features/Warehouse/components/ItemCard.js");
const bioEditorSource = readSource("src/engines/thought-template/useBioEditor.js");

const failures = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

[
  "const ENTITY_DETAIL_TOP_CONTENT_GAP = 12;",
  "const ENTITY_DETAIL_BOTTOM_CONTENT_GAP = 28;",
  "styles.screenTopBoundary",
  "{ paddingTop: insets.top }",
  "paddingTop: ENTITY_DETAIL_TOP_CONTENT_GAP",
  "paddingBottom: ENTITY_DETAIL_BOTTOM_CONTENT_GAP",
  "getItemLogs(item.id),",
  "getItemHabitDetails(item.id),",
  "setAutoLogs(logs || []);",
  "setHabitDetails(details || []);",
  'navigation.addListener("beforeRemove"',
  'persistImageUri(uri, "farewell")',
].forEach((snippet) => {
  if (
    !addItemScreenSource.includes(snippet) &&
    !addItemControllerSource.includes(snippet)
  ) {
    failures.push(`Warehouse detail flow missing smoke snippet: ${snippet}`);
  }
});

[
  "export const ENTITY_DETAIL_SPACING = {",
  "cardTop: 32,",
  "sectionX: 16,",
  "identityTitleLine: 38,",
  "paddingTop: ENTITY_DETAIL_SPACING.cardTop",
  "paddingHorizontal: ENTITY_DETAIL_SPACING.sectionX",
].forEach((snippet) =>
  requireInSource(
    addItemStylesSource,
    snippet,
    `AddItemScreen.styles.js missing entity detail spacing contract snippet: ${snippet}`,
  ),
);

[
  "SELECT * FROM items WHERE id = ? AND deleted_at IS NULL",
  "mapItemRecord(item)",
].forEach((snippet) =>
  requireInSource(
    itemQueriesSource,
    snippet,
    `itemQueries.js missing warehouse detail smoke snippet: ${snippet}`,
  ),
);

[
  "JSON.stringify(item.basicProperties || [])",
  "detail_template_id",
  "item.detailTemplateId || null",
  "resolveItemImage(item, currentItem.image || null)",
  'pickJsonValue(item, currentItem, "biography", "biography")',
  "category_id = ?, uncategorized_since = ?, updated_at = ?",
].forEach((snippet) =>
  requireInSource(
    itemCrudSource,
    snippet,
    `itemCrud.js missing warehouse detail smoke snippet: ${snippet}`,
  ),
);

[
  "customFields: getCategoryItemCustomFields(item)",
  "basicProperties: safeParseJson(item.basic_properties, [])",
  "detailTemplateId: item.detail_template_id || null",
].forEach((snippet) =>
  requireInSource(
    categoriesSource,
    snippet,
    `categories.js missing homepage-to-detail hydration snippet: ${snippet}`,
  ),
);

[
  "getItem,",
  "const hasFullDetailPayload = (item) => {",
  "Array.isArray(item.basicProperties) && item.basicProperties.length > 0",
  "Array.isArray(item.customFields) && item.customFields.length > 0",
  "hydratePartialRouteItem",
  "setBasicPropertiesSynced(nextBasicProperties)",
  "setBiographySynced(fullItem.biography || [])",
  "setCustomFields(nextCustomFields)",
  "setActiveTemplateId(nextTemplateId)",
  "coolingOffDateRef.current",
  "isCoolingOffEnabledRef.current ? coolingOffDateRef.current : null",
].forEach((snippet) =>
  requireInSource(
    addItemControllerSource,
    snippet,
    `useAddItemScreenController.js missing ref-sync cooling-off snippet: ${snippet}`,
  ),
);

[
  "UPDATE items\n         SET deleted_at = ?, updated_at = ?",
  "WHERE parent_id IN (${placeholders}) AND deleted_at IS NULL",
  "AND l.link_origin = 'system'",
  "AND i.deleted_at IS NULL",
  "snapshot = {}",
  "resolveSourceProperties(original, snapshot)",
  "buildSuccessorProperties(sourceProperties, today)",
  "db.withTransactionAsync(async () => {",
  "detail_template_id = ?",
  "detail_template_id, uncategorized_since",
  "SELECT i.*",
  "mapItemRecord(predecessor)",
  "mapItemRecord(successor)",
].forEach((snippet) =>
  requireInSource(
    itemLifecycleSource,
    snippet,
    `itemLifecycle.js missing lifecycle safety snippet: ${snippet}`,
  ),
);

[
  "customFieldsRef,",
  "activeTemplateIdRef,",
  "selectedCategoryRef,",
  "pendingTemplateStructureRef",
  "const setBiographySynced = useCallback",
  "biographyRef.current = resolvedValue",
  "const setImageSynced = useCallback",
  "imageRef.current = resolvedValue",
  "const setSubtitleSynced = useCallback",
  "subtitleRef.current = resolvedValue",
  "const setSelectedCategorySynced = useCallback",
  "selectedCategoryRef.current = resolvedValue",
  "if (saveDataRef.current) {",
  "void saveDataRef.current();",
  "setImage: handleSetImage",
  "setSubtitle: setSubtitleSynced",
  "setSelectedCategory: setSelectedCategorySynced",
  "scheduleImmediateAutoSave();",
  "setBiography: setBiographySynced",
  "if (pendingTemplateStructureRef.current) {",
  "await flushTemplateStructureSync();",
  "routeItemHydrationPromiseRef",
  "routeItemHydrationFailedRef",
  "await routeItemHydrationPromiseRef.current",
  "if (routeItemHydrationFailedRef.current) {",
  "const hydrationPromise = hydratePartialRouteItem();",
].forEach((snippet) =>
  requireInSource(
    addItemControllerSource,
    snippet,
    `useAddItemScreenController.js missing farewell iteration snapshot prop: ${snippet}`,
  ),
);

[
  "const normalizeCustomBlocks = (fields = [], fieldTemplates = [], existingBlocks = []) =>",
  "const templatePersistQueueRef = useRef(Promise.resolve());",
  "const persistTemplateSnapshot = useCallback",
  "const flushTemplateStructureSync = useCallback",
  "const syncActiveTemplateCustomBlocks = useCallback",
  "customBlocks: nextCustomBlocks",
  "void syncActiveTemplateCustomBlocks(resolvedValue);",
  "flushTemplateStructureSync,",
].forEach((snippet) =>
  requireInSource(
    itemTemplateHookSource,
    snippet,
    `useItemTemplate.js missing active template custom block sync snippet: ${snippet}`,
  ),
);

[
  "const [retryCount, setRetryCount] = React.useState(0);",
  "setRetryCount(0);",
  "retryCount >= 3",
  'key={`${source}:${retryCount}`}',
  "return () => clearTimeout(timer);",
].forEach((snippet) =>
  requireInSource(
    itemCardSource,
    snippet,
    `ItemCard.js missing cover image retry/reset contract snippet: ${snippet}`,
  ),
);

if (addItemControllerSource.includes("await syncActiveTemplateInfoFields(basicPropertiesRef.current);")) {
  failures.push(
    "useAddItemScreenController.js must not sync detail template structure on every saveData call.",
  );
}

[
  "basicProperties: basicPropertiesRef.current",
  "customFields: customFieldsRef?.current || []",
  "detailTemplateId: currentDetailTemplateId",
  "iterateItem(savedId, categoryId, undefined, {",
].forEach((snippet) =>
  requireInSource(
    itemLifecycleHookSource,
    snippet,
    `useItemLifecycle.js missing farewell iteration live snapshot snippet: ${snippet}`,
  ),
);

[
  'const DATE_LABEL = "日期";',
  'const LEGACY_DATE_LABELS = new Set(["开始日期", "开始使用"]);',
  'const LIFECYCLE_INFO_LABELS = new Set(["开始落灰", "告别日期"]);',
  "const getHistoricalTextLabel = (label, type) => {",
  "HISTORICAL_DATE_LABEL",
  "let hasCoreDate = false;",
  "let hasPrice = false;",
  "label = DATE_LABEL;",
  "type = \"text\";",
  ".filter((property) => !isLifecycleInfoField(property))",
].forEach((snippet) =>
  requireInSource(
    itemTemplateHookSource,
    snippet,
    `useItemTemplate.js missing lifecycle-field template filter snippet: ${snippet}`,
  ),
);

[
  'const DATE_LABEL = "日期";',
  'const LEGACY_DATE_LABELS = new Set(["开始日期", "开始使用"]);',
  'const LIFECYCLE_INFO_LABELS = new Set(["开始落灰", "告别日期"]);',
  "const getHistoricalTextLabel = (label, type) => {",
  "HISTORICAL_DATE_LABEL",
  "let hasCoreDate = false;",
  "let hasPrice = false;",
  "label = DATE_LABEL;",
  "type = \"text\";",
  "existing.type === \"text\" && type !== \"text\"",
  ".filter((field) => !isLifecycleInfoField(field))",
].forEach((snippet) =>
  requireInSource(
    templateSwitcherSource,
    snippet,
    `TemplateSwitcher.js missing lifecycle-field template filter snippet: ${snippet}`,
  ),
);

[
  "const normalizeBasicProperties = (properties = []) =>",
  "const getCoreDateValue = (properties = []) =>",
  "const getPriceValue = (properties = []) =>",
  "date: getCoreDateValue(basicPropertiesRef.current),",
  "price: getPriceValue(basicPropertiesRef.current),",
].forEach((snippet) =>
  requireInSource(
    addItemControllerSource,
    snippet,
    `useAddItemScreenController.js missing canonical date/price snippet: ${snippet}`,
  ),
);

[
  'const DATE_LABEL = "日期";',
  'const LEGACY_DATE_LABELS = new Set(["开始日期", "开始使用"]);',
  'const LIFECYCLE_INFO_LABELS = new Set(["开始落灰", "告别日期"]);',
  "const isCoreDateProperty = (prop) =>",
  "type === \"date\" && basicProperties.some(isCoreDateProperty)",
  "type === \"price\" && basicProperties.some((prop) => prop.type === \"price\")",
  "开始落灰和告别日期由实体状态自动生成，不能手动添加。",
  "日期和价格请通过对应的数据项添加，不能作为自定义名称。",
].forEach((snippet) =>
  requireInSource(
    propertyGridSource,
    snippet,
    `PropertyGrid.js missing canonical property safety snippet: ${snippet}`,
  ),
);

[
  "action_type IS NULL OR action_type NOT IN ('use', 'action_checkin')",
  "ORDER BY date DESC, created_at DESC",
].forEach((snippet) =>
  requireInSource(
    itemLogsSource,
    snippet,
    `itemLogs.js missing warehouse detail smoke snippet: ${snippet}`,
  ),
);

[
  "INNER JOIN plans p ON p.id = hi.habit_id",
  "AND p.type = 'habit'",
  "hi.unit as unit",
  "AND p.deleted_at IS NULL",
  "SELECT date, value, COALESCE(unit, ?) as unit",
].forEach((snippet) =>
  requireInSource(
    planLinksSource,
    snippet,
    `plans/links.js missing warehouse detail smoke snippet: ${snippet}`,
  ),
);

[
  "WHERE l.target_id = ? AND l.target_type = 'item'",
  "AND l.link_origin = 'manual'",
  "AND t.deleted_at IS NULL",
  "JOIN plans stage_plan ON stage_plan.id = s.plan_id",
  "AND stage_plan.deleted_at IS NULL",
  "AND p.deleted_at IS NULL",
  "AND i.deleted_at IS NULL",
].forEach((snippet) =>
  requireInSource(
    graphMentionsSource,
    snippet,
    `graphMentions.ts missing warehouse detail smoke snippet: ${snippet}`,
  ),
);

[
  "const thoughtMentions = mentionedDiaries.filter",
  "thoughtMentions.length > 0",
  "thoughtMentions.map",
].forEach((snippet) =>
  requireInSource(
    itemNotesSectionSource,
    snippet,
    `ItemNotesSection.js missing backlink render guard snippet: ${snippet}`,
  ),
);

[
  "getLegacyBioKey",
  "_legacyBioIndex",
  "id: null,",
  "removeLegacyBio(biography, bioItem)",
  "await createManualLink(thoughtId, \"thought\", item.id, \"item\")",
  "await updateItemRecord({ id: item.id, biography: nextBiography })",
  "return thoughtId",
].forEach((snippet) =>
  requireInSource(
    itemNotesHookSource,
    snippet,
    `useItemNotes.js missing legacy entity-note migration safety snippet: ${snippet}`,
  ),
);

[
  "const deleteTargetId = liveIdRef.current || bioItem?.id",
  "onDelete(deleteTargetId)",
].forEach((snippet) =>
  requireInSource(
    bioEditorSource,
    snippet,
    `useBioEditor.js missing live entity-note delete id snippet: ${snippet}`,
  ),
);

[
  "b.id === updatedBioItem.id ? updatedBioItem : b",
  "b.id !== bioId",
].forEach((snippet) => {
  if (itemNotesHookSource.includes(snippet)) {
    failures.push(
      `useItemNotes.js must not match legacy entity notes by nullable id snippet: ${snippet}`,
    );
  }
});

const safeParseJson = (value, fallback) => {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

try {
  ensureSqliteBinary();

  const { dir, dbPath } = createTempDb("app-warehouse-detail");
  try {
    applyCurrentSchema(dbPath);
    applyMigrationColumnGuards(dbPath);

    execSql(
      dbPath,
      `
      INSERT INTO categories (id, title, parent_id, created_at, display_order, domain)
      VALUES ('cat_runtime_detail', '运行中实体', NULL, 1700000200000, 0, 'warehouse');

      INSERT INTO items (
        id, category_id, title, subtitle, image, biography, created_at, updated_at,
        purchase_tags, expected_tags, custom_fields, basic_properties, detail_template_id, uncategorized_since
      )
      VALUES (
        'item_runtime_detail',
        'cat_runtime_detail',
        '运行中实体',
        '细节稳定',
        'file:///persisted/entity-cover.jpg',
        '[]',
        1700000200001,
        1700000200001,
        '[]',
        '[]',
        '[{"id":"field_runtime","title":"观察","content":"持续使用","tags":["稳定"]}]',
        '[{"id":"prop_runtime_date","label":"开始使用","value":"2026-04-18","type":"date"}]',
        'dt_runtime_detail',
        1700000200001
      );

      INSERT INTO item_logs (id, item_id, action_type, content, date, created_at)
      VALUES
        ('log_runtime_note', 'item_runtime_detail', NULL, '正常备注', '2026-04-18', 1700000200002),
        ('log_runtime_use', 'item_runtime_detail', 'use', '应被过滤', '2026-04-18', 1700000200003);

      INSERT INTO plans (id, type, title, status, created_at, unit_template, frequency_type)
      VALUES ('habit_runtime_detail', 'habit', '跑步', 'todo', 1700000200004, '次', 'daily');

      INSERT INTO habit_items (id, habit_id, item_id, created_at, unit)
      VALUES ('hi_runtime_detail', 'habit_runtime_detail', 'item_runtime_detail', 1700000200005, 'km');

      INSERT INTO habit_logs (id, plan_id, date, created_at, value, unit)
      VALUES
        ('hl_runtime_1', 'habit_runtime_detail', '2026-04-17', 1700000200006, '3.0', 'km'),
        ('hl_runtime_2', 'habit_runtime_detail', '2026-04-18', 1700000200007, '4.5', 'km');

      INSERT INTO plans (id, type, title, status, created_at, deleted_at, unit_template, frequency_type)
      VALUES ('habit_deleted_detail', 'habit', '已删除行动', 'todo', 1700000200012, 1700000200013, 'km', 'daily');

      INSERT INTO habit_items (id, habit_id, item_id, created_at, unit)
      VALUES ('hi_deleted_detail', 'habit_deleted_detail', 'item_runtime_detail', 1700000200014, 'km');

      INSERT INTO habit_logs (id, plan_id, date, created_at, value, unit)
      VALUES ('hl_deleted_detail', 'habit_deleted_detail', '2026-04-16', 1700000200015, '9.0', 'km');

      INSERT INTO thoughts (id, title, content, date, created_at, updated_at, type)
      VALUES ('thought_runtime_manual_note', '实体小记', '手动记录仍可打开', '2026-04-18', 1700000200008, 1700000200008, 'thought');

      INSERT INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
      VALUES (
        'lnk_runtime_manual_note',
        'thought_runtime_manual_note',
        'thought',
        'item_runtime_detail',
        'item',
        'manual',
        1700000200009
      );

      INSERT INTO items (
        id, category_id, title, subtitle, image, biography, created_at, updated_at,
        purchase_tags, expected_tags, custom_fields, basic_properties, detail_template_id, uncategorized_since
      )
      VALUES (
        'item_runtime_successor',
        'cat_runtime_detail',
        '运行中实体',
        '',
        NULL,
        '[]',
        1700000200010,
        1700000200010,
        '[]',
        '[]',
        '[{"id":"field_runtime_next","title":"观察","content":"","tags":["稳定"]}]',
        '[{"id":"prop_runtime_next","label":"开始日期","value":"2026-04-19","type":"date"}]',
        'dt_runtime_detail',
        1700000200010
      );

      INSERT INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
      VALUES (
        'lnk_runtime_iteration',
        'item_runtime_detail',
        'item',
        'item_runtime_successor',
        'item',
        'system',
        1700000200011
      );
      `,
    );

    const rawItem = queryFirst(
      dbPath,
      "SELECT * FROM items WHERE id = 'item_runtime_detail' AND deleted_at IS NULL",
    );
    const mappedItem = rawItem
      ? {
          ...rawItem,
          customFields: safeParseJson(rawItem.custom_fields, []),
          basicProperties: safeParseJson(rawItem.basic_properties, []),
          detailTemplateId: rawItem.detail_template_id || null,
        }
      : null;

    const visibleLogs = queryRows(
      dbPath,
      `
      SELECT id, content
        FROM item_logs
       WHERE item_id = 'item_runtime_detail'
         AND (action_type IS NULL OR action_type NOT IN ('use', 'action_checkin'))
       ORDER BY date DESC, created_at DESC
      `,
    );

    const habitRows = queryRows(
      dbPath,
      `
      SELECT p.id, p.title, p.color_type, hi.unit as unit
        FROM plans p
        INNER JOIN habit_items hi ON hi.habit_id = p.id
       WHERE hi.item_id = 'item_runtime_detail'
         AND p.type = 'habit'
         AND p.deleted_at IS NULL
      `,
    );
    const habitLogs = queryRows(
      dbPath,
      `
      SELECT date, value, COALESCE(unit, '次') as unit
        FROM habit_logs
       WHERE plan_id = 'habit_runtime_detail'
       ORDER BY date DESC
      `,
    );
    const totalValue = habitLogs.reduce(
      (sum, row) => sum + (parseFloat(row.value) || 0),
      0,
    );
    const deletedHabitLink = queryFirst(
      dbPath,
      `
      SELECT COUNT(*) AS count
        FROM habit_items
       WHERE id = 'hi_deleted_detail'
      `,
    );
    const deletedHabitLog = queryFirst(
      dbPath,
      `
      SELECT COUNT(*) AS count
        FROM habit_logs
       WHERE id = 'hl_deleted_detail'
      `,
    );

    const manualNotes = queryRows(
      dbPath,
      `
      SELECT t.id, t.title, t.content
        FROM links l
        JOIN thoughts t ON l.source_id = t.id
       WHERE l.target_id = 'item_runtime_detail'
         AND l.target_type = 'item'
         AND l.link_origin = 'manual'
         AND t.deleted_at IS NULL
       ORDER BY t.created_at DESC
      `,
    );

    const iterationSuccessor = queryFirst(
      dbPath,
      `
      SELECT i.*
        FROM links l JOIN items i ON l.target_id = i.id
       WHERE l.source_id = 'item_runtime_detail'
         AND l.source_type = 'item'
         AND l.target_type = 'item'
         AND l.link_origin = 'system'
         AND i.deleted_at IS NULL
      `,
    );

    if (
      !mappedItem ||
      mappedItem.title !== "运行中实体" ||
      mappedItem.image !== "file:///persisted/entity-cover.jpg" ||
      mappedItem.customFields.length !== 1 ||
      mappedItem.basicProperties.length !== 1 ||
      mappedItem.detailTemplateId !== "dt_runtime_detail"
    ) {
      failures.push(`warehouse detail item hydrate mismatch (${JSON.stringify(mappedItem)})`);
    }

    if (visibleLogs.length !== 1 || visibleLogs[0].id !== "log_runtime_note") {
      failures.push(`warehouse detail logs mismatch (${JSON.stringify(visibleLogs)})`);
    }

    if (
      habitRows.length !== 1 ||
      habitRows[0].id !== "habit_runtime_detail" ||
      habitRows[0].unit !== "km" ||
      habitLogs.length !== 2 ||
      Math.round(totalValue * 10) / 10 !== 7.5 ||
      deletedHabitLink?.count !== 1 ||
      deletedHabitLog?.count !== 1
    ) {
      failures.push(
        `warehouse detail habit detail mismatch (${JSON.stringify({
          habitRows,
          habitLogs,
          totalValue,
          deletedHabitLink,
          deletedHabitLog,
        })})`,
      );
    }

    if (manualNotes.length !== 1 || manualNotes[0].id !== "thought_runtime_manual_note") {
      failures.push(`warehouse detail manual notes mismatch (${JSON.stringify(manualNotes)})`);
    }

    if (
      !iterationSuccessor ||
      iterationSuccessor.id !== "item_runtime_successor" ||
      safeParseJson(iterationSuccessor.custom_fields, []).length !== 1 ||
      safeParseJson(iterationSuccessor.basic_properties, []).length !== 1 ||
      iterationSuccessor.detail_template_id !== "dt_runtime_detail"
    ) {
      failures.push(
        `warehouse detail iteration link hydrate mismatch (${JSON.stringify(iterationSuccessor)})`,
      );
    }
  } finally {
    removeTempDb(dir);
  }
} catch (error) {
  failures.push(error.message);
}

if (failures.length > 0) {
  console.error("Warehouse detail smoke failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Warehouse detail smoke OK: item hydrate, iteration links, filtered logs, linked habit aggregation, and manual note queries remain readable from SQLite runtime fixtures.",
);

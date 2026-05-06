const unique = (values) => [...new Set(values.filter(Boolean))];

const placeholdersFor = (values) => values.map(() => "?").join(",");

const runForIds = async (db, sql, ids) => {
  const normalizedIds = unique(ids);
  if (normalizedIds.length === 0) return;
  await db.runAsync(sql(placeholdersFor(normalizedIds)), ...normalizedIds);
};

const getRowsForIds = async (db, sql, ids) => {
  const normalizedIds = unique(ids);
  if (normalizedIds.length === 0) return [];
  return db.getAllAsync(sql(placeholdersFor(normalizedIds)), ...normalizedIds);
};

export const collectThoughtTreeIds = async (db, rootIds) => {
  const roots = unique(Array.isArray(rootIds) ? rootIds : [rootIds]);
  const seen = new Set(roots);
  const descendants = [];
  let frontier = roots;

  while (frontier.length > 0) {
    const rows = await getRowsForIds(
      db,
      (placeholders) => `SELECT id FROM thoughts WHERE parent_id IN (${placeholders})`,
      frontier,
    );
    frontier = rows
      .map((row) => row.id)
      .filter((id) => {
        if (!id || seen.has(id)) return false;
        seen.add(id);
        descendants.push(id);
        return true;
      });
  }

  return descendants;
};

export const collectThoughtTreeWithRootIds = async (db, rootId) => [
  rootId,
  ...(await collectThoughtTreeIds(db, rootId)),
].filter(Boolean);

export const collectItemTreeIds = async (db, rootIds) => {
  const roots = unique(Array.isArray(rootIds) ? rootIds : [rootIds]);
  const seen = new Set(roots);
  const descendants = [];
  let frontier = roots;

  while (frontier.length > 0) {
    const rows = await getRowsForIds(
      db,
      (placeholders) => `SELECT id FROM items WHERE parent_id IN (${placeholders})`,
      frontier,
    );
    frontier = rows
      .map((row) => row.id)
      .filter((id) => {
        if (!id || seen.has(id)) return false;
        seen.add(id);
        descendants.push(id);
        return true;
      });
  }

  return descendants;
};

export const collectItemTreeWithRootIds = async (db, rootId) => [
  rootId,
  ...(await collectItemTreeIds(db, rootId)),
].filter(Boolean);

export const deleteLinksForNodeIds = async (db, rawIds) => {
  const ids = unique(rawIds);
  if (ids.length === 0) return;
  const placeholders = placeholdersFor(ids);
  await db.runAsync(
    `DELETE FROM links WHERE source_id IN (${placeholders}) OR target_id IN (${placeholders})`,
    ...ids,
    ...ids,
  );
};

export const hardDeleteThoughtTree = async (db, rootId) => {
  const thoughtIds = await collectThoughtTreeWithRootIds(db, rootId);
  const boardGroups = await getRowsForIds(
    db,
    (placeholders) => `SELECT id FROM board_groups WHERE board_id IN (${placeholders})`,
    thoughtIds,
  );
  const boardGroupIds = boardGroups.map((group) => group.id).filter(Boolean);

  await deleteLinksForNodeIds(db, [
    ...thoughtIds,
    ...boardGroupIds.map((id) => `group_${id}`),
  ]);
  if (thoughtIds.length > 0) {
    const placeholders = placeholdersFor(thoughtIds);
    await db.runAsync(
      `DELETE FROM board_thought_items WHERE board_id IN (${placeholders}) OR thought_id IN (${placeholders})`,
      ...thoughtIds,
      ...thoughtIds,
    );
  }
  await runForIds(
    db,
    (placeholders) => `DELETE FROM board_item_items WHERE board_id IN (${placeholders})`,
    thoughtIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM board_thought_items WHERE board_group_id IN (${placeholders})`,
    boardGroupIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM board_item_items WHERE board_group_id IN (${placeholders})`,
    boardGroupIds,
  );
  await runForIds(
    db,
    (placeholders) => `UPDATE thoughts SET board_group_id = NULL WHERE board_group_id IN (${placeholders})`,
    boardGroupIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM board_notes WHERE board_id IN (${placeholders})`,
    thoughtIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM planning_board_items WHERE board_id IN (${placeholders})`,
    thoughtIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM board_groups WHERE board_id IN (${placeholders})`,
    thoughtIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM thought_logs WHERE thought_id IN (${placeholders})`,
    thoughtIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM moment_meta WHERE thought_id IN (${placeholders})`,
    thoughtIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM thoughts WHERE id IN (${placeholders})`,
    thoughtIds,
  );

  return thoughtIds;
};

export const hardDeleteItemTree = async (db, rootId) => {
  const itemIds = await collectItemTreeWithRootIds(db, rootId);
  await deleteLinksForNodeIds(db, [
    ...itemIds,
    ...itemIds.map((id) => `entity_${id}`),
  ]);
  await runForIds(
    db,
    (placeholders) => `DELETE FROM habit_items WHERE item_id IN (${placeholders})`,
    itemIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM item_logs WHERE item_id IN (${placeholders})`,
    itemIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM board_item_items WHERE item_id IN (${placeholders})`,
    itemIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM items WHERE id IN (${placeholders})`,
    itemIds,
  );

  return itemIds;
};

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

export const collectPlanDescendantIds = async (db, rootIds) => {
  const roots = unique(Array.isArray(rootIds) ? rootIds : [rootIds]);
  const seen = new Set(roots);
  const descendants = [];
  let frontier = roots;

  while (frontier.length > 0) {
    const rows = await getRowsForIds(
      db,
      (placeholders) => `SELECT id FROM plans WHERE parent_id IN (${placeholders})`,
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

export const collectPlanTreeIds = async (db, rootId) => [
  rootId,
  ...(await collectPlanDescendantIds(db, rootId)),
].filter(Boolean);

const getStageIdsForPlans = async (db, planIds) => {
  const rows = await getRowsForIds(
    db,
    (placeholders) => `SELECT id FROM stages WHERE plan_id IN (${placeholders})`,
    planIds,
  );
  return rows.map((row) => row.id).filter(Boolean);
};

const getBoardGroupIdsForStages = async (db, stageIds) => {
  const rows = await getRowsForIds(
    db,
    (placeholders) => `SELECT id FROM board_groups WHERE stage_id IN (${placeholders})`,
    stageIds,
  );
  return rows.map((row) => row.id).filter(Boolean);
};

const deleteLinksForEntityIds = async (db, rawIds) => {
  const ids = unique(rawIds);
  if (ids.length === 0) return;
  const placeholders = placeholdersFor(ids);
  await db.runAsync(
    `DELETE FROM links WHERE source_id IN (${placeholders}) OR target_id IN (${placeholders})`,
    ...ids,
    ...ids,
  );
};

export const softDeletePlanTree = async (db, rootId, deletedAt = Date.now()) => {
  const planIds = await collectPlanTreeIds(db, rootId);
  const normalizedIds = unique(planIds);
  if (normalizedIds.length === 0) return normalizedIds;
  await db.runAsync(
    `UPDATE plans SET deleted_at = ? WHERE id IN (${placeholdersFor(normalizedIds)})`,
    deletedAt,
    ...normalizedIds,
  );
  return normalizedIds;
};

export const restorePlanTree = async (db, rootId) => {
  const planIds = await collectPlanTreeIds(db, rootId);
  await runForIds(
    db,
    (placeholders) => `UPDATE plans SET deleted_at = NULL WHERE id IN (${placeholders})`,
    planIds,
  );
  return planIds;
};

export const hardDeletePlanTree = async (db, rootId) => {
  const planIds = await collectPlanTreeIds(db, rootId);
  const stageIds = await getStageIdsForPlans(db, planIds);
  const stageBoardGroupIds = await getBoardGroupIdsForStages(db, stageIds);
  const planLinkIds = planIds.flatMap((id) => [id, `plan_${id}`]);
  const groupLinkIds = stageBoardGroupIds.map((id) => `group_${id}`);
  const linkIds = [...planLinkIds, ...stageIds, ...groupLinkIds];

  await runForIds(
    db,
    (placeholders) => `DELETE FROM habit_logs WHERE plan_id IN (${placeholders})`,
    planIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM plan_logs WHERE plan_id IN (${placeholders})`,
    planIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM focus_sessions WHERE plan_id IN (${placeholders})`,
    planIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM habit_items WHERE habit_id IN (${placeholders})`,
    planIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM goal_milestones WHERE plan_id IN (${placeholders})`,
    planIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM item_logs WHERE related_id IN (${placeholders})`,
    planIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM planning_board_items WHERE plan_id IN (${placeholders})`,
    planIds,
  );
  await runForIds(
    db,
    (placeholders) => `UPDATE thoughts SET board_group_id = NULL WHERE board_group_id IN (${placeholders})`,
    stageBoardGroupIds,
  );
  await runForIds(
    db,
    (placeholders) => `UPDATE board_thought_items SET board_group_id = NULL WHERE board_group_id IN (${placeholders})`,
    stageBoardGroupIds,
  );
  await runForIds(
    db,
    (placeholders) => `UPDATE board_item_items SET board_group_id = NULL WHERE board_group_id IN (${placeholders})`,
    stageBoardGroupIds,
  );
  await deleteLinksForEntityIds(db, linkIds);
  await runForIds(
    db,
    (placeholders) => `DELETE FROM board_groups WHERE id IN (${placeholders})`,
    stageBoardGroupIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM stages WHERE plan_id IN (${placeholders})`,
    planIds,
  );
  await runForIds(
    db,
    (placeholders) => `DELETE FROM plans WHERE id IN (${placeholders})`,
    planIds,
  );

  return planIds;
};

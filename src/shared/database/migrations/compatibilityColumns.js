import { addColumnIfNotExists } from "./addColumnIfNotExists";

export const ensureCompatibilityColumns = async (db) => {
  await addColumnIfNotExists(db, "thoughts", "deleted_at", "INTEGER DEFAULT NULL");
  await addColumnIfNotExists(db, "thoughts", "tag_label", "TEXT");
  await addColumnIfNotExists(db, "items", "deleted_at", "INTEGER DEFAULT NULL");
  await addColumnIfNotExists(db, "plans", "deleted_at", "INTEGER DEFAULT NULL");
  await addColumnIfNotExists(db, "items", "uncategorized_since", "INTEGER");
  await addColumnIfNotExists(db, "items", "detail_template_id", "TEXT");
  await addColumnIfNotExists(db, "links", "source_port", "TEXT");
  await addColumnIfNotExists(db, "links", "target_port", "TEXT");
  await addColumnIfNotExists(db, "stages", "sort_order", "INTEGER DEFAULT 0");
  await addColumnIfNotExists(db, "stages", "start_date", "TEXT");
  await addColumnIfNotExists(db, "stages", "end_date", "TEXT");
  await addColumnIfNotExists(db, "stages", "images", "TEXT");
};

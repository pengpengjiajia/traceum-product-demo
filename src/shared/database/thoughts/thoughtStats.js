import { db } from "../core";

export const getThoughtStats = async () => {
  try {
    const [typeRows, totalRow, iterationRow, monthlyRows] = await Promise.all([
      db.getAllAsync(
        `SELECT CASE WHEN type = 'booklet' THEN 'pile' ELSE type END as type,
                COUNT(*) as count
           FROM thoughts
         WHERE deleted_at IS NULL
         GROUP BY CASE WHEN type = 'booklet' THEN 'pile' ELSE type END
         ORDER BY count DESC`,
      ),
      db.getFirstAsync(
        `SELECT COUNT(*) as count FROM thoughts WHERE deleted_at IS NULL`,
      ),
      db.getFirstAsync(`SELECT COUNT(*) as count FROM thought_logs`),
      db.getAllAsync(
        `SELECT strftime('%Y-%m', datetime(created_at/1000, 'unixepoch', 'localtime')) as month,
                COUNT(*) as count
         FROM thoughts
         WHERE created_at >= ? AND deleted_at IS NULL
         GROUP BY month ORDER BY month ASC`,
        [Date.now() - 180 * 24 * 60 * 60 * 1000],
      ),
    ]);

    return {
      total: totalRow?.count || 0,
      byType: typeRows,
      iterationCount: iterationRow?.count || 0,
      monthlyTrend: monthlyRows,
    };
  } catch (e) {
    console.error("getThoughtStats failed:", e);
    return null;
  }
};

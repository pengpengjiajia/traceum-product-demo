import { db } from "../core";

export const getItemStats = async () => {
  try {
    const now = Date.now();

    const [allInHandRows, dustyStatsRow, farewellRow, trendRows, oldestItem] =
      await Promise.all([
        db.getAllAsync(
          `SELECT price, created_at, status, dusty_date
           FROM items
           WHERE deleted_at IS NULL AND status != '告别'`,
        ),
        db.getFirstAsync(
          `SELECT COUNT(*) as count,
                  AVG(julianday('now') - julianday(dusty_date)) as avgDustyDays
           FROM items
           WHERE deleted_at IS NULL AND status = '冷落期' AND dusty_date IS NOT NULL`,
        ),
        db.getFirstAsync(
          `SELECT COUNT(*) as count FROM items WHERE status = '告别' AND deleted_at IS NULL`,
        ),
        db.getAllAsync(
          `SELECT strftime('%Y-%m', datetime(created_at/1000, 'unixepoch', 'localtime')) as month,
                  COUNT(*) as count
           FROM items
           WHERE created_at >= ? AND deleted_at IS NULL
           GROUP BY month ORDER BY month ASC`,
          [now - 180 * 24 * 60 * 60 * 1000],
        ),
        db.getFirstAsync(
          `SELECT title, created_at FROM items
           WHERE deleted_at IS NULL AND status != '告别' AND title IS NOT NULL
           ORDER BY created_at ASC LIMIT 1`,
        ),
      ]);

    let totalValue = 0;
    let dailyCostSum = 0;
    let dailyCostCount = 0;
    let totalHoldingDays = 0;
    let dustyCount = 0;
    let dustyValue = 0;

    allInHandRows.forEach((row) => {
      const price = parseFloat(String(row.price || "").replace(/[^0-9.]/g, ""));
      const days = Math.max((now - (row.created_at || now)) / 86400000, 1);

      totalHoldingDays += days;

      if (!isNaN(price) && price > 0) {
        totalValue += price;
        dailyCostSum += price / days;
        dailyCostCount++;
      }

      if (row.status === "冷落期") {
        dustyCount++;
        if (!isNaN(price) && price > 0) dustyValue += price;
      }
    });

    return {
      totalItems: allInHandRows.length,
      totalValue,
      dailyCost: dailyCostCount > 0 ? Math.round(dailyCostSum * 10) / 10 : 0,
      dailyCostItemCount: dailyCostCount,
      avgHoldingDays:
        allInHandRows.length > 0
          ? Math.round(totalHoldingDays / allInHandRows.length)
          : 0,
      dustyCount,
      dustyValue: Math.round(dustyValue),
      dustyValuePct:
        totalValue > 0 && dustyValue > 0
          ? Math.round((dustyValue / totalValue) * 100)
          : 0,
      avgDustyDays: Math.round(dustyStatsRow?.avgDustyDays || 0),
      farewellCount: farewellRow?.count || 0,
      oldestItem: oldestItem
        ? {
            title: oldestItem.title,
            days: Math.round((now - oldestItem.created_at) / 86400000),
          }
        : null,
      monthlyTrend: trendRows,
    };
  } catch (e) {
    console.error("getItemStats failed:", e);
    return null;
  }
};

export const getRecentFarewellItems = async (limit = 16) => {
  try {
    return await db.getAllAsync(
      `SELECT id, title, image
       FROM items
       WHERE status = '告别'
         AND deleted_at IS NULL
       ORDER BY updated_at DESC
       LIMIT ?`,
      limit,
    );
  } catch (e) {
    console.error("getRecentFarewellItems failed:", e);
    return [];
  }
};

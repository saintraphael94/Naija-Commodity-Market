import { Router, type IRouter } from "express";
import { eq, desc, sql, count } from "drizzle-orm";
import { db, priceReportsTable, barterListingsTable, barterMatchesTable, usersTable } from "@workspace/db";
import { GetDashboardStatsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

function getBadge(trustScore: number): string {
  if (trustScore >= 50) return "Price Champion";
  if (trustScore >= 30) return "Market Expert";
  if (trustScore >= 10) return "Trusted Reporter";
  return "New Contributor";
}

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const [
    priceCountResult,
    barterCountResult,
    activeBarterResult,
    handshakeCountResult,
    userCountResult,
    topContributorsResult,
  ] = await Promise.all([
    db.select({ count: count() }).from(priceReportsTable),
    db.select({ count: count() }).from(barterListingsTable),
    db.select({ count: count() }).from(barterListingsTable).where(eq(barterListingsTable.status, "active")),
    db.select({ count: count() }).from(barterMatchesTable).where(eq(barterMatchesTable.status, "confirmed")),
    db.select({ count: count() }).from(usersTable),
    db.select().from(usersTable).orderBy(desc(usersTable.trustScore), desc(usersTable.contributionCount)).limit(5),
  ]);

  const now = new Date();
  const minus24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const minus48h = new Date(now.getTime() - 48 * 60 * 60 * 1000);

  const trendResult = await db.execute(sql`
    SELECT
      commodity,
      unit,
      AVG(CASE WHEN created_at >= ${minus24h} THEN price::numeric ELSE NULL END) AS current_avg,
      AVG(CASE WHEN created_at >= ${minus48h} AND created_at < ${minus24h} THEN price::numeric ELSE NULL END) AS previous_avg,
      COUNT(CASE WHEN created_at >= ${minus24h} THEN 1 ELSE NULL END) AS report_count
    FROM price_reports
    GROUP BY commodity, unit
    ORDER BY commodity
  `);

  const trendRows = (trendResult as unknown as { rows: unknown[] }).rows ?? trendResult;

  const priceChanges = (trendRows as unknown as Array<{
    commodity: string;
    unit: string;
    current_avg: string | null;
    previous_avg: string | null;
    report_count: string;
  }>).map((row) => {
    const currentAvg = parseFloat(row.current_avg ?? "0");
    const previousAvg = parseFloat(row.previous_avg ?? "0");
    let changePercent = 0;
    let direction = "stable";
    if (previousAvg > 0) {
      changePercent = ((currentAvg - previousAvg) / previousAvg) * 100;
      if (changePercent > 1) direction = "up";
      else if (changePercent < -1) direction = "down";
    }
    return {
      commodity: row.commodity,
      unit: row.unit,
      currentAvg,
      previousAvg,
      changePercent: Math.round(changePercent * 100) / 100,
      direction,
      reportCount: parseInt(row.report_count, 10),
    };
  });

  const topContributors = topContributorsResult.map((u) => ({
    ...u,
    badge: getBadge(u.trustScore),
    createdAt: u.createdAt.toISOString(),
  }));

  res.json(GetDashboardStatsResponse.parse({
    totalPriceReports: priceCountResult[0].count,
    totalBarterListings: barterCountResult[0].count,
    activeBarterListings: activeBarterResult[0].count,
    completedHandshakes: handshakeCountResult[0].count,
    totalUsers: userCountResult[0].count,
    priceChanges,
    topContributors,
  }));
});

export default router;

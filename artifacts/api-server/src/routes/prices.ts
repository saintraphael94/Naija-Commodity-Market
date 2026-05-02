import { Router, type IRouter } from "express";
import { eq, desc, and, sql } from "drizzle-orm";
import { db, priceReportsTable, usersTable } from "@workspace/db";
import {
  CreatePriceReportBody,
  ListPricesQueryParams,
  VerifyPriceReportParams,
  GetPriceTrendsQueryParams,
  GetPriceSummaryQueryParams,
  ListPricesResponse,
  GetPriceTrendsResponse,
  GetPriceSummaryResponse,
  VerifyPriceReportResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/prices", async (req, res): Promise<void> => {
  const params = ListPricesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { commodity, state, lga, limit: limitParam } = params.data;
  const pageLimit = limitParam ?? 50;

  const conditions = [];
  if (commodity) conditions.push(eq(priceReportsTable.commodity, commodity));
  if (state) conditions.push(eq(priceReportsTable.state, state));
  if (lga) conditions.push(eq(priceReportsTable.lga, lga));

  const reports = await db
    .select({
      id: priceReportsTable.id,
      commodity: priceReportsTable.commodity,
      unit: priceReportsTable.unit,
      price: priceReportsTable.price,
      state: priceReportsTable.state,
      lga: priceReportsTable.lga,
      verifiedCount: priceReportsTable.verifiedCount,
      createdAt: priceReportsTable.createdAt,
      reporterUsername: usersTable.username,
      reporterTrustScore: usersTable.trustScore,
    })
    .from(priceReportsTable)
    .leftJoin(usersTable, eq(priceReportsTable.reporterId, usersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(priceReportsTable.createdAt))
    .limit(pageLimit);

  const mapped = reports.map((r) => ({
    ...r,
    price: parseFloat(r.price as string),
    createdAt: r.createdAt.toISOString(),
  }));

  res.json(ListPricesResponse.parse(mapped));
});

router.post("/prices", async (req, res): Promise<void> => {
  const parsed = CreatePriceReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [report] = await db
    .insert(priceReportsTable)
    .values({
      commodity: parsed.data.commodity,
      unit: parsed.data.unit,
      price: String(parsed.data.price),
      state: parsed.data.state,
      lga: parsed.data.lga,
      reporterId: parsed.data.reporterId ?? null,
    })
    .returning();

  if (parsed.data.reporterId) {
    await db
      .update(usersTable)
      .set({
        contributionCount: sql`${usersTable.contributionCount} + 1`,
        trustScore: sql`${usersTable.trustScore} + 2`,
      })
      .where(eq(usersTable.id, parsed.data.reporterId));
  }

  const row = {
    ...report,
    price: parseFloat(report.price as string),
    createdAt: report.createdAt.toISOString(),
    reporterUsername: null,
    reporterTrustScore: null,
  };

  res.status(201).json(row);
});

router.post("/prices/:id/verify", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = VerifyPriceReportParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [updated] = await db
    .update(priceReportsTable)
    .set({ verifiedCount: sql`${priceReportsTable.verifiedCount} + 1` })
    .where(eq(priceReportsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Price report not found" });
    return;
  }

  const row = {
    ...updated,
    price: parseFloat(updated.price as string),
    createdAt: updated.createdAt.toISOString(),
    reporterUsername: null,
    reporterTrustScore: null,
  };

  res.json(VerifyPriceReportResponse.parse(row));
});

router.get("/prices/trends", async (req, res): Promise<void> => {
  const qp = GetPriceTrendsQueryParams.safeParse(req.query);
  if (!qp.success) {
    res.status(400).json({ error: qp.error.message });
    return;
  }

  const now = new Date();
  const minus24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const minus48h = new Date(now.getTime() - 48 * 60 * 60 * 1000);

  const stateCondition = qp.data.state
    ? sql`AND state = ${qp.data.state}`
    : sql``;

  const trendsResult = await db.execute(sql`
    SELECT
      commodity,
      unit,
      AVG(CASE WHEN created_at >= ${minus24h} THEN price::numeric ELSE NULL END) AS current_avg,
      AVG(CASE WHEN created_at >= ${minus48h} AND created_at < ${minus24h} THEN price::numeric ELSE NULL END) AS previous_avg,
      COUNT(CASE WHEN created_at >= ${minus24h} THEN 1 ELSE NULL END) AS report_count
    FROM price_reports
    WHERE 1=1 ${stateCondition}
    GROUP BY commodity, unit
    ORDER BY commodity
  `);

  const trendRows = (trendsResult as unknown as { rows: unknown[] }).rows ?? trendsResult;

  const result = (trendRows as unknown as Array<{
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

  res.json(GetPriceTrendsResponse.parse(result));
});

router.get("/prices/summary", async (req, res): Promise<void> => {
  const qp = GetPriceSummaryQueryParams.safeParse(req.query);
  if (!qp.success) {
    res.status(400).json({ error: qp.error.message });
    return;
  }

  const conditions = [];
  if (qp.data.commodity) conditions.push(eq(priceReportsTable.commodity, qp.data.commodity));
  if (qp.data.state) conditions.push(eq(priceReportsTable.state, qp.data.state));

  const summary = await db
    .select({
      commodity: priceReportsTable.commodity,
      unit: priceReportsTable.unit,
      state: priceReportsTable.state,
      avgPrice: sql<number>`AVG(${priceReportsTable.price}::numeric)`,
      minPrice: sql<number>`MIN(${priceReportsTable.price}::numeric)`,
      maxPrice: sql<number>`MAX(${priceReportsTable.price}::numeric)`,
      reportCount: sql<number>`COUNT(*)`,
    })
    .from(priceReportsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .groupBy(priceReportsTable.commodity, priceReportsTable.unit, priceReportsTable.state)
    .orderBy(priceReportsTable.commodity, priceReportsTable.state);

  const mapped = summary.map((s) => ({
    commodity: s.commodity,
    unit: s.unit,
    state: s.state,
    avgPrice: Math.round(parseFloat(String(s.avgPrice)) * 100) / 100,
    minPrice: parseFloat(String(s.minPrice)),
    maxPrice: parseFloat(String(s.maxPrice)),
    reportCount: parseInt(String(s.reportCount), 10),
  }));

  res.json(GetPriceSummaryResponse.parse(mapped));
});

export default router;

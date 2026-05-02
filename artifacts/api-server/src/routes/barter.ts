import { Router, type IRouter } from "express";
import { eq, desc, and, ne } from "drizzle-orm";
import { db, barterListingsTable, barterMatchesTable, usersTable } from "@workspace/db";
import {
  CreateBarterListingBody,
  GetBarterListingParams,
  UpdateBarterListingParams,
  UpdateBarterListingBody,
  GetBarterMatchesParams,
  ConfirmBarterHandshakeParams,
  ConfirmBarterHandshakeBody,
  ListBarterListingsQueryParams,
  ListBarterListingsResponse,
  GetBarterListingResponse,
  UpdateBarterListingResponse,
  GetBarterMatchesResponse,
  ConfirmBarterHandshakeResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichListing(listing: typeof barterListingsTable.$inferSelect) {
  let username: string | null = null;
  let userTrustScore: number | null = null;
  if (listing.userId) {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, listing.userId));
    if (user) {
      username = user.username;
      userTrustScore = user.trustScore;
    }
  }
  return {
    ...listing,
    username,
    userTrustScore,
    createdAt: listing.createdAt.toISOString(),
  };
}

router.get("/barter", async (req, res): Promise<void> => {
  const qp = ListBarterListingsQueryParams.safeParse(req.query);
  if (!qp.success) {
    res.status(400).json({ error: qp.error.message });
    return;
  }

  const conditions = [];
  if (qp.data.state) conditions.push(eq(barterListingsTable.state, qp.data.state));
  if (qp.data.lga) conditions.push(eq(barterListingsTable.lga, qp.data.lga));
  if (qp.data.offerType) conditions.push(eq(barterListingsTable.offerType, qp.data.offerType));
  if (qp.data.status) conditions.push(eq(barterListingsTable.status, qp.data.status));

  const listings = await db
    .select()
    .from(barterListingsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(barterListingsTable.createdAt))
    .limit(50);

  const enriched = await Promise.all(listings.map(enrichListing));
  res.json(ListBarterListingsResponse.parse(enriched));
});

router.post("/barter", async (req, res): Promise<void> => {
  const parsed = CreateBarterListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [listing] = await db
    .insert(barterListingsTable)
    .values({
      userId: parsed.data.userId ?? null,
      offerType: parsed.data.offerType,
      offerDescription: parsed.data.offerDescription,
      needType: parsed.data.needType,
      needDescription: parsed.data.needDescription,
      state: parsed.data.state,
      lga: parsed.data.lga,
    })
    .returning();

  const enriched = await enrichListing(listing);
  res.status(201).json(enriched);
});

router.get("/barter/:id/matches", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetBarterMatchesParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [source] = await db
    .select()
    .from(barterListingsTable)
    .where(eq(barterListingsTable.id, params.data.id));

  if (!source) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  // Matching algorithm: find listings where:
  // 1. Their offerType/offerDescription matches what source needs
  // 2. Their needType/needDescription relates to what source offers
  // 3. Same state preferred, or nearby
  // 4. Not the same listing, must be active
  const keywords = source.needDescription.toLowerCase().split(/\s+/).filter(w => w.length > 3);

  const candidates = await db
    .select()
    .from(barterListingsTable)
    .where(and(
      ne(barterListingsTable.id, source.id),
      eq(barterListingsTable.status, "active"),
      eq(barterListingsTable.offerType, source.needType),
    ))
    .orderBy(desc(barterListingsTable.createdAt))
    .limit(20);

  // Score by keyword overlap and same location
  const scored = candidates.map((c) => {
    const offerLower = c.offerDescription.toLowerCase();
    const needLower = c.needDescription.toLowerCase();
    let score = 0;
    keywords.forEach((kw) => {
      if (offerLower.includes(kw)) score += 3;
      if (needLower.includes(kw)) score += 1;
    });
    if (c.state === source.state) score += 5;
    if (c.lga === source.lga) score += 3;
    return { ...c, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const enriched = await Promise.all(scored.slice(0, 10).map(enrichListing));
  res.json(GetBarterMatchesResponse.parse(enriched));
});

router.get("/barter/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetBarterListingParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [listing] = await db
    .select()
    .from(barterListingsTable)
    .where(eq(barterListingsTable.id, params.data.id));

  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  const enriched = await enrichListing(listing);
  res.json(GetBarterListingResponse.parse(enriched));
});

router.patch("/barter/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateBarterListingParams.safeParse({ id: rawId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBarterListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db
    .update(barterListingsTable)
    .set({ status: parsed.data.status })
    .where(eq(barterListingsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  const enriched = await enrichListing(updated);
  res.json(UpdateBarterListingResponse.parse(enriched));
});

router.post("/barter/:id/handshake", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = ConfirmBarterHandshakeParams.safeParse({ id: rawId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = ConfirmBarterHandshakeBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [match] = await db
    .insert(barterMatchesTable)
    .values({
      listing1Id: params.data.id,
      listing2Id: body.data.matchedListingId,
      status: "confirmed",
    })
    .returning();

  // Mark both listings as matched
  await db
    .update(barterListingsTable)
    .set({ status: "matched" })
    .where(eq(barterListingsTable.id, params.data.id));

  await db
    .update(barterListingsTable)
    .set({ status: "matched" })
    .where(eq(barterListingsTable.id, body.data.matchedListingId));

  res.json(ConfirmBarterHandshakeResponse.parse({
    ...match,
    createdAt: match.createdAt.toISOString(),
  }));
});

export default router;

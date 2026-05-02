import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  CreateUserBody,
  GetUserParams,
  GetUserResponse,
  GetUserLeaderboardResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getBadge(trustScore: number): string {
  if (trustScore >= 50) return "Price Champion";
  if (trustScore >= 30) return "Market Expert";
  if (trustScore >= 10) return "Trusted Reporter";
  return "New Contributor";
}

router.post("/users", async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, parsed.data.username))
    .limit(1);

  if (existing.length > 0) {
    const user = existing[0];
    const badge = getBadge(user.trustScore);
    res.status(200).json(GetUserResponse.parse({ ...user, badge, createdAt: user.createdAt.toISOString() }));
    return;
  }

  const [user] = await db
    .insert(usersTable)
    .values({ ...parsed.data, badge: "New Contributor" })
    .returning();

  res.status(201).json(GetUserResponse.parse({ ...user, badge: "New Contributor", createdAt: user.createdAt.toISOString() }));
});

router.get("/users/leaderboard", async (req, res): Promise<void> => {
  const users = await db
    .select()
    .from(usersTable)
    .orderBy(desc(usersTable.trustScore), desc(usersTable.contributionCount))
    .limit(20);

  const withBadges = users.map((u) => ({ ...u, badge: getBadge(u.trustScore), createdAt: u.createdAt.toISOString() }));
  res.json(GetUserLeaderboardResponse.parse(withBadges));
});

router.get("/users/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetUserParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, params.data.id));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(GetUserResponse.parse({ ...user, badge: getBadge(user.trustScore), createdAt: user.createdAt.toISOString() }));
});

export default router;

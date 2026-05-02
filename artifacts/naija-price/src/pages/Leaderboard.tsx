import { useGetUserLeaderboard } from "@workspace/api-client-react";
import { Trophy, TrendingUp, Star, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getTrustBadge } from "@/lib/constants";

const rankColors = [
  "bg-accent text-accent-foreground",
  "bg-muted text-foreground",
  "bg-orange-100 text-orange-700",
];

export default function Leaderboard() {
  const { data: users, isLoading } = useGetUserLeaderboard();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Leaderboard</h1>
        <p className="text-xs text-muted-foreground">Top contributors keeping Nigeria's prices transparent</p>
      </div>

      {/* Top 3 Podium */}
      {!isLoading && users && users.length >= 3 && (
        <div className="grid grid-cols-3 gap-2">
          {[1, 0, 2].map((idx) => {
            const user = users[idx];
            if (!user) return null;
            const badge = getTrustBadge(user.trustScore);
            const rank = idx + 1;
            return (
              <div
                key={user.id}
                className={`flex flex-col items-center p-3 rounded-xl border ${
                  idx === 0
                    ? "bg-accent/10 border-accent/30 -mt-3"
                    : "bg-card border-border"
                }`}
                data-testid={`card-podium-${rank}`}
              >
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold mb-1 ${rankColors[idx] ?? "bg-muted"}`}>
                  {idx === 0 ? <Trophy className="w-5 h-5" /> : rank}
                </div>
                <p className="text-xs font-bold text-center line-clamp-1">{user.username}</p>
                <p className="text-xs text-primary font-semibold">{user.trustScore} pts</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Trust Score Explanation */}
      <Card className="border border-primary/20 bg-primary/5">
        <CardContent className="p-3">
          <p className="text-xs font-semibold text-primary mb-2">Trust Score Levels</p>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { min: 0, label: "New Contributor", color: "bg-muted text-muted-foreground" },
              { min: 10, label: "Trusted Reporter", color: "bg-green-100 text-green-700" },
              { min: 30, label: "Market Expert", color: "bg-blue-100 text-blue-700" },
              { min: 50, label: "Price Champion", color: "bg-primary text-primary-foreground" },
            ].map((level) => (
              <div key={level.min} className="flex items-center gap-1.5">
                <Badge className={`text-xs px-1.5 py-0 ${level.color}`}>{level.label}</Badge>
                <span className="text-xs text-muted-foreground">{level.min}+</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Full List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : !users || users.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No contributors yet. Report prices to earn your place here!
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {users.map((user, i) => {
            const badge = getTrustBadge(user.trustScore);
            return (
              <Card key={user.id} className="border border-border" data-testid={`card-user-${user.id}`}>
                <CardContent className="p-3 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                    i === 0 ? rankColors[0] : i === 1 ? rankColors[1] : i === 2 ? rankColors[2] : "bg-muted text-muted-foreground"
                  }`}>
                    {i < 3 ? (i === 0 ? <Trophy className="w-4 h-4" /> : i + 1) : i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold truncate">{user.username}</p>
                      <Badge className={`text-xs px-1.5 py-0 ${badge.colorClass}`}>{badge.label}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {user.state ?? "Nigeria"} · {user.contributionCount} contributions
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-lg font-bold text-primary" data-testid={`text-score-${user.id}`}>{user.trustScore}</p>
                    <p className="text-xs text-muted-foreground">points</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

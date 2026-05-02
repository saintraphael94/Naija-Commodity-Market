import { useGetDashboardStats } from "@workspace/api-client-react";
import { TrendingUp, TrendingDown, Minus, Users, ArrowLeftRight, ShieldCheck, Handshake } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNaira, getTrustBadge } from "@/lib/constants";
import { Link } from "wouter";

function TrendCard({ trend }: { trend: { commodity: string; unit: string; currentAvg: number; previousAvg: number; changePercent: number; direction: string; reportCount: number } }) {
  const isUp = trend.direction === "up";
  const isDown = trend.direction === "down";

  const commodityColors: Record<string, string> = {
    Rice: "bg-amber-50 border-amber-200",
    Fuel: "bg-red-50 border-red-200",
    Cement: "bg-stone-50 border-stone-200",
    Gas: "bg-blue-50 border-blue-200",
  };
  const bgClass = commodityColors[trend.commodity] ?? "bg-card border-border";

  return (
    <Card className={`border ${bgClass}`} data-testid={`card-trend-${trend.commodity.toLowerCase()}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{trend.commodity}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{trend.unit}</p>
            <p className="text-xl font-bold text-foreground mt-1">
              {trend.currentAvg > 0 ? formatNaira(trend.currentAvg) : "N/A"}
            </p>
          </div>
          <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${
            isUp ? "bg-red-100 text-red-600" : isDown ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"
          }`}>
            {isUp ? <TrendingUp className="w-3 h-3" /> : isDown ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
            {trend.changePercent !== 0 ? `${Math.abs(trend.changePercent).toFixed(1)}%` : "Stable"}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">{trend.reportCount} reports today</p>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading } = useGetDashboardStats();

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-primary rounded-2xl p-5 text-primary-foreground">
        <p className="text-sm font-medium opacity-80">Real-time market intelligence</p>
        <h1 className="text-2xl font-bold mt-1">Track Prices.<br />Trade Smarter.</h1>
        <p className="text-xs mt-2 opacity-70">Crowdsourced from Nigerians across all 36 states</p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Price Reports", value: stats?.totalPriceReports, icon: TrendingUp, color: "text-primary" },
          { label: "Active Swaps", value: stats?.activeBarterListings, icon: ArrowLeftRight, color: "text-accent" },
          { label: "Contributors", value: stats?.totalUsers, icon: Users, color: "text-blue-500" },
          { label: "Handshakes", value: stats?.completedHandshakes, icon: Handshake, color: "text-green-600" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="border border-border">
            <CardContent className="p-3 flex items-center gap-3">
              <div className={`${color} bg-muted rounded-lg p-2`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                {isLoading ? <Skeleton className="h-5 w-12" /> : <p className="text-lg font-bold">{value ?? 0}</p>}
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Price Trends */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-foreground">24h Price Movement</h2>
          <Link href="/prices">
            <span className="text-xs text-primary font-semibold hover:underline" data-testid="link-view-all-prices">View All</span>
          </Link>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
        ) : stats?.priceChanges && stats.priceChanges.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {stats.priceChanges.map((trend) => (
              <TrendCard key={`${trend.commodity}-${trend.unit}`} trend={trend} />
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="p-6 text-center text-muted-foreground text-sm">
              No price data yet. Be the first to report!
            </CardContent>
          </Card>
        )}
      </section>

      {/* Top Contributors */}
      {stats?.topContributors && stats.topContributors.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-foreground">Top Contributors</h2>
            <Link href="/leaderboard">
              <span className="text-xs text-primary font-semibold hover:underline" data-testid="link-view-leaderboard">Leaderboard</span>
            </Link>
          </div>
          <div className="space-y-2">
            {stats.topContributors.slice(0, 3).map((user, i) => {
              const badge = getTrustBadge(user.trustScore);
              return (
                <div key={user.id} className="flex items-center gap-3 bg-card border border-border rounded-xl p-3" data-testid={`card-contributor-${user.id}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    i === 0 ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
                  }`}>
                    {i + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{user.username}</p>
                    <p className="text-xs text-muted-foreground">{user.state ?? "Nigeria"}</p>
                  </div>
                  <div className="text-right">
                    <Badge className={`text-xs ${badge.colorClass}`}>{badge.label}</Badge>
                    <p className="text-xs text-muted-foreground mt-1">{user.trustScore} pts</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recent Barter */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-foreground">Active Swaps</h2>
          <Link href="/barter">
            <span className="text-xs text-primary font-semibold hover:underline" data-testid="link-view-barter">View All</span>
          </Link>
        </div>
        <Card className="border border-accent/30 bg-accent/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
                <ArrowLeftRight className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-sm font-semibold">Barter Matcher Active</p>
                <p className="text-xs text-muted-foreground">{stats?.activeBarterListings ?? 0} listings seeking matches</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

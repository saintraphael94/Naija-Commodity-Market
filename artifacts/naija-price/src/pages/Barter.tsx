import { useState } from "react";
import { useListBarterListings, getListBarterListingsQueryKey } from "@workspace/api-client-react";
import { MapPin, Clock, ArrowRight, Briefcase, Package, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getTrustBadge, STATES } from "@/lib/constants";
import { Link } from "wouter";

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function Barter() {
  const [state, setState] = useState("all");
  const [offerType, setOfferType] = useState("all");

  const params = {
    status: "active",
    ...(state !== "all" ? { state } : {}),
    ...(offerType !== "all" ? { offerType } : {}),
  };

  const { data: listings, isLoading } = useListBarterListings(params, {
    query: { queryKey: getListBarterListingsQueryKey(params) },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Barter Matcher</h1>
          <p className="text-xs text-muted-foreground">Skills and goods exchange</p>
        </div>
        <Link href="/barter/new">
          <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="button-new-listing">
            Post Swap
          </Button>
        </Link>
      </div>

      {/* Info Banner */}
      <div className="bg-accent/10 border border-accent/30 rounded-xl p-3 text-xs text-foreground">
        <strong>How it works:</strong> List what you have (skill or goods) and what you need. Our algorithm finds your best match.
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 gap-2">
        <Select value={state} onValueChange={setState}>
          <SelectTrigger data-testid="select-barter-state" className="text-sm">
            <SelectValue placeholder="All States" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All States</SelectItem>
            {STATES.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={offerType} onValueChange={setOfferType}>
          <SelectTrigger data-testid="select-offer-type" className="text-sm">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="skill">Skills</SelectItem>
            <SelectItem value="goods">Goods</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Listings */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      ) : !listings || listings.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center">
            <Search className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">No active listings</p>
            <p className="text-xs text-muted-foreground mt-1">Be the first to post a swap</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {listings.map((listing) => {
            const badge = listing.userTrustScore != null ? getTrustBadge(listing.userTrustScore) : null;
            const isSkill = listing.offerType === "skill";
            return (
              <Link key={listing.id} href={`/barter/${listing.id}`}>
                <Card className="border border-border hover:shadow-md transition-shadow cursor-pointer" data-testid={`card-barter-${listing.id}`}>
                  <CardContent className="p-4">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Badge className={`text-xs ${isSkill ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"}`}>
                          {isSkill ? <Briefcase className="w-3 h-3 mr-1 inline" /> : <Package className="w-3 h-3 mr-1 inline" />}
                          {isSkill ? "Skill" : "Goods"}
                        </Badge>
                        {listing.username && (
                          <span className="text-xs text-muted-foreground">by {listing.username}</span>
                        )}
                      </div>
                      {badge && (
                        <Badge className={`text-xs ${badge.colorClass}`}>{badge.label}</Badge>
                      )}
                    </div>

                    {/* Offer → Need */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-muted rounded-lg p-2">
                        <p className="text-xs text-muted-foreground font-medium mb-0.5">Offering</p>
                        <p className="text-sm font-semibold line-clamp-2" data-testid={`text-offer-${listing.id}`}>{listing.offerDescription}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1 bg-primary/5 border border-primary/20 rounded-lg p-2">
                        <p className="text-xs text-primary font-medium mb-0.5">Seeking</p>
                        <p className="text-sm font-semibold line-clamp-2 text-primary" data-testid={`text-need-${listing.id}`}>{listing.needDescription}</p>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>{listing.lga}, {listing.state}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{timeAgo(listing.createdAt)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useParams, useLocation } from "wouter";
import {
  useGetBarterListing, useGetBarterMatches, useConfirmBarterHandshake,
  useUpdateBarterListing, getListBarterListingsQueryKey, getGetBarterListingQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MapPin, Clock, ArrowRight, Handshake, Briefcase, Package, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getTrustBadge } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function BarterDetail() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id ?? "0", 10);
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: listing, isLoading } = useGetBarterListing(id, {
    query: { enabled: !!id, queryKey: getGetBarterListingQueryKey(id) },
  });

  const { data: matches, isLoading: matchesLoading } = useGetBarterMatches(id, {
    query: { enabled: !!id && listing?.status === "active" },
  });

  const handshake = useConfirmBarterHandshake();
  const updateListing = useUpdateBarterListing();

  function handleHandshake(matchedListingId: number) {
    handshake.mutate(
      { id, data: { matchedListingId } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetBarterListingQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getListBarterListingsQueryKey({}) });
          toast({ title: "Handshake confirmed!", description: "The deal has been confirmed. Contact the other party to complete the exchange." });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to confirm handshake.", variant: "destructive" });
        },
      }
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Listing not found</p>
        <Button variant="link" onClick={() => navigate("/barter")}>Back to Barter</Button>
      </div>
    );
  }

  const badge = listing.userTrustScore != null ? getTrustBadge(listing.userTrustScore) : null;
  const isSkill = listing.offerType === "skill";
  const isMatched = listing.status === "matched";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/barter")} data-testid="button-back">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-xl font-bold">Swap Details</h1>
          <p className="text-xs text-muted-foreground">{timeAgo(listing.createdAt)}</p>
        </div>
      </div>

      {isMatched && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-3 flex items-center gap-2 text-green-700 text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span className="font-medium">This swap has been matched!</span>
        </div>
      )}

      {/* Listing Card */}
      <Card className="border border-border" data-testid="card-listing-detail">
        <CardContent className="p-4 space-y-4">
          {/* User info */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                {listing.username?.[0]?.toUpperCase() ?? "?"}
              </div>
              <div>
                <p className="text-sm font-semibold">{listing.username ?? "Anonymous"}</p>
                <p className="text-xs text-muted-foreground">{listing.state}, {listing.lga}</p>
              </div>
            </div>
            {badge && <Badge className={`text-xs ${badge.colorClass}`}>{badge.label}</Badge>}
          </div>

          {/* Offer → Need */}
          <div className="space-y-2">
            <div className="bg-muted rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <Badge className={`text-xs ${isSkill ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"}`}>
                  {isSkill ? <Briefcase className="w-3 h-3 mr-1 inline" /> : <Package className="w-3 h-3 mr-1 inline" />}
                  Offering {isSkill ? "Skill" : "Goods"}
                </Badge>
              </div>
              <p className="text-sm font-semibold" data-testid="text-listing-offer">{listing.offerDescription}</p>
            </div>

            <div className="flex items-center justify-center">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <ArrowRight className="w-4 h-4" />
                <span>In exchange for</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <Badge className={`text-xs ${listing.needType === "skill" ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"}`}>
                  {listing.needType === "skill" ? <Briefcase className="w-3 h-3 mr-1 inline" /> : <Package className="w-3 h-3 mr-1 inline" />}
                  Seeking {listing.needType === "skill" ? "Skill" : "Goods"}
                </Badge>
              </div>
              <p className="text-sm font-semibold text-primary" data-testid="text-listing-need">{listing.needDescription}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="w-3 h-3" />
            <span>{listing.lga}, {listing.state}</span>
          </div>
        </CardContent>
      </Card>

      {/* Matches */}
      {!isMatched && (
        <section>
          <h2 className="font-bold text-foreground mb-3">Algorithm Matches</h2>
          {matchesLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
            </div>
          ) : !matches || matches.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                No matches found yet. Check back as more people list swaps.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {matches.map((match) => {
                const matchBadge = match.userTrustScore != null ? getTrustBadge(match.userTrustScore) : null;
                return (
                  <Card key={match.id} className="border border-primary/20 bg-primary/2" data-testid={`card-match-${match.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-sm font-semibold">{match.username ?? "Anonymous"}</p>
                          <p className="text-xs text-muted-foreground">{match.lga}, {match.state}</p>
                        </div>
                        {matchBadge && <Badge className={`text-xs ${matchBadge.colorClass}`}>{matchBadge.label}</Badge>}
                      </div>
                      <div className="flex items-center gap-2 mb-3">
                        <div className="flex-1 text-xs bg-muted rounded-lg p-2">
                          <p className="text-muted-foreground mb-0.5">Offers</p>
                          <p className="font-medium line-clamp-2">{match.offerDescription}</p>
                        </div>
                        <ArrowRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                        <div className="flex-1 text-xs bg-primary/5 rounded-lg p-2">
                          <p className="text-primary mb-0.5">Needs</p>
                          <p className="font-medium line-clamp-2">{match.needDescription}</p>
                        </div>
                      </div>
                      <Button
                        className="w-full h-9 bg-primary text-primary-foreground text-sm"
                        onClick={() => handleHandshake(match.id)}
                        disabled={handshake.isPending}
                        data-testid={`button-handshake-${match.id}`}
                      >
                        <Handshake className="w-4 h-4 mr-2" />
                        Confirm Handshake
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

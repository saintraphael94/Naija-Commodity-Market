import { useState } from "react";
import { useListPrices, useVerifyPriceReport, getListPricesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, MapPin, Clock, ChevronDown, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNaira, getTrustBadge, COMMODITIES, STATES } from "@/lib/constants";
import { Link } from "wouter";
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

const commodityIcons: Record<string, string> = {
  Rice: "🌾",
  Fuel: "⛽",
  Cement: "🏗️",
  Gas: "🔥",
};

export default function Prices() {
  const [commodity, setCommodity] = useState<string>("all");
  const [state, setState] = useState<string>("all");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const params = {
    ...(commodity !== "all" ? { commodity } : {}),
    ...(state !== "all" ? { state } : {}),
    limit: 50,
  };

  const { data: prices, isLoading } = useListPrices(params, {
    query: { queryKey: getListPricesQueryKey(params) },
  });

  const verify = useVerifyPriceReport();

  function handleVerify(id: number) {
    verify.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPricesQueryKey(params) });
        toast({ title: "Verified!", description: "Thanks for confirming this price." });
      },
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Price Tracker</h1>
          <p className="text-xs text-muted-foreground">Crowdsourced from local markets</p>
        </div>
        <Link href="/prices/report">
          <Button size="sm" className="bg-primary text-primary-foreground" data-testid="button-report-price-header">
            Report Price
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 gap-2">
        <Select value={commodity} onValueChange={setCommodity}>
          <SelectTrigger data-testid="select-commodity" className="text-sm">
            <SelectValue placeholder="All Commodities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Commodities</SelectItem>
            {COMMODITIES.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger data-testid="select-state" className="text-sm">
            <SelectValue placeholder="All States" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All States</SelectItem>
            {STATES.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Price List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      ) : !prices || prices.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center">
            <Search className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">No prices found</p>
            <p className="text-xs text-muted-foreground mt-1">Try different filters or report a price</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {prices.map((report) => {
            const badge = report.reporterTrustScore != null ? getTrustBadge(report.reporterTrustScore) : null;
            return (
              <Card key={report.id} className="border border-border hover:shadow-sm transition-shadow" data-testid={`card-price-${report.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="text-2xl mt-0.5">{commodityIcons[report.commodity] ?? "📦"}</div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm">{report.commodity}</span>
                          <span className="text-xs text-muted-foreground">({report.unit})</span>
                        </div>
                        <p className="text-xl font-bold text-foreground mt-0.5" data-testid={`text-price-${report.id}`}>
                          {formatNaira(report.price)}
                        </p>
                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                          <MapPin className="w-3 h-3" />
                          <span>{report.lga}, {report.state}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex flex-col items-end gap-1">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>{timeAgo(report.createdAt)}</span>
                      </div>
                      {report.verifiedCount > 0 && (
                        <div className="flex items-center gap-1 text-xs text-green-600">
                          <ShieldCheck className="w-3 h-3" />
                          <span>{report.verifiedCount} verified</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-border">
                    <div className="flex items-center gap-2">
                      {report.reporterUsername && (
                        <span className="text-xs text-muted-foreground">by {report.reporterUsername}</span>
                      )}
                      {badge && (
                        <Badge className={`text-xs px-1.5 py-0 ${badge.colorClass}`}>{badge.label}</Badge>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs border-green-300 text-green-700 hover:bg-green-50"
                      onClick={() => handleVerify(report.id)}
                      disabled={verify.isPending}
                      data-testid={`button-verify-${report.id}`}
                    >
                      <ShieldCheck className="w-3 h-3 mr-1" />
                      Verify
                    </Button>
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

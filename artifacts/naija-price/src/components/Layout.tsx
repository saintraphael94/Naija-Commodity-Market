import { Link, useLocation } from "wouter";
import { LayoutDashboard, TrendingUp, ArrowLeftRight, Trophy, Plus, X, DollarSign, Repeat } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const navItems = [
  { href: "/", icon: LayoutDashboard, label: "Home" },
  { href: "/prices", icon: TrendingUp, label: "Prices" },
  { href: "/barter", icon: ArrowLeftRight, label: "Barter" },
  { href: "/leaderboard", icon: Trophy, label: "Leaders" },
];

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location, navigate] = useLocation();
  const [fabOpen, setFabOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-primary text-primary-foreground shadow-md">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-white/20 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span className="font-bold text-lg tracking-tight">NaijaPrice</span>
          </div>
          <span className="text-xs bg-white/20 px-2 py-1 rounded-full font-medium">
            Community Powered
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 py-4 pb-24 md:pb-6">
        {children}
      </main>

      {/* Floating Action Button */}
      <button
        data-testid="button-fab"
        onClick={() => setFabOpen(true)}
        className="fixed bottom-20 right-4 md:bottom-6 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-xl flex items-center justify-center z-50 hover:scale-105 transition-transform active:scale-95"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border md:hidden">
        <div className="max-w-2xl mx-auto flex">
          {navItems.map(({ href, icon: Icon, label }) => {
            const isActive = href === "/" ? location === "/" : location.startsWith(href);
            return (
              <Link key={href} href={href} className="flex-1">
                <button
                  data-testid={`nav-${label.toLowerCase()}`}
                  className={`w-full flex flex-col items-center gap-1 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? "stroke-[2.5]" : ""}`} />
                  {label}
                </button>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* FAB Sheet */}
      <Sheet open={fabOpen} onOpenChange={setFabOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl pb-8">
          <SheetHeader className="mb-4">
            <SheetTitle className="text-center">What would you like to do?</SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
            <Button
              data-testid="button-report-price"
              variant="outline"
              className="h-auto py-4 flex flex-col gap-2 border-primary/30 hover:bg-primary/5"
              onClick={() => { setFabOpen(false); navigate("/prices/report"); }}
            >
              <DollarSign className="w-6 h-6 text-primary" />
              <span className="text-sm font-semibold">Report Price</span>
              <span className="text-xs text-muted-foreground">Share a market price</span>
            </Button>
            <Button
              data-testid="button-post-swap"
              variant="outline"
              className="h-auto py-4 flex flex-col gap-2 border-accent/30 hover:bg-accent/5"
              onClick={() => { setFabOpen(false); navigate("/barter/new"); }}
            >
              <Repeat className="w-6 h-6 text-accent" />
              <span className="text-sm font-semibold">Post Swap</span>
              <span className="text-xs text-muted-foreground">List a barter offer</span>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

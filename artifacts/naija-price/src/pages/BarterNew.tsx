import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateBarterListing, getListBarterListingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { STATES, LGAS_BY_STATE } from "@/lib/constants";

const schema = z.object({
  offerType: z.enum(["skill", "goods"], { required_error: "Select what you're offering" }),
  offerDescription: z.string().min(5, "Describe what you're offering (min 5 chars)"),
  needType: z.enum(["skill", "goods"], { required_error: "Select what you need" }),
  needDescription: z.string().min(5, "Describe what you need (min 5 chars)"),
  state: z.string().min(1, "Select your state"),
  lga: z.string().min(1, "Enter your LGA"),
});

type FormValues = z.infer<typeof schema>;

export default function BarterNew() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const create = useCreateBarterListing();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { offerType: "skill", offerDescription: "", needType: "goods", needDescription: "", state: "", lga: "" },
  });

  const selectedState = form.watch("state");
  const lgas = selectedState ? (LGAS_BY_STATE[selectedState] ?? []) : [];

  function onSubmit(values: FormValues) {
    create.mutate(
      { data: { ...values, userId: null } },
      {
        onSuccess: (listing) => {
          queryClient.invalidateQueries({ queryKey: getListBarterListingsQueryKey({}) });
          toast({ title: "Listing posted!", description: "Your barter listing is now live." });
          navigate(`/barter/${listing.id}`);
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to create listing.", variant: "destructive" });
        },
      }
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/barter")} data-testid="button-back">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-xl font-bold">Post a Swap</h1>
          <p className="text-xs text-muted-foreground">Offer skills or goods, get what you need</p>
        </div>
      </div>

      <Card className="border border-border">
        <CardContent className="pt-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              {/* What you're offering */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-foreground border-b border-border pb-2">What I Have</h3>
                <FormField
                  control={form.control}
                  name="offerType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-offer-type">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="skill">Skill / Service</SelectItem>
                          <SelectItem value="goods">Goods / Items</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="offerDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          data-testid="input-offer-description"
                          placeholder="e.g. 2 hours of graphic design work"
                          rows={2}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* What you need */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-foreground border-b border-border pb-2">What I Need</h3>
                <FormField
                  control={form.control}
                  name="needType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-need-type">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="skill">Skill / Service</SelectItem>
                          <SelectItem value="goods">Goods / Items</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="needDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          data-testid="input-need-description"
                          placeholder="e.g. 1 bag of 50kg rice"
                          rows={2}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Location */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-foreground border-b border-border pb-2">Your Location</h3>
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State</FormLabel>
                        <Select value={field.value} onValueChange={(v) => { field.onChange(v); form.setValue("lga", ""); }}>
                          <FormControl>
                            <SelectTrigger data-testid="select-barter-new-state">
                              <SelectValue placeholder="State" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {STATES.map((s) => (
                              <SelectItem key={s} value={s}>{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lga"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>LGA</FormLabel>
                        {lgas.length > 0 ? (
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger data-testid="select-barter-new-lga">
                                <SelectValue placeholder="LGA" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {lgas.map((l) => (
                                <SelectItem key={l} value={l}>{l}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <FormControl>
                            <Input data-testid="input-barter-lga" placeholder="Enter LGA" {...field} />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
                disabled={create.isPending}
                data-testid="button-submit-listing"
              >
                {create.isPending ? "Posting..." : "Post Swap Listing"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

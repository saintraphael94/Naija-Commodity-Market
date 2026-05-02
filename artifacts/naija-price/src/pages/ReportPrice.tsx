import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreatePriceReport, getListPricesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { COMMODITIES, STATES, LGAS_BY_STATE } from "@/lib/constants";

const schema = z.object({
  commodity: z.string().min(1, "Select a commodity"),
  unit: z.string().min(1),
  price: z.coerce.number().positive("Enter a valid price"),
  state: z.string().min(1, "Select a state"),
  lga: z.string().min(1, "Select an LGA"),
  reporterName: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function ReportPrice() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createReport = useCreatePriceReport();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { commodity: "", unit: "", price: 0, state: "", lga: "", reporterName: "" },
  });

  const selectedCommodity = form.watch("commodity");
  const selectedState = form.watch("state");
  const lgas = selectedState ? (LGAS_BY_STATE[selectedState] ?? []) : [];

  function onCommodityChange(val: string) {
    const c = COMMODITIES.find((x) => x.id === val);
    if (c) form.setValue("unit", c.unit === "bag" ? "50kg bag" : c.unit === "litre" ? "per litre" : c.unit === "kg" ? "per kg" : c.unit);
    form.setValue("commodity", val);
  }

  function onSubmit(values: FormValues) {
    createReport.mutate(
      { data: { commodity: values.commodity, unit: values.unit, price: values.price, state: values.state, lga: values.lga } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPricesQueryKey({}) });
          toast({ title: "Price reported!", description: "Thank you for contributing. Your trust score has been updated." });
          navigate("/prices");
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to submit. Please try again.", variant: "destructive" });
        },
      }
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/prices")} data-testid="button-back">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-xl font-bold">Report a Price</h1>
          <p className="text-xs text-muted-foreground">Help your community track market prices</p>
        </div>
      </div>

      <Card className="border border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-muted-foreground font-medium">Your report earns you +2 trust points</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="commodity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Commodity</FormLabel>
                    <Select value={field.value} onValueChange={onCommodityChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-report-commodity">
                          <SelectValue placeholder="Select commodity" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {COMMODITIES.map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (NGN ₦)</FormLabel>
                    <FormControl>
                      <Input
                        data-testid="input-price"
                        type="number"
                        placeholder="e.g. 82000"
                        {...field}
                        className="text-lg font-semibold"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="state"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>State</FormLabel>
                      <Select value={field.value} onValueChange={(v) => { field.onChange(v); form.setValue("lga", ""); }}>
                        <FormControl>
                          <SelectTrigger data-testid="select-report-state">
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
                            <SelectTrigger data-testid="select-report-lga">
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
                          <Input data-testid="input-lga" placeholder="Enter LGA" {...field} />
                        </FormControl>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-primary text-primary-foreground"
                disabled={createReport.isPending}
                data-testid="button-submit-price"
              >
                {createReport.isPending ? "Submitting..." : "Submit Price Report"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

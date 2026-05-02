export const COMMODITIES = [
  { id: "Rice", name: "Rice (50kg bag)", unit: "bag" },
  { id: "Fuel", name: "Fuel (PMS, per litre)", unit: "litre" },
  { id: "Cement", name: "Cement (per bag)", unit: "bag" },
  { id: "Gas", name: "Gas (per kg)", unit: "kg" },
];

export const STATES = [
  "Lagos",
  "Abuja (FCT)",
  "Kano",
  "Rivers",
  "Oyo",
  "Kaduna",
  "Delta",
  "Anambra",
  "Enugu",
  "Imo"
];

export const LGAS_BY_STATE: Record<string, string[]> = {
  "Lagos": ["Ikeja", "Surulere", "Alimosho"],
  "Abuja (FCT)": ["Garki", "Wuse", "Mactama", "Maitama"],
  "Kano": ["Fagge", "Dala"]
};

export function getTrustBadge(score: number): { label: string; colorClass: string } {
  if (score >= 50) return { label: "Price Champion", colorClass: "bg-primary text-primary-foreground" };
  if (score >= 30) return { label: "Market Expert", colorClass: "bg-blue-600 text-white" };
  if (score >= 10) return { label: "Trusted Reporter", colorClass: "bg-green-600 text-white" };
  return { label: "New Contributor", colorClass: "bg-muted text-muted-foreground" };
}

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount);
}

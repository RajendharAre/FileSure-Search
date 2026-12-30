/** Display formatting. Presentation only: none of this is used by search. */

const RUPEES = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** 200000 -> "₹2,00,000" (Indian digit grouping). */
export function formatRupees(amount: number): string {
  return RUPEES.format(amount);
}

/** "2023-07-22" -> "22 Jul 2023". Parsed as UTC so the day never shifts with the viewer's timezone. */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

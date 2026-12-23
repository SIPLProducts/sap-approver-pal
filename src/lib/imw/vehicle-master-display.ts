/** Keep SAP quantity precision and trailing zeroes unchanged for display. */
export function rawVehicleApprovalQuantity(value: unknown): string {
  if (value === null || value === undefined || String(value).trim() === "") return "—";
  return String(value);
}

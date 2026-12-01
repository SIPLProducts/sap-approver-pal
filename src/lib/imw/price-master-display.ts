/** CHECK_90 is a read-only SAP flag, separate from table row selection. */
export function isPriceMasterCheck90Checked(value: unknown): boolean {
  return typeof value === "string" && value.trim().toUpperCase() === "X";
}
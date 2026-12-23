/** CHECK_90 is a read-only SAP flag, separate from table row selection. */
export function isPriceMasterCheck90Checked(value: unknown): boolean {
  return typeof value === "string" && value.trim().toUpperCase() === "X";
}
/** Convert an SAP-backed date to the value required by a native date input. */
export function toPriceMasterDateInputValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = String(value).trim();
  if (!s || s === "00000000" || s === "0000-00-00") return "";

  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const compact = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compact) return `${compact[1]}-${compact[2]}-${compact[3]}`;

  const dmy = s.match(/^(\d{2})[-/.](\d{2})[-/.](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  return "";
}

/** Keep the existing DD-MM-YYYY edit and SAP Update payload representation. */
export function fromPriceMasterDateInputValue(value: string): string {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : "";
}

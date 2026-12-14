/** Quantity columns that start empty in Vehicle Master New Record mode. */
export const VEHICLE_MASTER_BLANK_ZERO_FIELDS = ["VEHICLECAP", "NETWT"] as const;

const isZero = (value: unknown) => {
  if (value === null || value === undefined) return false;
  const str = String(value).trim().replace(/,/g, "");
  if (str === "") return false;
  const n = Number(str);
  return Number.isFinite(n) && n === 0;
};

/** Blanks SAP default zeros in the quantity columns so users enter values manually. */
export function blankNewRecordZeros<T extends Record<string, unknown>>(row: T): T {
  const next: Record<string, unknown> = { ...row };
  for (const key of VEHICLE_MASTER_BLANK_ZERO_FIELDS) {
    if (isZero(next[key])) next[key] = "";
  }
  return next as T;
}

/** Required fields for Vehicle Master New Record Save, in table column order. */
export const VEHICLE_MASTER_REQUIRED_FIELDS = [
  { key: "WERKS", label: "Plant" },
  { key: "VEHICLENO", label: "Vehicle Number" },
  { key: "VEHICLECAP", label: "Material Qty - RTO-CAPACITY (in Tons)" },
  { key: "NETWT", label: "Material Net Weight * 90%" },
  { key: "VEH_CAP", label: "Vehicle Tonnage" },
  { key: "VEH_TYPE", label: "Vehicle Type" },
  { key: "TRANSPORT_NAME", label: "Transport Name" },
] as const;

export type VehicleMasterRequiredKey = (typeof VEHICLE_MASTER_REQUIRED_FIELDS)[number]["key"];

export interface VehicleMasterMissing {
  rowKey: string;
  position: number;
  vehicleNo: string;
  fields: VehicleMasterRequiredKey[];
}

const isBlank = (value: unknown) => value === null || value === undefined || String(value).trim() === "";

/** Returns one entry per row that has at least one empty required field. */
export function findMissingVehicleFields(
  rows: Array<Record<string, unknown>>,
  rowKey: (row: Record<string, unknown>, index: number) => string,
): VehicleMasterMissing[] {
  const missing: VehicleMasterMissing[] = [];
  rows.forEach((row, index) => {
    const fields = VEHICLE_MASTER_REQUIRED_FIELDS.filter((f) => isBlank(row[f.key])).map((f) => f.key);
    if (fields.length > 0) {
      missing.push({
        rowKey: rowKey(row, index),
        position: index + 1,
        vehicleNo: isBlank(row["VEHICLENO"]) ? "" : String(row["VEHICLENO"]).trim(),
        fields,
      });
    }
  });
  return missing;
}

/** Human-readable message for one incomplete row. */
export function describeMissingVehicleFields(entry: VehicleMasterMissing): string {
  const labels = entry.fields.map((key) => VEHICLE_MASTER_REQUIRED_FIELDS.find((f) => f.key === key)?.label ?? key);
  const name = entry.vehicleNo ? `Row ${entry.position} (Vehicle Number ${entry.vehicleNo})` : `Row ${entry.position}`;
  return `${name}: ${labels.join(", ")} ${labels.length === 1 ? "is" : "are"} required.`;
}

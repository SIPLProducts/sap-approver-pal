import { describe, expect, it } from "vitest";
import { describeMissingVehicleFields, findMissingVehicleFields } from "./vehicle-master-validation";

const full = {
  WERKS: "3601",
  VEHICLENO: "MH12AB1234",
  VEHICLECAP: "23.890",
  NETWT: "21.5",
  VEH_CAP: "25",
  VEH_TYPE: "Truck",
  TRANSPORT_NAME: "ABC Transport",
};
const key = (_row: Record<string, unknown>, i: number) => String(i);

describe("findMissingVehicleFields", () => {
  it("returns nothing when every required field is filled", () => {
    expect(findMissingVehicleFields([full, { ...full }], key)).toEqual([]);
  });

  it("flags blank, whitespace-only and missing values", () => {
    const { VEH_TYPE: _omit, ...withoutType } = full;
    const result = findMissingVehicleFields([{ ...withoutType, TRANSPORT_NAME: "   ", NETWT: "" }], key);
    expect(result).toHaveLength(1);
    expect(result[0]?.fields).toEqual(["NETWT", "VEH_TYPE", "TRANSPORT_NAME"]);
  });

  it("lists only the incomplete rows with their position", () => {
    const result = findMissingVehicleFields([full, { ...full, WERKS: "" }], key);
    expect(result.map((r) => r.position)).toEqual([2]);
    expect(result[0]?.fields).toEqual(["WERKS"]);
  });

  it("describes rows with and without a vehicle number", () => {
    const [a, b] = findMissingVehicleFields(
      [
        { ...full, VEH_TYPE: "", TRANSPORT_NAME: "" },
        { ...full, VEHICLENO: "" },
      ],
      key,
    );
    expect(describeMissingVehicleFields(a!)).toBe(
      "Row 1 (Vehicle Number MH12AB1234): Vehicle Type, Transport Name are required.",
    );
    expect(describeMissingVehicleFields(b!)).toBe("Row 2: Vehicle Number is required.");
  });
});

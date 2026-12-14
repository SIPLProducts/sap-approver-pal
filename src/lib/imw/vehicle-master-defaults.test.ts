import { describe, expect, it } from "vitest";
import { blankNewRecordZeros } from "./vehicle-master-defaults";

describe("Vehicle Master New Record default values", () => {
  it("shows zero quantities as empty", () => {
    expect(blankNewRecordZeros({ VEHICLECAP: 0, NETWT: "0.000" })).toEqual({ VEHICLECAP: "", NETWT: "" });
  });

  it("keeps real values and other columns unchanged", () => {
    const row = { VEHICLECAP: "23.890", NETWT: 12, VEH_CAP: "0", VEHICLENO: "MH12" };
    expect(blankNewRecordZeros(row)).toEqual(row);
  });
});

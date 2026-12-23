import { describe, expect, it } from "vitest";
import {
  fromPriceMasterDateInputValue,
  isPriceMasterCheck90Checked,
  toPriceMasterDateInputValue,
} from "./price-master-display";

describe("Price Master CHECK_90 response flag", () => {
  it("checks X case-insensitively", () => {
    expect(isPriceMasterCheck90Checked("X")).toBe(true);
    expect(isPriceMasterCheck90Checked("x")).toBe(true);
    expect(isPriceMasterCheck90Checked(" x ")).toBe(true);
  });

  it("leaves empty and blank values unchecked", () => {
    expect(isPriceMasterCheck90Checked("")).toBe(false);
    expect(isPriceMasterCheck90Checked("   ")).toBe(false);
    expect(isPriceMasterCheck90Checked(null)).toBe(false);
    expect(isPriceMasterCheck90Checked(undefined)).toBe(false);
  });

  it("does not treat other values as X", () => {
    expect(isPriceMasterCheck90Checked("Y")).toBe(false);
    expect(isPriceMasterCheck90Checked(1)).toBe(false);
  });

  it("derives independent states from each row without modifying response data", () => {
    const rows = [{ CHECK_90: "X" }, { CHECK_90: "" }, { CHECK_90: "x" }];
    expect(rows.map((row) => isPriceMasterCheck90Checked(row.CHECK_90))).toEqual([
      true, false, true,
    ]);
    expect(rows.map((row) => row.CHECK_90)).toEqual(["X", "", "x"]);
  });
});
describe("Price Master Update native date inputs", () => {
  it("converts existing SAP date representations for the date input", () => {
    expect(toPriceMasterDateInputValue("01-02-2026")).toBe("2026-02-01");
    expect(toPriceMasterDateInputValue("01/02/2026")).toBe("2026-02-01");
    expect(toPriceMasterDateInputValue("01.02.2026")).toBe("2026-02-01");
    expect(toPriceMasterDateInputValue("20260201")).toBe("2026-02-01");
    expect(toPriceMasterDateInputValue("2026-02-01")).toBe("2026-02-01");
  });

  it("keeps blank and SAP zero dates empty", () => {
    expect(toPriceMasterDateInputValue("")).toBe("");
    expect(toPriceMasterDateInputValue("00000000")).toBe("");
    expect(toPriceMasterDateInputValue("0000-00-00")).toBe("");
    expect(toPriceMasterDateInputValue(null)).toBe("");
  });

  it("stores picker selections in the existing DD-MM-YYYY update format", () => {
    expect(fromPriceMasterDateInputValue("2026-02-01")).toBe("01-02-2026");
    expect(fromPriceMasterDateInputValue("")).toBe("");
  });
});

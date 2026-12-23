import { describe, expect, it } from "vitest";
import { buildUpdateData } from "./price-master-payload";

describe("Price Master Update additional SAP fields", () => {
  it("sends AVG_SELL from the selected row using existing serialization", () => {
    expect(buildUpdateData({ AVG_SELL: "1250.00" })["AVG_SELL"]).toBe("1250.00");
    expect(buildUpdateData({ AVG_SELL: 42 })["AVG_SELL"]).toBe("42");
  });

  it("sends FIN_RATE from the selected row using existing serialization", () => {
    expect(buildUpdateData({ FIN_RATE: "22.50" })["FIN_RATE"]).toBe("22.50");
    expect(buildUpdateData({ FIN_RATE: null })["FIN_RATE"]).toBe("");
  });

  it("sends each row's CHECK_90 SAP flag without deriving a boolean", () => {
    const rows = [{ CHECK_90: "X" }, { CHECK_90: "" }, { CHECK_90: "x" }];
    expect(rows.map((row) => buildUpdateData(row)["CHECK_90"])).toEqual(["X", "", "x"]);
    expect(rows).toEqual([{ CHECK_90: "X" }, { CHECK_90: "" }, { CHECK_90: "x" }]);
    expect(buildUpdateData({ CHECK_90: "   " })["CHECK_90"]).toBe("");
  });

  it("preserves existing numeric and text conversion and blank defaults", () => {
    const payload = buildUpdateData({ WERKS: " 3601 ", PRICE: "1,250.00", PRUEFLOS: "12", PRICE_REMARKS: " unchanged " });
    expect(payload["WERKS"]).toBe("3601");
    expect(payload["PRICE"]).toBe(1250);
    expect(payload["PRUEFLOS"]).toBe(12);
    expect(payload["PRICE_REMARKS"]).toBe("unchanged");
    expect(payload["ZCHECK"]).toBe("");
    expect(Object.keys(payload)).toHaveLength(41);
  });
});
describe("Price Master Update editable Inclusive, Lumsum and Manifest Qty", () => {
  it("sends the edited values in the update payload", () => {
    const payload = buildUpdateData({ INCLUSIVE: " X ", LUMSUMM: "Y", MF_QTY: "12.5" });
    expect(payload["INCLUSIVE"]).toBe("X");
    expect(payload["LUMSUMM"]).toBe("Y");
    expect(payload["MF_QTY"]).toBe("12.5");
  });
});

describe("Price Master Update additional editable columns", () => {
  it("sends every newly edited value through the existing update serialization", () => {
    const payload = buildUpdateData({
      ESCRO: " 10.50 ",
      TRIP: "20.25",
      ZDEACTIVE: " X ",
      ZKGS: "12.5",
      MF_VALID_FROM: "01-01-2026",
      MF_VALID_TO: "31-12-2026",
      TRIP_PRICE: "125.50",
      VALID_FROM: "01-02-2026",
      VALID_TO: "28-02-2026",
      ZZ_CA_DATE: "15-01-2026",
      PRUEFLOS: "123",
      SPE_HANDLING: "1.25",
      EQP_HIRE: "2.50",
      UNLOADING_LOAD: "3.75",
      OTHERS: "4.00",
      TON1: "11",
      TON5: "15",
      TON8: "18",
      TON10: "20",
      TON12: "22",
      TON15: "25",
      TON18: "28",
      TON20: "30",
      TON25: "35",
      TON30: "40",
      TON35: "45",
    });

    expect(payload).toMatchObject({
      ESCRO: "10.50",
      TRIP: "20.25",
      ZDEACTIVE: "X",
      ZKGS: "12.5",
      MF_VALID_FROM: "01-01-2026",
      MF_VALID_TO: "31-12-2026",
      TRIP_PRICE: "125.50",
      VALID_FROM: "01-02-2026",
      VALID_TO: "28-02-2026",
      ZZ_CA_DATE: "15-01-2026",
      PRUEFLOS: 123,
      SPE_HANDLING: "1.25",
      EQP_HIRE: "2.50",
      UNLOADING_LOAD: "3.75",
      OTHERS: "4.00",
      TON1: "11",
      TON5: "15",
      TON8: "18",
      TON10: "20",
      TON12: "22",
      TON15: "25",
      TON18: "28",
      TON20: "30",
      TON25: "35",
      TON30: "40",
      TON35: "45",
    });
  });
});

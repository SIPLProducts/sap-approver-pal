import { describe, expect, it } from "vitest";
import { buildPriceMasterFetchPayload, buildPriceMasterUpdatePayload, buildUpdateData } from "./price-master-payload";

describe("Price Master Update signed-in SAP user", () => {
  it("adds the authenticated ID outside the unchanged data fields", () => {
    const row = { WERKS: "3605", PRICE: "25,000.00", user_name: "ROW_USER", MF_VALID_FROM: "0000-00-00" };
    expect(buildPriceMasterUpdatePayload(row, " LOGIN_A ")).toEqual({ update: {
      user_name: "LOGIN_A", data: buildUpdateData(row),
    } });
    expect(buildPriceMasterUpdatePayload(row, "LOGIN_B").update.user_name).toBe("LOGIN_B");
    expect(row.user_name).toBe("ROW_USER");
  });

  it("rejects a missing SAP login ID", () => {
    expect(() => buildPriceMasterUpdatePayload({}, " ")).toThrow("Could not determine the signed-in SAP user.");
  });
});

describe("Price Master Execute signed-in SAP user", () => {
  it("adds the signed-in ID in Display while preserving existing fields", () => {
    expect(buildPriceMasterFetchPayload({
      plants: ["3601", "3801"], mode: "display", user_name: "OTHER", password: "ignored",
    }, " SAP_LOGIN_A ")).toEqual({ get_data: {
      user_id: "SAP_LOGIN_A", plant: [{ plant: "3601" }, { plant: "3801" }],
      kunnr: [], R_DIS: "X", R_UPD: "", user_name: "", PASSWORD: "",
    } });
  });

  it("adds the signed-in ID in Update without replacing the existing credentials or filters", () => {
    expect(buildPriceMasterFetchPayload({
      plants: ["3601"], customer: " 12345 ", mode: "update", user_name: " EXISTING ", password: " test-value ",
    }, "SAP_LOGIN_B")).toEqual({ get_data: {
      user_id: "SAP_LOGIN_B", plant: [{ plant: "3601" }], kunnr: [{ kunnr: "12345" }],
      R_DIS: "", R_UPD: "X", user_name: "EXISTING", PASSWORD: " test-value ",
    } });
  });

  it("stops a request when the signed-in SAP ID is unavailable", () => {
    expect(() => buildPriceMasterFetchPayload({ plants: ["3601"], mode: "display" }, " "))
      .toThrow("Could not determine the signed-in SAP user.");
  });

  it("preserves the new key in direct and raw middleware request bodies", () => {
    const inputs = buildPriceMasterFetchPayload({ plants: ["3601"], mode: "display" }, "SAP_LOGIN_C");
    const directBody = JSON.parse(JSON.stringify(inputs));
    const proxyBody = JSON.parse(JSON.stringify({ configId: "test-config", inputs }));
    expect(directBody.get_data.user_id).toBe("SAP_LOGIN_C");
    expect(proxyBody.inputs).toEqual(directBody);
    expect(directBody).not.toHaveProperty("user_id");
  });
});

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

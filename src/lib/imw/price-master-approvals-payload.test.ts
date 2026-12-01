import { describe, expect, it } from "vitest";
import {
  buildPriceMasterApprovePayload,
  buildPriceMasterRejectPayload,
} from "./price-master-approvals-payload";

const actions = [
  { name: "PMUA_APPROVE_API", rows: (rows: Record<string, unknown>[]) => buildPriceMasterApprovePayload(rows).Approve },
  { name: "PMUA_REJECT_API", rows: (rows: Record<string, unknown>[]) => buildPriceMasterRejectPayload(rows).reject },
];

for (const action of actions) {
  describe(action.name, () => {
    it("includes AVG_SELL without converting SAP strings or numbers", () => {
      expect(action.rows([{ AVG_SELL: "1250.00" }, { AVG_SELL: 42 }]).map((r) => r.AVG_SELL)).toEqual(["1250.00", 42]);
    });

    it("includes FIN_RATE without converting SAP strings or numbers", () => {
      expect(action.rows([{ FIN_RATE: "22.50" }, { FIN_RATE: 0 }]).map((r) => r.FIN_RATE)).toEqual(["22.50", 0]);
    });

    it("sends each row's CHECK_90 verbatim rather than as a checkbox boolean", () => {
      expect(action.rows([{ CHECK_90: "X" }, { CHECK_90: "x" }, { CHECK_90: "" }, { CHECK_90: "   " }]).map((r) => r.CHECK_90)).toEqual(["X", "x", "", "   "]);
    });

    it("includes all three keys as empty strings for missing or null values", () => {
      expect(action.rows([{}, { AVG_SELL: null, FIN_RATE: null, CHECK_90: null }])).toEqual([
        { AVG_SELL: "", FIN_RATE: "", CHECK_90: "" },
        { AVG_SELL: "", FIN_RATE: "", CHECK_90: "" },
      ]);
    });

    it("preserves existing fields, row order and remarks without mutating SAP rows", () => {
      const rows = [
        Object.freeze({ WERKS: "3601", PRICE: "1,250.00", PRICE_REMARKS: " typed remark ", AVG_SELL: "10", FIN_RATE: 2, CHECK_90: "x", EXTRA_SAP_FIELD: "unchanged" }),
        Object.freeze({ WERKS: "3602", PRICE: 0, PRICE_REMARKS: "", AVG_SELL: "20", FIN_RATE: 3, CHECK_90: "" }),
      ];
      const before = JSON.stringify(rows);
      const result = action.rows(rows);
      expect(result).toEqual(rows);
      expect(result[0]).not.toBe(rows[0]);
      expect(JSON.stringify(rows)).toBe(before);
    });
  });
}

it("retains the exact Approve and reject array wrappers", () => {
  const row = { AVG_SELL: "10", FIN_RATE: "2", CHECK_90: "X" };
  expect(buildPriceMasterApprovePayload([row])).toEqual({ Approve: [row] });
  expect(buildPriceMasterRejectPayload([row])).toEqual({ reject: [row] });
});